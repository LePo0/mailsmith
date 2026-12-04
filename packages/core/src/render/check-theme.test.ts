import { describe, expect, it } from 'vitest';
import { parseTheme } from '../format/theme';
import { readRepoFile } from '../test/fixtures';
import { checkTheme } from './check-theme';
import { DEFAULT_THEME, DEFAULT_THEME_SOURCE } from './default-theme';

const theme = (body: string, tokens = {}) => ({
  formatVersion: 1 as const,
  name: 'T',
  tokens,
  body,
});

describe('built-in themes', () => {
  it('ships the default theme as themes/minimal.theme.md', () => {
    expect(readRepoFile('themes/minimal.theme.md')).toBe(DEFAULT_THEME_SOURCE);
  });

  it.each(['themes/minimal.theme.md', 'themes/header-banner.theme.md'])('%s passes', (file) => {
    const parsed = parseTheme(readRepoFile(file));
    expect(parsed.ok && checkTheme(parsed.value)).toEqual([]);
  });

  it('accepts the default theme', () => {
    expect(checkTheme(DEFAULT_THEME)).toEqual([]);
  });
});

describe('checkTheme', () => {
  it('rejects scripts and other active content, with lines', () => {
    const issues = checkTheme(
      theme('<p>{{{content}}}</p>\n<SCRIPT>alert(1)</script>\n<iframe src="https://x"></iframe>'),
    );
    expect(issues).toEqual([
      { path: 'body', line: 2, message: 'must not contain <script> tags' },
      { path: 'body', line: 3, message: 'must not contain <iframe> tags' },
    ]);
  });

  it('rejects event handlers, javascript: URLs and CSS expressions', () => {
    const messages = checkTheme(
      theme(
        '<img src="https://x" onerror="x()">{{{content}}}<a href="JavaScript:x()">a</a><div style="width: expression(1)"></div><style>@import url(https://x);</style>',
      ),
    ).map((i) => i.message);
    expect(messages).toEqual([
      'must not use event handler attributes (onclick, onload…)',
      'must not use javascript: URLs',
      'must not use CSS expressions, imports or bindings',
      'must not use CSS expressions, imports or bindings',
    ]);
  });

  it('does not flag "on" words in text', () => {
    expect(checkTheme(theme('<p>Based on=yes</p>{{{content}}}'))).toEqual([]);
  });

  it('requires exactly one content slot and only declared tokens', () => {
    expect(checkTheme(theme('<p>no slot</p>'))).toEqual([
      { path: 'body', message: 'must contain {{{content}}} exactly once' },
    ]);
    expect(checkTheme(theme('{{{content}}}{{{content}}}'))[0]?.message).toBe(
      'must contain {{{content}}} exactly once',
    );
    expect(checkTheme(theme('{{{ content }}}<b style="color: {{brand.primary}}">x</b>'))).toEqual([
      expect.objectContaining({ message: 'uses "primary", which is not a declared token' }),
    ]);
    expect(
      checkTheme(theme('{{{content}}}{{brand.primary}}', { primary: { type: 'color' } })),
    ).toEqual([]);
  });

  it('keeps the triple-stash and partial rules', () => {
    expect(checkTheme(theme('{{{content}}}{{{brand.logo}}}')).map((i) => i.message)).toContain(
      'may only use {{{ }}} for {{{content}}}',
    );
  });
});
