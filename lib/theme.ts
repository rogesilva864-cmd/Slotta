/**
 * Visual da página pública de cada empresa (Company.themeColor e Company.themeMode).
 *
 * As cores são prontas, e não livres, para o texto continuar fácil de ler em
 * qualquer combinação (os contrastes são conferidos em tests/theme.test.ts).
 * O padrão do banco (azul + escuro) é o visual original: as empresas que já
 * existiam não mudam. Empresas novas são criadas com NEW_COMPANY_THEME.
 */
export type ThemeColor = 'azul' | 'rose' | 'nude' | 'dourado' | 'verde' | 'vinho' | 'lilas';
export type ThemeMode = 'claro' | 'escuro';

export const DEFAULT_THEME_COLOR: ThemeColor = 'azul';
export const DEFAULT_THEME_MODE: ThemeMode = 'escuro';

/** Visual inicial de quem se cadastra agora (ver /api/register). */
export const NEW_COMPANY_THEME: { themeColor: ThemeColor; themeMode: ThemeMode } = { themeColor: 'azul', themeMode: 'claro' };

type Palette = {
  /** Fundo da página. */
  bg: string;
  /** Fundo dos cartões. */
  surface: string;
  /** Fundo do botão principal (cor sólida ou início/fim do degradê). */
  button: string;
  buttonEnd?: string;
  /** Texto sobre o botão principal. */
  onButton: string;
  /** Cor de destaque usada em textos e bordas. */
  accent: string;
};

export const THEME_COLORS: { key: ThemeColor; label: string; swatch: string; claro: Palette; escuro: Palette }[] = [
  {
    key: 'azul',
    label: 'Azul',
    swatch: '#2f7dff',
    claro: { bg: '#f2f6fd', surface: '#ffffff', button: '#1f5fd6', onButton: '#ffffff', accent: '#1f5fd6' },
    escuro: { bg: '#050d1a', surface: '#0b1626', button: '#2f7dff', buttonEnd: '#12d0ff', onButton: '#ffffff', accent: '#67e8f9' },
  },
  {
    key: 'rose',
    label: 'Rosé',
    swatch: '#c9557f',
    claro: { bg: '#fdf4f6', surface: '#ffffff', button: '#ad3b66', onButton: '#ffffff', accent: '#a33560' },
    escuro: { bg: '#170d12', surface: '#24151c', button: '#f0a3bd', onButton: '#2a0d18', accent: '#f5b3c9' },
  },
  {
    key: 'nude',
    label: 'Nude',
    swatch: '#b98a6e',
    claro: { bg: '#faf5f1', surface: '#ffffff', button: '#875741', onButton: '#ffffff', accent: '#7f513c' },
    escuro: { bg: '#15100d', surface: '#221a15', button: '#e0b89c', onButton: '#2a1a10', accent: '#e8c6ae' },
  },
  {
    key: 'dourado',
    label: 'Dourado',
    swatch: '#c19a35',
    claro: { bg: '#fbf7ec', surface: '#ffffff', button: '#80600f', onButton: '#ffffff', accent: '#785a0c' },
    escuro: { bg: '#13110b', surface: '#201c12', button: '#e3c06b', onButton: '#261c05', accent: '#ecd08a' },
  },
  {
    key: 'verde',
    label: 'Verde',
    swatch: '#3f8a60',
    claro: { bg: '#f2f8f4', surface: '#ffffff', button: '#2f6b4a', onButton: '#ffffff', accent: '#2a6243' },
    escuro: { bg: '#0a130e', surface: '#132019', button: '#7fcf9f', onButton: '#0a2416', accent: '#9adbb4' },
  },
  {
    key: 'vinho',
    label: 'Vinho',
    swatch: '#8a2342',
    claro: { bg: '#fbf3f4', surface: '#ffffff', button: '#7d1f3a', onButton: '#ffffff', accent: '#7d1f3a' },
    escuro: { bg: '#160a0e', surface: '#251219', button: '#ad3658', onButton: '#ffffff', accent: '#f0a0b6' },
  },
  {
    key: 'lilas',
    label: 'Lilás',
    swatch: '#8f6bc9',
    claro: { bg: '#f7f4fc', surface: '#ffffff', button: '#6b45a1', onButton: '#ffffff', accent: '#643e9a' },
    escuro: { bg: '#110d18', surface: '#1d1628', button: '#c0a2ee', onButton: '#1d1033', accent: '#d0b9f3' },
  },
];

/** Cores de texto e avisos, iguais para todas as cores de cada fundo. */
export const MODE_TOKENS: Record<ThemeMode, { text: string; muted: string; ok: string; error: string; warn: string }> = {
  claro: { text: '#2a2226', muted: '#62575c', ok: '#17633f', error: '#a8243b', warn: '#7a4d06' },
  escuro: { text: '#ffffff', muted: '#cbd5e1', ok: '#6ee7b7', error: '#fda4af', warn: '#fde68a' },
};

export function isValidThemeColor(value: unknown): value is ThemeColor {
  return typeof value === 'string' && THEME_COLORS.some((color) => color.key === value);
}

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'claro' || value === 'escuro';
}

/** false enquanto a empresa estiver num dos visuais iniciais, sem ter escolhido o seu. */
export function isCustomTheme(color?: string | null, mode?: string | null) {
  const isOriginal = color === DEFAULT_THEME_COLOR && mode === DEFAULT_THEME_MODE;
  const isInitial = color === NEW_COMPANY_THEME.themeColor && mode === NEW_COMPANY_THEME.themeMode;
  return !isOriginal && !isInitial;
}

/** Aceita qualquer texto vindo do banco; valor desconhecido cai no padrão. */
export function resolveTheme(color?: string | null, mode?: string | null) {
  const safeColor = isValidThemeColor(color) ? color : DEFAULT_THEME_COLOR;
  const safeMode = isValidThemeMode(mode) ? mode : DEFAULT_THEME_MODE;
  const palette = THEME_COLORS.find((item) => item.key === safeColor)![safeMode];
  return { color: safeColor, mode: safeMode, palette, tokens: MODE_TOKENS[safeMode] };
}

/** Variáveis CSS lidas pelas classes `.pub` em globals.css. */
export function themeVars(color?: string | null, mode?: string | null): Record<string, string> {
  const { palette, tokens } = resolveTheme(color, mode);
  return {
    '--pub-bg': palette.bg,
    '--pub-surface': palette.surface,
    '--pub-button': palette.buttonEnd ? `linear-gradient(135deg, ${palette.button} 0%, ${palette.buttonEnd} 100%)` : palette.button,
    '--pub-on-button': palette.onButton,
    '--pub-accent': palette.accent,
    '--pub-text': tokens.text,
    '--pub-muted': tokens.muted,
    '--pub-ok': tokens.ok,
    '--pub-error': tokens.error,
    '--pub-warn': tokens.warn,
  };
}
