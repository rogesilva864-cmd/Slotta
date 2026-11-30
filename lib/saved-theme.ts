import { isValidThemeColor, isValidThemeMode, type ThemeColor, type ThemeMode } from './theme';

const KEY = 'slotta:theme';

type SavedTheme = { color: ThemeColor; mode: ThemeMode };

/** Converte o texto guardado no navegador; qualquer coisa fora do esperado vira null. */
export function parseSavedTheme(raw: string | null): SavedTheme | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return isValidThemeColor(value?.color) && isValidThemeMode(value?.mode) ? { color: value.color, mode: value.mode } : null;
  } catch {
    return null;
  }
}

/**
 * Última cor salva neste navegador (no cadastro ou no painel), usada só para
 * abrir a página de cadastro com ela. A cor da empresa fica sempre no banco.
 */
export function readSavedTheme() {
  try {
    return parseSavedTheme(window.localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function rememberTheme(theme: SavedTheme) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(theme));
  } catch {
    // Navegador sem armazenamento (ex.: modo privado): o cadastro abre no padrão.
  }
}
