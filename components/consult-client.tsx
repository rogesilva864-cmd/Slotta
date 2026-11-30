'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CompanyAvatar } from './company-avatar';
import { CompanyPageFooter } from './company-page-footer';

type ConsultCompany = { id: string; name: string; slug: string; logo: string | null };

type AppointmentResult = {
  id: string;
  companyId: string;
  serviceId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  service: { name: string };
  customer: { name: string };
  selfServiceLocked?: boolean;
  selfServiceMinHours?: number;
  companyName?: string;
  companyPhone?: string | null;
};

function whatsappLink(phone: string) {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
  return `https://wa.me/${digits}`;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Rejeitado',
  CANCELLED: 'Cancelado',
  COMPLETED: 'Concluído',
  NO_SHOW: 'Não compareceu',
};

function isActionable(appointment: AppointmentResult) {
  if (!['PENDING', 'CONFIRMED'].includes(appointment.status)) return false;
  return new Date(`${appointment.date}T${appointment.endTime}:00-03:00`).getTime() > Date.now();
}

function formatDateLabel(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Com `company`, só procura agendamentos dessa empresa e mostra a marca dela. */
export function ConsultClient({ company }: { company?: ConsultCompany }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AppointmentResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [mode, setMode] = useState<'idle' | 'confirm-cancel' | 'reschedule'>('idle');
  const [busy, setBusy] = useState(false);
  // Dado usado na busca: cancelar e remarcar usam este, mesmo que o campo seja editado depois.
  const [searchedContact, setSearchedContact] = useState('');
  const result = results.find((item) => item.id === selectedId) ?? null;

  const updateResult = (id: string, changes: Partial<AppointmentResult>) =>
    setResults((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setActionMessage(null);
    setMode('idle');
    setIsLoading(true);

    try {
      const params = new URLSearchParams({ search: query });
      if (company) params.set('companyId', company.id);
      const response = await fetch(`/api/appointments?${params}`);
      const data = await response.json();
      const appointments: AppointmentResult[] = Array.isArray(data.appointments) ? data.appointments : [];
      // Abre primeiro um horário que ainda vai acontecer; se não houver, o mais recente.
      const match = appointments.find(isActionable) ?? appointments[0] ?? null;

      if (!match) {
        setResults([]);
        setSelectedId(null);
        setError('Nenhum agendamento encontrado para os dados informados.');
        setIsLoading(false);
        return;
      }

      setSearchedContact(query);
      setResults(appointments);
      setSelectedId(match.id);
    } catch {
      setError('Não foi possível consultar o agendamento.');
    } finally {
      setIsLoading(false);
    }
  }

  const cancelAppointment = async () => {
    if (!result) return;
    setBusy(true);
    setActionMessage(null);
    const response = await fetch(`/api/appointments/${result.id}/self-cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contact: searchedContact }),
    });
    const data = await response.json();
    setBusy(false);
    setMode('idle');

    if (!response.ok) {
      setActionMessage({ ok: false, text: data.message || 'Não foi possível cancelar.' });
      return;
    }

    updateResult(result.id, { status: 'CANCELLED' });
    setActionMessage({ ok: true, text: data.message });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="card w-full max-w-xl p-6">
        {company ? (
          <div className="flex flex-col items-center text-center">
            <CompanyAvatar name={company.name} logo={company.logo} className="h-24 w-24 text-3xl" />
            <p className="mt-4 break-words text-2xl font-bold">{company.name}</p>
            <h1 className="pub-accent mt-1 text-lg font-semibold">Meu agendamento</h1>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-center">
              <img src="/logo-agenda.jpeg" alt="Slotta" className="consultation-logo" />
            </div>
            <h1 className="text-center text-3xl font-bold">Consulte seu agendamento</h1>
          </>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="field">
            <span>Telefone ou e-mail usado no agendamento</span>
            <input type="text" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="(11) 99999-9999" required />
          </label>
          <button type="submit" disabled={isLoading} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-70">
            {isLoading ? 'Buscando...' : 'Buscar agendamento'}
          </button>
        </form>

        {error ? (
          <div role="alert" className="pub-notice-error mt-6 rounded-2xl p-4 text-sm">
            {error}
          </div>
        ) : null}

        {results.length > 1 ? (
          <div className="mt-6">
            <p className="text-sm font-medium">Seus agendamentos mais recentes</p>
            <div className="mt-3 grid gap-2">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === selectedId}
                  disabled={busy}
                  onClick={() => {
                    setSelectedId(item.id);
                    setMode('idle');
                    setActionMessage(null);
                  }}
                  className="pub-option flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{item.service.name}</span>
                    <span className="pub-muted block">
                      {formatDateLabel(item.date)} às {item.startTime}
                      {!company && item.companyName ? ` · ${item.companyName}` : ''}
                    </span>
                  </span>
                  <span className="pub-muted shrink-0">{STATUS_LABELS[item.status] ?? item.status}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {result ? (
          <div className="pub-notice mt-6 rounded-2xl p-4">
            <p className="pub-muted text-sm">Status:</p>
            <p className={`mt-2 text-2xl font-bold ${['CANCELLED', 'REJECTED', 'NO_SHOW'].includes(result.status) ? 'pub-error' : result.status === 'PENDING' ? 'pub-warn' : 'pub-ok'}`}>{STATUS_LABELS[result.status] ?? result.status}</p>
            <p className="pub-muted mt-3 text-sm">
              Serviço: {result.service.name} · Data: {formatDateLabel(result.date)} · Horário: {result.startTime}
            </p>
            <div className="pub-muted mt-4 text-sm">
              <p>Cliente: {result.customer.name}</p>
            </div>

            {isActionable(result) && result.selfServiceLocked ? (
              <div className="mt-5 space-y-3 pub-divider pt-4">
                <p className="text-sm">
                  Faltam menos de {result.selfServiceMinHours} horas para o seu horário. Para cancelar ou remarcar, fale direto com{' '}
                  {result.companyName || 'a empresa'} pelo WhatsApp.
                </p>
                {result.companyPhone ? (
                  <a href={whatsappLink(result.companyPhone)} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex text-sm">
                    Falar pelo WhatsApp
                  </a>
                ) : null}
              </div>
            ) : null}

            {isActionable(result) && !result.selfServiceLocked ? (
              <div className="mt-5 pub-divider pt-4">
                {mode === 'idle' ? (
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => setMode('reschedule')} className="btn-secondary text-sm">
                      Remarcar
                    </button>
                    <button type="button" onClick={() => setMode('confirm-cancel')} className="btn-secondary text-sm">
                      Cancelar agendamento
                    </button>
                  </div>
                ) : null}

                {mode === 'confirm-cancel' ? (
                  <div className="space-y-3">
                    <p className="text-sm">Tem certeza que quer cancelar esse agendamento?</p>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" disabled={busy} onClick={cancelAppointment} className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-70">
                        {busy ? 'Cancelando...' : 'Sim, cancelar'}
                      </button>
                      <button type="button" onClick={() => setMode('idle')} className="btn-secondary text-sm">
                        Voltar
                      </button>
                    </div>
                  </div>
                ) : null}

                {mode === 'reschedule' ? (
                  <RescheduleForm
                    key={result.id}
                    appointment={result}
                    contact={searchedContact}
                    onCancel={() => setMode('idle')}
                    onDone={(message, ok, updated) => {
                      setActionMessage({ ok, text: message });
                      if (ok && updated) {
                        updateResult(result.id, updated);
                        setMode('idle');
                      }
                    }}
                  />
                ) : null}
              </div>
            ) : null}

            {actionMessage ? (
              <p className={`mt-4 text-sm ${actionMessage.ok ? 'pub-ok' : 'pub-error'}`}>{actionMessage.text}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-6 text-center text-sm">
          {company ? (
            <a href={`/agendar/${company.slug}`} className="pub-link">Agendar um horário</a>
          ) : (
            <Link href="/" className="pub-link">Voltar ao início</Link>
          )}
        </div>
      </div>
      {company ? <CompanyPageFooter slug={company.slug} /> : null}
    </main>
  );
}

function RescheduleForm({
  appointment,
  contact,
  onCancel,
  onDone,
}: {
  appointment: AppointmentResult;
  contact: string;
  onCancel: () => void;
  onDone: (message: string, ok: boolean, updated?: { date: string; startTime: string; endTime: string; status: string }) => void;
}) {
  const dateOptions = useMemo(() => {
    const dates: string[] = [];
    const start = new Date();
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      dates.push(date.toISOString().slice(0, 10));
    }
    return dates;
  }, []);

  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!selectedDate) {
      setSlots([]);
      setSelectedSlot('');
      return;
    }
    const controller = new AbortController();
    setLoadingSlots(true);
    fetch(`/api/availability?companyId=${appointment.companyId}&serviceId=${appointment.serviceId}&date=${selectedDate}`, {
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((data) => {
        setSlots(Array.isArray(data.slots) ? data.slots : []);
        setSelectedSlot('');
      })
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
    return () => controller.abort();
  }, [appointment.companyId, appointment.serviceId, selectedDate]);

  const confirmReschedule = async () => {
    if (!selectedDate || !selectedSlot) return;
    const startTime = selectedSlot.split(' - ')[0];
    const endTime = selectedSlot.split(' - ')[1];
    setBusy(true);
    const response = await fetch(`/api/appointments/${appointment.id}/self-reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contact, date: selectedDate, startTime }),
    });
    const data = await response.json();
    setBusy(false);
    onDone(
      data.message,
      response.ok,
      response.ok ? { date: selectedDate, startTime, endTime, status: data.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING' } : undefined
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium">Escolha uma nova data</p>
      <div className="flex flex-wrap gap-2">
        {dateOptions.map((date) => (
          <button
            key={date}
            type="button"
            onClick={() => setSelectedDate(date)}
            aria-pressed={selectedDate === date}
            className="pub-option rounded-full px-3 py-1.5 text-sm font-medium"
          >
            {formatDateLabel(date)}
          </button>
        ))}
      </div>

      {selectedDate ? (
        <>
          <p className="text-sm font-medium">Escolha um horário</p>
          <div className="flex flex-wrap gap-2">
            {loadingSlots ? <span className="pub-muted text-sm">Buscando horários...</span> : null}
            {!loadingSlots && slots.length === 0 ? <span className="pub-muted text-sm">Nenhum horário disponível nesse dia.</span> : null}
            {slots.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                aria-pressed={selectedSlot === slot}
                className="pub-option rounded-full px-3 py-1.5 text-sm font-medium"
              >
                {slot}
              </button>
            ))}
          </div>
        </>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!selectedSlot || busy}
          onClick={confirmReschedule}
          className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-70"
        >
          {busy ? 'Enviando...' : 'Confirmar novo horário'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary text-sm">
          Voltar
        </button>
      </div>
    </div>
  );
}
