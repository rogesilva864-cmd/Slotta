import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { isValidSelfServiceMinHours } from '@/lib/appointments/self-service-window';
import { isValidCompanyLogo } from '@/lib/company-logo';
import { isValidThemeColor, isValidThemeMode } from '@/lib/theme';

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ message: 'Não autenticado.' }, { status: 401 });
  }

  return NextResponse.json({
    company: {
      id: sessionUser.company.id,
      name: sessionUser.company.name,
      email: sessionUser.company.email,
      phone: sessionUser.company.phone,
      description: sessionUser.company.description,
      slug: sessionUser.company.slug,
      autoConfirm: sessionUser.company.autoConfirm,
      selfServiceMinHours: sessionUser.company.selfServiceMinHours,
      logo: sessionUser.company.logo,
      themeColor: sessionUser.company.themeColor,
      themeMode: sessionUser.company.themeMode,
    },
    admin: {
      id: sessionUser.id,
      name: sessionUser.name,
      email: sessionUser.email,
    },
  });
}

export async function PATCH(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ message: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const companyData: Record<string, unknown> = {};
    const userData: Record<string, unknown> = {};

    if (typeof body.companyName === 'string' && body.companyName.trim()) {
      companyData.name = body.companyName.trim();
    }
    if (typeof body.companyPhone === 'string') {
      companyData.phone = body.companyPhone.trim() || null;
    }
    if (typeof body.companyDescription === 'string') {
      companyData.description = body.companyDescription.trim() || null;
    }
    if (typeof body.autoConfirm === 'boolean') {
      companyData.autoConfirm = body.autoConfirm;
    }
    if (body.selfServiceMinHours !== undefined) {
      if (!isValidSelfServiceMinHours(body.selfServiceMinHours)) {
        return NextResponse.json({ message: 'Prazo inválido.' }, { status: 400 });
      }
      companyData.selfServiceMinHours = body.selfServiceMinHours;
    }
    if (body.themeColor !== undefined) {
      if (!isValidThemeColor(body.themeColor)) {
        return NextResponse.json({ message: 'Cor inválida.' }, { status: 400 });
      }
      companyData.themeColor = body.themeColor;
    }
    if (body.themeMode !== undefined) {
      if (!isValidThemeMode(body.themeMode)) {
        return NextResponse.json({ message: 'Fundo inválido.' }, { status: 400 });
      }
      companyData.themeMode = body.themeMode;
    }
    if (body.logo === null) {
      companyData.logo = null;
    } else if (body.logo !== undefined) {
      if (!isValidCompanyLogo(body.logo)) {
        return NextResponse.json({ message: 'Foto inválida. Envie uma imagem JPG, PNG ou WEBP.' }, { status: 400 });
      }
      companyData.logo = body.logo;
    }
    if (typeof body.adminName === 'string' && body.adminName.trim()) {
      userData.name = body.adminName.trim();
    }

    if (body.newPassword) {
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (newPassword.length < 6) {
        return NextResponse.json({ message: 'A nova senha deve ter ao menos 6 caracteres.' }, { status: 400 });
      }

      const matches = await bcrypt.compare(currentPassword, sessionUser.passwordHash);
      if (!matches) {
        return NextResponse.json({ message: 'Senha atual incorreta.' }, { status: 401 });
      }

      userData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (Object.keys(companyData).length > 0) {
      await prisma.company.update({ where: { id: sessionUser.companyId }, data: companyData });
    }
    if (Object.keys(userData).length > 0) {
      await prisma.user.update({ where: { id: sessionUser.id }, data: userData });
    }

    const company = await prisma.company.findUnique({ where: { id: sessionUser.companyId } });
    const admin = await prisma.user.findUnique({ where: { id: sessionUser.id } });

    return NextResponse.json({
      message: 'Informações atualizadas com sucesso.',
      company: company
        ? { id: company.id, name: company.name, email: company.email, phone: company.phone, description: company.description, slug: company.slug, autoConfirm: company.autoConfirm, selfServiceMinHours: company.selfServiceMinHours, logo: company.logo, themeColor: company.themeColor, themeMode: company.themeMode }
        : null,
      admin: admin ? { id: admin.id, name: admin.name, email: admin.email } : null,
    });
  } catch {
    return NextResponse.json({ message: 'Não foi possível salvar as alterações.' }, { status: 500 });
  }
}
