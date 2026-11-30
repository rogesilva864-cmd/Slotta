'use client';

import { useState } from 'react';
import { CompanyAvatar } from '../company-avatar';
import { PublicShell } from '../public-shell';
import { ThemePicker } from '../theme-picker';
import { rememberTheme } from '@/lib/saved-theme';
import type { ThemeColor, ThemeMode } from '@/lib/theme';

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
      rememberTheme({ color, mode });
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

      <div className="mt-5 text-slate-100">
        <ThemePicker
          color={color}
          mode={mode}
          disabled={saving}
          onChange={(theme) => {
            setColor(theme.color);
            setMode(theme.mode);
            setMessage(null);
          }}
        />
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
