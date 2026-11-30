import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { appointmentSchema } from '@/lib/validators';
import { calculateEndTime, getAvailableSlots } from '@/lib/availability';
import { notifyOwnersNewAppointment } from '@/lib/owner-notifications';
import { notifyPlatformIfFirstAppointment } from '@/lib/first-use-notify';
import { isSelfServiceLocked } from '@/lib/appointments/self-service-window';
import { clearWaitlistForBooking } from '@/lib/waitlist/service';
import { getClientIp, takeRateLimit, tooManyRequests } from '@/lib/rate-limit';
import { runAfterConfirmation } from '@/lib/appointments/confirm';
import { withBookingName } from '@/lib/appointments/customer-name';

const IP_LIMIT = { limit: 15, windowMs: 60 * 60 * 1000 };
const PHONE_LIMIT = { limit: 5, windowMs: 60 * 60 * 1000 };
const COMPANY_LIMIT = { limit: 80, windowMs: 60 * 60 * 1000 };
const MAX_PENDING_PER_CUSTOMER = 3;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipCheck = ip === 'unknown' ? { allowed: true, retryAfterSeconds: 0 } : takeRateLimit(`booking:ip:${ip}`, IP_LIMIT);
    if (!ipCheck.allowed) {
      console.warn(`[rate-limit] Agendamento bloqueado por excesso de tentativas do IP ${ip}.`);
      return tooManyRequests('Muitas tentativas de agendamento. Tente novamente mais tarde.', ipCheck.retryAfterSeconds);
    }

    const body = await request.json();
    const parsed = appointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ message: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
    }

    const { companyId, serviceId, customerName, phone, email, date, startTime, notes } = parsed.data;
    const phoneDigits = phone.replace(/\D/g, '');

    const phoneCheck = takeRateLimit(`booking:phone:${companyId}:${phoneDigits}`, PHONE_LIMIT);
    const companyCheck = takeRateLimit(`booking:company:${companyId}`, COMPANY_LIMIT);
    const blocked = !phoneCheck.allowed ? phoneCheck : !companyCheck.allowed ? companyCheck : null;
    if (blocked) {
      return tooManyRequests('Muitas tentativas de agendamento. Tente novamente mais tarde.', blocked.retryAfterSeconds);
    }

    const pendingCount = await prisma.appointment.count({
      where: { companyId, status: 'PENDING', customer: { id: `customer-${companyId}-${phoneDigits}` } },
    });
    if (pendingCount >= MAX_PENDING_PER_CUSTOMER) {
      return NextResponse.json(
        { message: `Você já tem ${MAX_PENDING_PER_CUSTOMER} pedidos aguardando confirmação. Aguarde a resposta da empresa antes de pedir outro.` },
        { status: 429 }
      );
    }

    const service = await prisma.service.findFirst({
      where: { id: serviceId, companyId, active: true },
    });

    if (!service) {
      return NextResponse.json({ message: 'Serviço não encontrado ou inativo.' }, { status: 404 });
    }

    const availableSlots = await getAvailableSlots(companyId, serviceId, date);
    const selectedSlot = `${startTime} - ${calculateEndTime(startTime, service.durationMinutes)}`;

    if (!availableSlots.includes(selectedSlot)) {
      return NextResponse.json({ message: 'Este horário não está mais disponível.' }, { status: 409 });
    }

    const customer = await prisma.customer.upsert({
      where: {
        id: `customer-${companyId}-${phone.replace(/\D/g, '')}`,
      },
      // Só atualiza o e-mail quando o cliente informa um: deixar em branco não pode apagar o que já temos.
      update: { name: customerName, ...(email ? { email } : {}) },
      create: {
        id: `customer-${companyId}-${phone.replace(/\D/g, '')}`,
        companyId,
        name: customerName,
        phone,
        email: email || null,
      },
    });

    const company = await prisma.company.findUnique({ where: { id: companyId }, select: { autoConfirm: true } });
    const autoConfirmed = company?.autoConfirm === true;

    const appointment = await prisma.appointment.create({
      data: {
        companyId,
        serviceId,
        customerId: customer.id,
        customerName,
        date,
        startTime,
        endTime: calculateEndTime(startTime, service.durationMinutes),
        price: service.price,
        status: autoConfirmed ? 'CONFIRMED' : 'PENDING',
        notes: notes || null,
      },
    });

    if (autoConfirmed) {
      // Best-effort: lembretes + confirmação por WhatsApp sem atrasar a resposta ao cliente.
      void runAfterConfirmation(appointment.id);
    }

    void clearWaitlistForBooking({ companyId, phoneDigits, date }).catch((error) => {
      console.error('[appointments] Falha ao limpar a lista de espera:', error);
    });

    await prisma.notification.create({
      data: {
        companyId,
        title: autoConfirmed ? 'Novo agendamento confirmado' : 'Novo agendamento recebido',
        message: `${customerName} agendou ${service.name} para ${date} às ${startTime}.${autoConfirmed ? ' Confirmado automaticamente.' : ''}`,
        appointmentId: appointment.id,
      },
    });

    // Best-effort: avisa o dono (push/e-mail) sem atrasar nem derrubar a resposta ao cliente.
    void notifyOwnersNewAppointment(appointment.id).catch((error) => {
      console.error('[appointments] Falha ao notificar o dono:', error);
    });

    // Best-effort: avisa o dono da plataforma quando é o primeiro agendamento da empresa.
    void notifyPlatformIfFirstAppointment(appointment.id).catch((error) => {
      console.error('[appointments] Falha ao avisar primeiro agendamento:', error);
    });

    return NextResponse.json(
      { message: autoConfirmed ? 'Agendamento confirmado.' : 'Agendamento solicitado com sucesso.', appointment },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json({ message: 'Não foi possível criar o agendamento.' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search')?.trim();
  // Enviado pela consulta da página de uma empresa: só mostra agendamentos dela.
  const companyId = searchParams.get('companyId');

  // Consulta pública: exige o dado completo do cliente (telefone, e-mail ou
  // código) para nunca listar agendamentos de terceiros.
  if (!search) {
    return NextResponse.json({ appointments: [] });
  }

  const digits = search.replace(/\D/g, '');
  const conditions: Prisma.AppointmentWhereInput[] = [{ id: search }];
  if (search.includes('@')) {
    conditions.push({ customer: { email: { equals: search } } });
  }
  if (digits.length >= 10) {
    conditions.push({ customer: { id: { endsWith: digits } } });
  }

  const appointments = await prisma.appointment.findMany({
    where: { OR: conditions, ...(companyId !== null ? { companyId } : {}) },
    // Rota pública: devolve só o que a tela de consulta usa. Nunca incluir
    // telefone, e-mail, observações nem customerId (o id contém o telefone).
    select: {
      id: true,
      companyId: true,
      serviceId: true,
      customerName: true,
      date: true,
      startTime: true,
      endTime: true,
      status: true,
      service: { select: { name: true } },
      customer: { select: { name: true } },
      company: { select: { name: true, phone: true, selfServiceMinHours: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  // A página de consulta usa isto só para mostrar a mensagem certa; a regra de verdade é aplicada no self-cancel/self-reschedule.
  const now = new Date();
  return NextResponse.json({
    appointments: appointments.map((appointment) => {
      const { company, customerName: _customerName, ...rest } = withBookingName(appointment);
      const selfServiceLocked = isSelfServiceLocked(appointment, company.selfServiceMinHours, now);
      return {
        ...rest,
        selfServiceLocked,
        selfServiceMinHours: company.selfServiceMinHours,
        companyName: company.name,
        companyPhone: selfServiceLocked ? company.phone : null,
      };
    }),
  });
}

