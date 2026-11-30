'use client';

import { Check } from 'lucide-react';
import { THEME_COLORS, type ThemeColor, type ThemeMode } from '@/lib/theme';

const MODES: { key: ThemeMode; label: string }[] = [
  { key: 'claro', label: 'Claro' },
  { key: 'escuro', label: 'Escuro' },
];

/** Escolha de cor e fundo, usada no cadastro e em Configurações. */
export function ThemePicker({
  color,
  mode,
  onChange,
  disabled = false,
}: {
  color: ThemeColor;
  mode: ThemeMode;
  onChange: (theme: { color: ThemeColor; mode: ThemeMode }) => void;
  disabled?: boolean;
}) {
  return (
    <>
      <p className="text-sm font-medium">Cor principal</p>
      <div className="mt-3 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Cor principal">
        {THEME_COLORS.map((option) => (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={option.key === color}
            disabled={disabled}
            onClick={() => onChange({ color: option.key, mode })}
            className="theme-option flex flex-col items-center gap-2 px-1 py-3 text-xs"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ backgroundColor: option.swatch }} aria-hidden>
              {option.key === color ? <Check size={18} strokeWidth={3} /> : null}
            </span>
            {option.label}
          </button>
        ))}
      </div>

      <p className="mt-5 text-sm font-medium">Fundo</p>
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Fundo da página">
        {MODES.map((option) => (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={option.key === mode}
            disabled={disabled}
            onClick={() => onChange({ color, mode: option.key })}
            className="theme-option px-3 py-2.5 text-sm"
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}
