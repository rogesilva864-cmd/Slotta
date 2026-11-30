'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { CompanyAvatar } from './company-avatar';
import { CompanyPageFooter } from './company-page-footer';

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number;
};

type Company = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  autoConfirm?: boolean;
  logo?: string | null;
};

/** Data de hoje (AAAA-MM-DD) no horário de Brasília, para o cliente nunca ver "hoje" adiantado à noite. */
function brazilToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function addDays(date: string, days: number) {
  const shifted = new Date(`${date}T12:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

export function BookingClient({
  company,
  services,
  initialDate,
  initialServiceId,
}: {
  company: Company;
  services: Service[];
  initialDate?: string;
  initialServiceId?: string;
}) {
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId ?? services[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState<string>(initialDate ?? '');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [slots, setSlots] = useState<string[]>([]);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistMessage, setWaitlistMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    notes: '',
  });

  const selectedService = useMemo(
    () => services.find((service) => service.id === selectedServiceId) ?? services[0],
    [selectedServiceId, services]
  );

  const dateOptions = useMemo(() => {
    const today = brazilToday();
    const dates = Array.from({ length: 7 }, (_, index) => addDays(today, index));
    // Link de aviso da lista de espera pode apontar para um dia além da semana exibida.
    if (initialDate && initialDate >= today && !dates.includes(initialDate)) {
      dates.push(initialDate);
      dates.sort();
    }
    return dates;
  }, [initialDate]);

  useEffect(() => {
    setWaitlistMessage(null);
    if (!selectedServiceId || !selectedDate) {
      setSlots([]);
      setWaitlistOpen(false);
      setSelectedTime('');
      return;
    }

    const controller = new AbortController();
    const fetchSlots = async () => {
      setLoadingSlots(true);
      try {
        const response = await fetch(
          `/api/availability?companyId=${company.id}&serviceId=${selectedServiceId}&date=${selectedDate}`,
          { signal: controller.signal }
        );

        const data = await response.json();
        setSlots(Array.isArray(data.slots) ? data.slots : []);
        setWaitlistOpen(Boolean(data.waitlistOpen));
        setSelectedTime('');
      } catch {
        setSlots([]);
        setWaitlistOpen(false);
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
    return () => controller.abort();
  }, [company.id, selectedDate, selectedServiceId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedService || !selectedDate || !selectedTime) {
      setMessage({ ok: false, text: 'Selecione um serviço, uma data e um horário disponíveis.' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    const response = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyId: company.id,
        serviceId: selectedService.id,
        customerName: form.customerName,
        phone: form.phone,
        email: form.email,
        date: selectedDate,
        startTime: selectedTime.split(' - ')[0],
        notes: form.notes,
      }),
    });

    const data = await response.json();
    setIsSubmitting(false);

    if (!response.ok) {
      setMessage({ ok: false, text: data.message || 'Não foi possível criar o agendamento.' });
      return;
    }

    setMessage({
      ok: true,
      text:
        data.appointment?.status === 'CONFIRMED'
          ? 'Agendamento confirmado! Seu horário está garantido.'
          : `Pedido enviado! Falta só a confirmação de ${company.name}.`,
    });
    setForm({ customerName: '', phone: '', email: '', notes: '' });
    setSelectedTime('');
    setSelectedDate(dateOptions[0]);
  };

  const handleJoinWaitlist = async () => {
    if (!selectedService || !selectedDate) return;
    if (form.customerName.trim().length < 2 || form.phone.replace(/\D/g, '').length < 10) {
      setWaitlistMessage({ ok: false, text: 'Preencha seu nome e telefone (com DDD) para entrar na lista.' });
      return;
    }

    setJoiningWaitlist(true);
    setWaitlistMessage(null);
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: company.id,
          serviceId: selectedService.id,
          customerName: form.customerName,
          phone: form.phone,
          email: form.email,
          date: selectedDate,
        }),
      });
      const data = await response.json();
      setWaitlistMessage({ ok: response.ok, text: data.message || (response.ok ? 'Você está na lista de espera.' : 'Não foi possível entrar na lista de espera.') });
    } catch {
      setWaitlistMessage({ ok: false, text: 'Não foi possível entrar na lista de espera.' });
    } finally {
      setJoiningWaitlist(false);
    }
  };

  const selectedEndTime = selectedService && selectedTime ? selectedTime.split(' - ')[1] : null;

  return (
    <main className="min-h-screen px-4 py-6 md:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="card p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 flex-col items-center gap-4 text-center md:flex-row md:gap-6 md:text-left">
              <CompanyAvatar name={company.name} logo={company.logo} className="h-28 w-28 text-4xl" />
              <div className="min-w-0">
                <h1 className="text-balance break-words text-3xl font-bold leading-tight md:text-4xl">{company.name}</h1>
                <p className="pub-accent mt-2 text-lg font-semibold">Agende seu horário</p>
                {company.description ? <p className="pub-muted mt-2 max-w-2xl">{company.description}</p> : null}
              </div>
            </div>
            <a href={`/agendar/${company.slug}/consultar`} className="btn-secondary shrink-0 gap-2">
              <CalendarCheck size={18} aria-hidden /> Meu agendamento
            </a>
          </div>
        </header>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card p-5">
            <h2 className="text-xl font-semibold">1. Escolha o serviço</h2>
            <div className="mt-4 grid gap-3">
              {services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setSelectedServiceId(service.id)}
                  aria-pressed={selectedServiceId === service.id}
                  className="pub-option rounded-2xl p-4 text-left"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold">{service.name}</p>
                      {service.description ? <p className="pub-muted mt-1 text-sm">{service.description}</p> : null}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="pub-accent whitespace-nowrap text-xl font-bold">R$ {service.price.toFixed(2).replace('.', ',')}</p>
                      <p className="pub-muted text-xs">{service.durationMinutes} min</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <h2 className="mt-6 text-xl font-semibold">2. Escolha a data</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {dateOptions.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  aria-pressed={selectedDate === date}
                  className="pub-option rounded-full px-4 py-2 font-medium"
                >
                  {new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </button>
              ))}
            </div>

            <h2 className="mt-6 text-xl font-semibold">3. Escolha o horário</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {loadingSlots ? (<span className="pub-muted">Buscando horários disponíveis...</span>) : null}
              {!loadingSlots && slots.length === 0 && selectedDate ? (
                <span className="pub-muted">Nenhum horário disponível para esse dia.</span>
              ) : null}
              {slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedTime(slot)}
                  aria-pressed={selectedTime === slot}
                  className="pub-option rounded-full px-4 py-2 font-medium"
                >
                  {slot}
                </button>
              ))}
            </div>

            {!loadingSlots && slots.length === 0 && waitlistOpen ? (
              <div className="pub-notice-warn mt-5 rounded-2xl p-4" data-testid="waitlist-card">
                <p className="pub-warn font-semibold">Dia lotado? Entre na lista de espera</p>
                <p className="pub-muted mt-1 text-sm">
                  Se alguém cancelar, avisamos você primeiro por e-mail ou WhatsApp. Quem reservar antes garante o horário.
                </p>
                <div className="mt-4 grid gap-3">
                  <label className="field">
                    <span>Nome completo</span>
                    <input type="text" autoComplete="name" value={form.customerName} onChange={(event) => setForm((prev) => ({ ...prev, customerName: event.target.value }))} placeholder="Seu nome completo" />
                  </label>
                  <label className="field">
                    <span>Telefone / WhatsApp</span>
                    <input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} placeholder="(11) 99999-9999" />
                  </label>
                  <label className="field">
                    <span>
                      E-mail <span className="pub-accent font-normal">(recomendado)</span>
                    </span>
                    <input type="email" autoComplete="email" inputMode="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} placeholder="seu@email.com" />
                  </label>
                </div>
                {waitlistMessage ? (
                  <p className={`mt-3 text-sm ${waitlistMessage.ok ? 'pub-ok' : 'pub-error'}`}>{waitlistMessage.text}</p>
                ) : null}
                <button type="button" onClick={handleJoinWaitlist} disabled={joiningWaitlist} className="btn-primary mt-4 disabled:cursor-not-allowed disabled:opacity-70">
                  {joiningWaitlist ? 'Entrando...' : 'Avisar-me se abrir horário'}
                </button>
                <p className="pub-muted mt-3 text-xs">
                  Veja como seus dados são tratados na{' '}
                  <a href="/privacidade" target="_blank" rel="noopener" className="pub-link">Política de Privacidade</a>.
                </p>
              </div>
            ) : null}
          </div>

          <aside className="card p-5">
            <h2 className="text-xl font-semibold">Resumo do agendamento</h2>
            <div className="pub-panel mt-4 space-y-3 rounded-2xl p-4 text-sm">
              <div className="flex justify-between"><span>Serviço</span><strong>{selectedService?.name ?? 'Selecione'}</strong></div>
              <div className="flex justify-between"><span>Duração</span><strong>{selectedService ? `${selectedService.durationMinutes} min` : '--'}</strong></div>
              <div className="flex justify-between"><span>Valor</span><strong>{selectedService ? `R$ ${selectedService.price.toFixed(2).replace('.', ',')}` : '--'}</strong></div>
              <div className="flex justify-between"><span>Data</span><strong>{selectedDate ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString('pt-BR') : '--'}</strong></div>
              <div className="flex justify-between"><span>Horário</span><strong>{selectedTime || '--'}</strong></div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="field">
                <span>Nome completo</span>
                <input type="text" autoComplete="name" value={form.customerName} onChange={(event) => setForm((prev) => ({ ...prev, customerName: event.target.value }))} placeholder="Seu nome completo" required />
              </label>

              <label className="field">
                <span>Telefone / WhatsApp</span>
                <input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} placeholder="(11) 99999-9999" required />
              </label>

              <label className="field">
                <span>
                  E-mail <span className="pub-accent font-normal">(recomendado)</span>
                </span>
                <input type="email" autoComplete="email" inputMode="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} placeholder="seu@email.com" />
                <span className="pub-muted text-xs font-normal">
                  Enviamos a confirmação do horário e avisamos você por aqui caso haja algum imprevisto.
                </span>
              </label>

              <label className="field">
                <span>Observação</span>
                <textarea rows={4} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} placeholder="Descreva sua necessidade..." />
              </label>

              {message ? (
                <div role="status" className={`rounded-xl p-3 text-sm ${message.ok ? 'pub-notice' : 'pub-notice-error'}`}>
                  {message.text}
                  {message.ok ? (
                    <>
                      {' '}
                      <a href={`/agendar/${company.slug}/consultar`} className="pub-link font-semibold">Ver meu agendamento</a>
                    </>
                  ) : null}
                </div>
              ) : null}

              <button type="submit" disabled={isSubmitting} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-70">
                {company.autoConfirm
                  ? isSubmitting ? 'Agendando...' : 'Confirmar agendamento'
                  : isSubmitting ? 'Solicitando...' : 'Solicitar agendamento'}
              </button>

              <p className="pub-muted text-center text-xs">
                Veja como seus dados são tratados na{' '}
                <a href="/privacidade" target="_blank" rel="noopener" className="pub-link">Política de Privacidade</a>.
              </p>
            </form>
          </aside>
        </section>

        <CompanyPageFooter slug={company.slug} />
      </div>
    </main>
  );
}
