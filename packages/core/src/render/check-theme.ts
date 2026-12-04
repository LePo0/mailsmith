import type { FormatIssue, ParseResult } from '../format/issues';
import type { Theme } from '../format/schemas';
import { parseTheme } from '../format/theme';
import { applyTheme, checkThemeLayout } from './apply-theme';

/** Markup a theme layout may not contain: active content, forms and document-level tags. */
const FORBIDDEN_TAGS = [
  'script',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'link',
  'meta',
  'base',
  'svg',
  'math',
];

const RULES: { pattern: RegExp; message: (match: RegExpExecArray) => string }[] = [
  {
    pattern: new RegExp(`<\\s*(${FORBIDDEN_TAGS.join('|')})\\b`, 'gi'),
    message: (m) => `must not contain <${m[1]!.toLowerCase()}> tags`,
  },
  {
    pattern: /<[^>]*?\son[a-z]+\s*=/gi,
    message: () => 'must not use event handler attributes (onclick, onload…)',
  },
  {
    pattern: /\b(?:java|vb)script\s*:/gi,
    message: () => 'must not use javascript: URLs',
  },
  {
    pattern: /expression\s*\(|@import\b|behavior\s*:|-moz-binding/gi,
    message: () => 'must not use CSS expressions, imports or bindings',
  },
];

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (source.charCodeAt(i) === 10) line++;
  return line;
}

/**
 * Security and consistency checks for a theme (an untrusted, shareable file),
 * run on import. Rendering still sanitizes the result; these checks reject bad
 * files early, with readable errors.
 */
export function checkTheme(theme: Theme): FormatIssue[] {
  const { body } = theme;
  const issues: FormatIssue[] = [];
  for (const rule of RULES) {
    for (const match of body.matchAll(rule.pattern)) {
      issues.push({ path: 'body', line: lineAt(body, match.index), message: rule.message(match) });
    }
  }

  const slots = [...body.matchAll(/\{\{\{\s*content\s*\}\}\}/g)].length;
  if (slots !== 1) {
    issues.push({ path: 'body', message: 'must contain {{{content}}} exactly once' });
  }

  issues.push(...checkThemeLayout(body));
  if (issues.length > 0) return issues;

  // Catches layouts using tokens they do not declare (`{{brand.x}}`).
  const trial = applyTheme('', theme, {});
  return trial.ok ? [] : trial.issues;
}

/** Parses an imported `.theme.md` (untrusted): format, then the checks above. */
export function parseThemeImport(source: string): ParseResult<Theme> {
  const parsed = parseTheme(source);
  if (!parsed.ok) return parsed;
  const issues = checkTheme(parsed.value);
  return issues.length > 0 ? { ok: false, issues } : parsed;
}
