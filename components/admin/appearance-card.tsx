'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { CompanyAvatar } from '../company-avatar';
import { PublicShell } from '../public-shell';
import { THEME_COLORS, type ThemeColor, type ThemeMode } from '@/lib/theme';

const MODES: { key: ThemeMode; label: string }[] = [
  { key: 'claro', label: 'Claro' },
  { key: 'escuro', label: 'Escuro' },
];

/** Escolha da cor e do fundo da página pública, com prévia antes de salvar. */
export function AppearanceCard({
  name,
  logo,
  slug,
  initialColor,
  initialMode,
}: {
  name: string;
  logo: string | null;
  slug: string;
  initialColor: ThemeColor;
  initialMode: ThemeMode;
}) {
  const [saved, setSaved] = useState({ color: initialColor, mode: initialMode });
  const [color, setColor] = useState<ThemeColor>(initialColor);
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = color !== saved.color || mode !== saved.mode;

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch('/api/admin/company', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeColor: color, themeMode: mode }),
      });
      if (!response.ok) throw new Error();
      setSaved({ color, mode });
      setMessage({ ok: true, text: 'Pronto! Sua página já está com o novo visual.' });
    } catch {
      setMessage({ ok: false, text: 'Não foi possível salvar o visual. Tente de novo.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-5">
      <h2 className="text-xl font-semibold">Cores da sua página</h2>
      <p className="mt-2 text-sm text-slate-300">Escolha as cores que suas clientes vão ver. O painel continua como está.</p>

      <p className="mt-5 text-sm font-medium text-slate-200">Cor principal</p>
      <div className="mt-3 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Cor principal">
        {THEME_COLORS.map((option) => {
          const selected = option.key === color;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={saving}
              onClick={() => {
                setColor(option.key);
                setMessage(null);
              }}
              className={`flex flex-col items-center gap-2 rounded-xl border px-1 py-3 text-xs font-medium transition ${
                selected ? 'border-white/70 bg-white/10' : 'border-white/10 bg-slate-950/40 hover:border-white/25'
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ backgroundColor: option.swatch }} aria-hidden>
                {selected ? <Check size={18} strokeWidth={3} /> : null}
              </span>
              {option.label}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-sm font-medium text-slate-200">Fundo</p>
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Fundo da página">
        {MODES.map((option) => {
          const selected = option.key === mode;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={saving}
              onClick={() => {
                setMode(option.key);
                setMessage(null);
              }}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                selected ? 'border-white/70 bg-white/10' : 'border-white/10 bg-slate-950/40 hover:border-white/25'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-sm font-medium text-slate-200">Prévia</p>
      <div className="mt-3 overflow-hidden rounded-2xl border border-white/15" data-testid="appearance-preview">
        <PublicShell color={color} mode={mode} preview>
          <div className="p-4">
            <div className="card flex items-center gap-4 p-4">
              <CompanyAvatar name={name} logo={logo} className="h-16 w-16 text-xl" />
              <div className="min-w-0">
                <p className="break-words text-lg font-bold leading-tight">{name}</p>
                <p className="pub-accent mt-1 text-sm font-semibold">Agende seu horário</p>
              </div>
            </div>
            <div className="card mt-3 p-4">
              <div className="pub-option flex items-center justify-between gap-3 rounded-xl p-3" aria-pressed>
                <span>
                  <span className="block font-semibold">Seu serviço</span>
                  <span className="pub-muted block text-xs">60 min</span>
                </span>
                <span className="pub-accent font-bold">R$ 50,00</span>
              </div>
              <span className="btn-primary mt-3 w-full text-sm">Confirmar agendamento</span>
            </div>
          </div>
        </PublicShell>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={save} disabled={saving || !changed} className="btn-primary text-sm">
          {saving ? 'Salvando...' : 'Salvar visual'}
        </button>
        <a href={`/agendar/${slug}`} target="_blank" rel="noreferrer" className="btn-secondary text-sm">
          Ver minha página
        </a>
      </div>

      {message ? (
        <div
          role="status"
          className={`mt-3 rounded-xl border p-3 text-sm ${
            message.ok ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {message.text}
        </div>
      ) : null}
    </div>
  );
}
