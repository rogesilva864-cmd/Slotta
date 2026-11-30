import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MODE_TOKENS, NEW_COMPANY_THEME, THEME_COLORS, isCustomTheme, isValidThemeColor, isValidThemeMode, resolveTheme } from '../lib/theme';
import { companyInitials } from '../lib/initials';
import { emailSenderName } from '../lib/mailer';
import { parseSavedTheme } from '../lib/saved-theme';
import { registerSchema } from '../lib/validators';

function rgb(hex: string) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

/** Mesma mistura do color-mix(in srgb, ...) usado em globals.css. */
function mix(top: string, share: number, base: string) {
  const [a, b] = [rgb(top), rgb(base)];
  return `#${a.map((value, i) => Math.round(value * share + b[i] * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('theme', () => {
  it('keeps every color readable on both backgrounds (WCAG AA)', () => {
    for (const color of THEME_COLORS) {
      for (const mode of ['claro', 'escuro'] as const) {
        const palette = color[mode];
        const tokens = MODE_TOKENS[mode];
        const selected = mix(palette.accent, 0.12, palette.surface);
        const pageTop = mix(palette.accent, 0.12, palette.bg);
        const pairs: [string, string, string][] = [
          ['texto', tokens.text, palette.surface],
          ['texto na opção escolhida', tokens.text, selected],
          ['texto secundário', tokens.muted, palette.surface],
          ['texto secundário na opção escolhida', tokens.muted, selected],
          ['texto secundário no fundo', tokens.muted, pageTop],
          ['destaque', palette.accent, palette.surface],
          ['destaque na opção escolhida', palette.accent, selected],
          ['iniciais', palette.accent, mix(palette.accent, 0.14, palette.surface)],
          ['sucesso', tokens.ok, mix(palette.accent, 0.08, palette.surface)],
          ['erro', tokens.error, mix(tokens.error, 0.06, palette.surface)],
          ['aviso', tokens.warn, mix(tokens.warn, 0.08, palette.surface)],
        ];
        // O degradê azul escuro é o botão original, mantido de propósito para quem já usa.
        if (!palette.buttonEnd) pairs.push(['botão', palette.onButton, palette.button]);

        for (const [label, foreground, background] of pairs) {
          const ratio = contrast(foreground, background);
          assert.ok(ratio >= 4.5, `${color.label} ${mode}, ${label}: ${ratio.toFixed(2)}`);
        }
      }
    }
  });

  it('falls back to the original look for unknown values', () => {
    assert.equal(resolveTheme('</style>', 'x').color, 'azul');
    assert.equal(resolveTheme(null, undefined).mode, 'escuro');
    assert.equal(resolveTheme('rose', 'claro').palette.surface, '#ffffff');
  });

  it('starts new companies in light nude without counting it as a choice', () => {
    assert.deepEqual(NEW_COMPANY_THEME, { themeColor: 'nude', themeMode: 'claro' });
    assert.equal(isCustomTheme('nude', 'claro'), false);
    assert.equal(isCustomTheme('azul', 'escuro'), false);
    assert.equal(isCustomTheme('azul', 'claro'), true);
    assert.equal(isCustomTheme('rose', 'claro'), true);
  });

  it('validates only the offered options', () => {
    assert.equal(isValidThemeColor('rose'), true);
    assert.equal(isValidThemeColor('#ff0000'), false);
    assert.equal(isValidThemeColor(['rose']), false);
    assert.equal(isValidThemeMode('claro'), true);
    assert.equal(isValidThemeMode('light'), false);
  });
});

describe('signup theme and photo', () => {
  const base = {
    companyName: 'Ana', companyEmail: 'a@exemplo.test', slug: 'ana', adminName: 'Ana', adminEmail: 'a@exemplo.test', password: 'abcdef',
    services: [{ name: 'Corte', price: 40, durationMinutes: 40 }],
  };

  it('accepts a signup with or without photo and colors', () => {
    assert.equal(registerSchema.safeParse(base).success, true);
    assert.equal(registerSchema.safeParse({ ...base, logo: null }).success, true);
    assert.equal(registerSchema.safeParse({ ...base, logo: 'data:image/jpeg;base64,AAAA', themeColor: 'rose', themeMode: 'escuro' }).success, true);
  });

  it('rejects anything outside the offered options', () => {
    assert.equal(registerSchema.safeParse({ ...base, themeColor: 'red' }).success, false);
    assert.equal(registerSchema.safeParse({ ...base, themeMode: 'dark' }).success, false);
    assert.equal(registerSchema.safeParse({ ...base, logo: 'https://exemplo.test/foto.jpg' }).success, false);
    assert.equal(registerSchema.safeParse({ ...base, logo: 'data:image/svg+xml;base64,AAAA' }).success, false);
    assert.equal(registerSchema.safeParse({ ...base, logo: 'data:image/jpeg;base64,' + 'A'.repeat(400_000) }).success, false);
  });

  it('ignores broken values saved in the browser', () => {
    assert.deepEqual(parseSavedTheme('{"color":"verde","mode":"claro"}'), { color: 'verde', mode: 'claro' });
    assert.equal(parseSavedTheme('{"color":"x","mode":"claro"}'), null);
    assert.equal(parseSavedTheme('null'), null);
    assert.equal(parseSavedTheme('{'), null);
    assert.equal(parseSavedTheme(null), null);
  });
});

describe('company initials', () => {
  it('uses the first two meaningful words', () => {
    assert.equal(companyInitials('Jordânia Martins Estética Feminina'), 'JM');
    assert.equal(companyInitials('Studio da Ana'), 'SA');
    assert.equal(companyInitials('Dra. Érica Coelho'), 'ÉC');
    assert.equal(companyInitials('Studio Exemplo · Sobrancelhas'), 'SE');
    assert.equal(companyInitials('  '), '');
  });

  it('never returns markup', () => {
    assert.match(companyInitials('<script>alert(1)</script>'), /^[\p{L}\p{N}]*$/u);
  });
});

describe('email sender name', () => {
  it('keeps the company name on a single safe line', () => {
    assert.equal(emailSenderName('Studio Ana\r\nBcc: x@y.com'), 'Studio Ana Bcc: x@y.com');
    assert.equal(emailSenderName('Ana <a@b.com>'), 'Ana a@b.com');
    assert.equal(emailSenderName('A'.repeat(100)).length, 70);
  });
});
