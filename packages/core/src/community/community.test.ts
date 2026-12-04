// @vitest-environment jsdom
/**
 * Validates every shared file in `templates/` and `themes/` (run by `pnpm validate`
 * and in CI). A contributed file must parse, be canonical, pass the security
 * checks and render with every theme.
 */
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFieldTypes } from '../fields/registry';
import { formatIssues } from '../format/issues';
import type { Field, Template, Theme } from '../format/schemas';
import { parseTemplate, serializeTemplate } from '../format/template';
import { serializeTheme } from '../format/theme';
import { parseThemeImport } from '../render/check-theme';
import { render } from '../render/render';
import type { Values } from '../render/values';
import { readRepoFile } from '../test/fixtures';

const FILE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function list(dir: string): string[] {
  return readdirSync(resolve(process.cwd(), '../..', dir))
    .filter((name) => !name.startsWith('.') && name !== 'README.md')
    .sort();
}

function sampleValue(field: Field): unknown {
  switch (field.type) {
    case 'list':
      return ['First item', 'Second item'];
    case 'date':
      return '2026-12-04';
    case 'number':
      return 42;
    case 'select':
      return field.options?.[0] ?? '';
    case 'repeat':
      return [
        sampleValues({ fields: field.fields ?? [] }),
        sampleValues({ fields: field.fields ?? [] }),
      ];
    default:
      return `Sample ${field.label ?? field.id}`;
  }
}

/** A filled value for every field, so required-field checks pass. */
function sampleValues(template: Pick<Template, 'fields'>): Values {
  return Object.fromEntries(template.fields.map((field) => [field.id, sampleValue(field)]));
}

const templateFiles = list('templates');
const themeFiles = list('themes');

const themes: { file: string; theme: Theme }[] = [];
for (const file of themeFiles) {
  const parsed = parseThemeImport(readRepoFile(`themes/${file}`));
  if (parsed.ok) themes.push({ file, theme: parsed.value });
}

describe('community templates (templates/)', () => {
  it('has at least one template', () => {
    expect(templateFiles.length).toBeGreaterThan(0);
  });

  describe.each(templateFiles)('%s', (file) => {
    const source = readRepoFile(`templates/${file}`);
    const parsed = parseTemplate(source);

    it('is named like "my-template.md" (lowercase, dashes)', () => {
      expect(file.endsWith('.md') && FILE_NAME.test(file.slice(0, -'.md'.length))).toBe(true);
    });

    it('is a valid template', () => {
      const issues = parsed.ok ? checkFieldTypes(parsed.value) : parsed.issues;
      expect(issues, formatIssues(issues)).toEqual([]);
    });

    it('is in canonical form (run the app export, or fix the diff shown)', () => {
      if (!parsed.ok) return;
      expect(serializeTemplate(parsed.value)).toBe(source);
    });

    it.each(themes.map(({ file: themeFile, theme }) => [themeFile, theme] as const))(
      'renders with %s',
      (_themeFile, theme) => {
        if (!parsed.ok) return;
        const result = render(parsed.value, sampleValues(parsed.value), theme, {});
        expect(
          result.ok ? [] : result.issues,
          result.ok ? '' : formatIssues(result.issues),
        ).toEqual([]);
      },
    );
  });

  it('has unique template names', () => {
    const names = templateFiles.flatMap((file) => {
      const parsed = parseTemplate(readRepoFile(`templates/${file}`));
      return parsed.ok ? [parsed.value.name.toLowerCase()] : [];
    });
    expect(names.length).toBe(new Set(names).size);
  });
});

describe('community themes (themes/)', () => {
  it('has at least one theme', () => {
    expect(themeFiles.length).toBeGreaterThan(0);
  });

  describe.each(themeFiles)('%s', (file) => {
    const source = readRepoFile(`themes/${file}`);
    const parsed = parseThemeImport(source);

    it('is named like "my-theme.theme.md" (lowercase, dashes)', () => {
      const suffix = '.theme.md';
      expect(file.endsWith(suffix) && FILE_NAME.test(file.slice(0, -suffix.length))).toBe(true);
    });

    it('is a valid, safe theme', () => {
      expect(parsed.ok ? [] : parsed.issues, parsed.ok ? '' : formatIssues(parsed.issues)).toEqual(
        [],
      );
    });

    it('is in canonical form', () => {
      if (!parsed.ok) return;
      expect(serializeTheme(parsed.value)).toBe(source);
    });
  });
});
