'use client';

import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  CalendarDays,
  Scissors,
  Users,
  Clock,
  MessageCircle,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  CreditCard,
  Hourglass,
  LifeBuoy,
} from 'lucide-react';
import { CompanyAvatar } from '../company-avatar';
import { whatsappLink, type AdminCompany, type AdminUser } from './types';
import { DashboardPanel } from './panels/dashboard-panel';
import { AppointmentsPanel } from './panels/appointments-panel';
import { CalendarPanel } from './panels/calendar-panel';
import { ServicesPanel } from './panels/services-panel';
import { CustomersPanel } from './panels/customers-panel';
import { AvailabilityPanel } from './panels/availability-panel';
import { RemindersPanel } from './panels/reminders-panel';
import { BillingPanel } from './panels/billing-panel';
import { WaitlistPanel } from './panels/waitlist-panel';
import { SettingsPanel } from './panels/settings-panel';

type TabKey = 'dashboard' | 'appointments' | 'calendar' | 'services' | 'customers' | 'availability' | 'reminders' | 'waitlist' | 'billing' | 'settings';

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'appointments', label: 'Agendamentos', icon: ClipboardList },
  { key: 'calendar', label: 'Calendário', icon: CalendarDays },
  { key: 'services', label: 'Serviços', icon: Scissors },
  { key: 'customers', label: 'Clientes', icon: Users },
  { key: 'availability', label: 'Disponibilidade', icon: Clock },
  { key: 'reminders', label: 'Lembretes', icon: MessageCircle },
  { key: 'waitlist', label: 'Lista de espera', icon: Hourglass },
  { key: 'billing', label: 'Assinatura', icon: CreditCard },
  { key: 'settings', label: 'Configurações', icon: Settings },
];

export type TrialWarning = { daysLeft: number; endsAt: string };

export function AdminApp({
  company: initialCompany,
  admin,
  trialWarning,
  focusAppointmentId = null,
}: {
  company: AdminCompany;
  admin: AdminUser;
  trialWarning: TrialWarning | null;
  focusAppointmentId?: string | null;
}) {
  // Nome e foto mudam no menu assim que são salvos em Configurações.
  const [company, setCompany] = useState(initialCompany);
  const [activeTab, setActiveTab] = useState<TabKey>(focusAppointmentId ? 'appointments' : 'dashboard');
  // Só destaca uma vez; ao trocar de aba e voltar, a lista abre normal.
  const [focusId, setFocusId] = useState<string | null>(focusAppointmentId);

  useEffect(() => {
    // Tira o ?agendamento= da barra para um F5 não repetir o destaque.
    if (focusAppointmentId && typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/admin');
    }
  }, [focusAppointmentId]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  };

  const selectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setDrawerOpen(false);
    setFocusId(null);
  };

  const activeLabel = NAV_ITEMS.find((item) => item.key === activeTab)?.label ?? '';

  return (
    <main className="min-h-screen text-white">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col lg:flex-row">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-72 shrink-0 flex-col border-r border-white/10 bg-slate-900/80 p-5 lg:flex">
          <SidebarContent
            company={company}
            admin={admin}
            activeTab={activeTab}
            onSelect={selectTab}
            onLogout={handleLogout}
          />
        </aside>

        {/* Drawer (mobile/tablet) */}
        {drawerOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-slate-950/70" onClick={() => setDrawerOpen(false)} />
            <aside className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-white/10 bg-slate-900/95 p-5">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5"
                aria-label="Fechar menu"
              >
                <X size={18} />
              </button>
              <SidebarContent
                company={company}
                admin={admin}
                activeTab={activeTab}
                onSelect={selectTab}
                onLogout={handleLogout}
              />
            </aside>
          </div>
        ) : null}

        {/* Content */}
        <div className="flex min-h-screen flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-900/60 px-4 py-4 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 lg:hidden"
                aria-label="Abrir menu"
              >
                <Menu size={18} />
              </button>
              <CompanyAvatar name={company.name} logo={company.logo} className="h-11 w-11 text-sm lg:hidden" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-cyan-200">{company.name}</p>
                <h1 className="text-xl font-bold lg:text-2xl">{activeLabel}</h1>
              </div>
            </div>
            <a
              href={`/agendar/${company.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium transition hover:bg-white/10 sm:inline-flex"
            >
              <ExternalLink size={16} /> Página pública
            </a>
          </header>

          {trialWarning && activeTab !== 'billing' ? (
            <div className="flex flex-col gap-3 border-b border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8" role="status">
              <p className="text-amber-100">
                <strong>Seu teste grátis termina {trialWarning.daysLeft <= 1 ? 'em menos de 24 horas' : `em ${trialWarning.daysLeft} dias`}</strong>{' '}
                ({new Date(trialWarning.endsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}). Assine para não perder o acesso ao painel — seus dados ficam guardados.
              </p>
              <button type="button" onClick={() => selectTab('billing')} className="btn-primary shrink-0">
                Assinar agora
              </button>
            </div>
          ) : null}

          <div className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
            {activeTab === 'dashboard' ? <DashboardPanel onNavigate={selectTab} /> : null}
            {activeTab === 'appointments' ? <AppointmentsPanel focusId={focusId} /> : null}
            {activeTab === 'calendar' ? <CalendarPanel /> : null}
            {activeTab === 'services' ? <ServicesPanel /> : null}
            {activeTab === 'customers' ? <CustomersPanel /> : null}
            {activeTab === 'availability' ? <AvailabilityPanel /> : null}
            {activeTab === 'reminders' ? <RemindersPanel /> : null}
            {activeTab === 'waitlist' ? <WaitlistPanel /> : null}
            {activeTab === 'billing' ? <BillingPanel /> : null}
            {activeTab === 'settings' ? (
              <SettingsPanel company={company} admin={admin} onBrandChange={(changes) => setCompany((prev) => ({ ...prev, ...changes }))} />
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

function SidebarContent({
  company,
  admin,
  activeTab,
  onSelect,
  onLogout,
}: {
  company: AdminCompany;
  admin: AdminUser;
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  onLogout: () => void;
}) {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <CompanyAvatar name={company.name} logo={company.logo} className="h-14 w-14 text-lg" />
        <div className="min-w-0">
          <p className="line-clamp-2 break-words font-semibold leading-tight text-white">{company.name}</p>
          <p className="truncate text-xs text-slate-400">{admin.email}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.key === activeTab;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-500/15 text-brand-100 ring-1 ring-brand-500/40'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
        <a
          href={`/agendar/${company.slug}`}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          <ExternalLink size={18} /> Página pública
        </a>
        {process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ? (
          <a
            href={whatsappLink(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP, `Olá! Preciso de ajuda com o Slotta (empresa: ${company.name}).`)}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <LifeBuoy size={18} /> Suporte
          </a>
        ) : null}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10"
        >
          <LogOut size={18} /> Sair
        </button>
        <p className="px-3 pt-2 text-xs text-slate-400">Sistema Slotta</p>
      </div>
    </>
  );
}
