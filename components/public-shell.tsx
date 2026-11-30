import type { CSSProperties, ReactNode } from 'react';
import { resolveTheme, themeVars } from '@/lib/theme';

/** Aplica a cor e o fundo escolhidos pela empresa a tudo que estiver dentro. */
export function PublicShell({
  color,
  mode,
  preview = false,
  children,
}: {
  color?: string | null;
  mode?: string | null;
  /** Dentro do painel: mostra só um trecho, sem ocupar a tela toda. */
  preview?: boolean;
  children: ReactNode;
}) {
  const theme = resolveTheme(color, mode);
  return (
    <div
      className={preview ? 'pub pub-preview' : 'pub pub-page'}
      data-mode={theme.mode}
      style={themeVars(theme.color, theme.mode) as CSSProperties}
    >
      {children}
    </div>
  );
}
