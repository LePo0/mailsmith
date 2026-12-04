import { describe, expect, it } from 'vitest';
import { formatIssues } from './issues';
import { BrandSchema, type Theme } from './schemas';
import { parseTheme, serializeTheme } from './theme';

const source = `---
formatVersion: 1
name: Minimal
tokens:
  primary: { type: color, label: Primary color, default: "#1f2937" }
  logo: { type: image }
  font: { type: font, default: "Arial, Helvetica, sans-serif" }
---
<table role="presentation" width="100%"><tr><td style="color: {{brand.primary}}">{{{content}}}</td></tr></table>
`;

function parseOk(text: string): Theme {
  const result = parseTheme(text);
  if (!result.ok) throw new Error(formatIssues(result.issues));
  return result.value;
}

describe('parseTheme / serializeTheme', () => {
  it('parses tokens and keeps the HTML body verbatim', () => {
    const theme = parseOk(source);
    expect(theme.tokens.primary).toEqual({
      type: 'color',
      label: 'Primary color',
      default: '#1f2937',
    });
    expect(theme.tokens.logo).toEqual({ type: 'image' });
    expect(theme.body).toContain('{{{content}}}');
  });

  it('serializes canonically and round-trips', () => {
    expect(serializeTheme(parseOk(source))).toBe(source);
  });

  it('rejects an unknown token type and an invalid color default', () => {
    const result = parseTheme(
      '---\nformatVersion: 1\nname: T\ntokens:\n  a: { type: sound }\n  b: { type: color, default: red }\n---\n',
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toEqual([
      { path: 'tokens.a.type', message: 'must be one of: color, image, font, text', line: 5 },
      { path: 'tokens.b.default', message: expect.stringContaining('hex color'), line: 6 },
    ]);
  });

  it('rejects invalid token names', () => {
    const result = parseTheme(
      '---\nformatVersion: 1\nname: T\ntokens:\n  bad-name: { type: text }\n---\n',
    );
    expect(result.ok).toBe(false);
  });
});

describe('BrandSchema', () => {
  it('accepts a complete brand', () => {
    expect(
      BrandSchema.safeParse({
        primary: '#1a73e8',
        accent: '#fff',
        logo: 'https://example.com/logo.png',
        font: 'Georgia, serif',
        signature: '**Jane** – ACME',
      }).success,
    ).toBe(true);
  });

  it('accepts an empty brand', () => {
    expect(BrandSchema.safeParse({}).success).toBe(true);
  });

  it.each([{ primary: 'blue' }, { logo: 'http://insecure.example/logo.png' }, { extra: 1 }])(
    'rejects %j',
    (brand) => {
      expect(BrandSchema.safeParse(brand).success).toBe(false);
    },
  );
});
