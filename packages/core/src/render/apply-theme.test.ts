import { describe, expect, it } from 'vitest';
import type { Theme } from '../format/schemas';
import { applyTheme, checkThemeLayout, resolveBrandTokens } from './apply-theme';
import { DEFAULT_THEME } from './default-theme';

const theme = (body: string, tokens: Theme['tokens'] = {}): Theme => ({
  formatVersion: 1,
  name: 'T',
  tokens,
  body,
});

describe('resolveBrandTokens', () => {
  const t = theme('', {
    primary: { type: 'color', default: '#111111' },
    logo: { type: 'image' },
    font: { type: 'font', default: 'Arial, sans-serif' },
    tagline: { type: 'text', default: 'A & B' },
  });

  it('uses brand values over defaults', () => {
    expect(resolveBrandTokens(t, { primary: '#abcdef', logo: 'https://e.com/l.png' })).toEqual({
      primary: '#abcdef',
      logo: 'https://e.com/l.png',
      font: 'Arial, sans-serif',
      tagline: 'A &amp; B',
    });
  });

  it('falls back to the default when a brand value is unsafe', () => {
    const brand = {
      primary: 'red;background:url(x)',
      font: 'x"><script>',
      logo: 'javascript:alert(1)',
    };
    expect(resolveBrandTokens(t, brand)).toMatchObject({
      primary: '#111111',
      font: 'Arial, sans-serif',
      logo: '',
    });
  });
});

describe('checkThemeLayout', () => {
  it('allows {{{content}}} only', () => {
    expect(checkThemeLayout('<div>{{{content}}}</div>')).toEqual([]);
    expect(checkThemeLayout('<div>\n{{{brand.logo}}}</div>')).toEqual([
      { path: 'body', line: 2, message: 'may only use {{{ }}} for {{{content}}}' },
    ]);
  });

  it('rejects partials', () => {
    expect(checkThemeLayout('{{> header}}')[0]?.message).toBe('must not use partials');
  });

  it('accepts the default theme', () => {
    expect(checkThemeLayout(DEFAULT_THEME.body)).toEqual([]);
  });
});

describe('applyTheme', () => {
  it('fills content and tokens', () => {
    const t = theme('<td style="color: {{brand.c}}">{{{content}}}</td>', {
      c: { type: 'color', default: '#000' },
    });
    expect(applyTheme('<p>Hi</p>', t, {})).toEqual({
      ok: true,
      value: '<td style="color: #000"><p>Hi</p></td>',
    });
  });

  it('reports tokens that the theme does not declare', () => {
    expect(applyTheme('', theme('{{brand.accent}}'), {})).toEqual({
      ok: false,
      issues: [{ path: 'body', line: 1, message: expect.stringContaining('not a declared token') }],
    });
  });

  it('refuses unsafe layouts', () => {
    expect(applyTheme('', theme('{{{brand.x}}}'), {}).ok).toBe(false);
  });
});
