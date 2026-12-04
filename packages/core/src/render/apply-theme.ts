import Handlebars from 'handlebars';
import { escapeHtml } from '../fields/escape';
import type { FormatIssue, ParseResult } from '../format/issues';
import { TOKEN_VALUE_SCHEMAS, type Brand, type Theme } from '../format/schemas';

type HbNode = { type: string; loc?: { start: { line: number } } } & Record<string, unknown>;

/**
 * Security rules for theme layouts (themes are untrusted, shareable files):
 * no partials, no custom helpers, and `{{{ }}}` only for the `content` slot.
 */
export function checkThemeLayout(body: string): FormatIssue[] {
  let ast: hbs.AST.Program;
  try {
    ast = Handlebars.parse(body);
  } catch (error) {
    const line = /line (\d+)/.exec(String(error))?.[1];
    return [
      {
        path: 'body',
        message: 'has a template syntax error',
        ...(line && { line: Number(line) }),
      },
    ];
  }
  const issues: FormatIssue[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (typeof value !== 'object' || value === null) return;
    const node = value as HbNode;
    const line = node.loc?.start.line;
    const at = line !== undefined ? { line } : {};
    if (node.type === 'PartialStatement' || node.type === 'PartialBlockStatement') {
      issues.push({ path: 'body', message: 'must not use partials', ...at });
    }
    if (node.type === 'MustacheStatement' && node.escaped === false) {
      const path = node.path as { original?: unknown } | undefined;
      if (path?.original !== 'content') {
        issues.push({
          path: 'body',
          message: 'may only use {{{ }}} for {{{content}}}',
          ...at,
        });
      }
    }
    Object.values(node).forEach(visit);
  };
  visit(ast.body);
  return issues;
}

/**
 * Resolves the values of the theme's tokens: brand value if valid, else the
 * token default, else empty. Values are made safe for HTML attributes and
 * `<style>` blocks (colors, URLs and fonts are format-checked, text is escaped).
 */
export function resolveBrandTokens(theme: Theme, brand: Brand): Record<string, string> {
  const brandValues: Record<string, unknown> = brand;
  return Object.fromEntries(
    Object.entries(theme.tokens).map(([name, token]) => {
      const check = TOKEN_VALUE_SCHEMAS[token.type];
      const candidates = [brandValues[name], token.default];
      const value = candidates.find(
        (candidate): candidate is string =>
          typeof candidate === 'string' && candidate !== '' && check.safeParse(candidate).success,
      );
      const safe = value === undefined ? '' : token.type === 'text' ? escapeHtml(value) : value;
      return [name, safe];
    }),
  );
}

const hb = Handlebars.create();
hb.unregisterHelper('log');
hb.unregisterHelper('lookup');

/** Wraps rendered content HTML in the theme layout, with brand tokens filled in. */
export function applyTheme(contentHtml: string, theme: Theme, brand: Brand): ParseResult<string> {
  const issues = checkThemeLayout(theme.body);
  if (issues.length > 0) return { ok: false, issues };
  try {
    const layout = hb.compile(theme.body, {
      noEscape: true, // token values are pre-escaped by resolveBrandTokens
      strict: true,
      knownHelpers: {},
      knownHelpersOnly: true,
    });
    const html = layout(
      { content: contentHtml, brand: resolveBrandTokens(theme, brand) },
      { allowProtoPropertiesByDefault: false, allowProtoMethodsByDefault: false },
    );
    return { ok: true, value: html };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const unknown = /^"?(.+?)"? not defined in .* - (\d+):\d+$/.exec(message);
    return {
      ok: false,
      issues: [
        unknown
          ? {
              path: 'body',
              line: Number(unknown[2]),
              message: `uses "${unknown[1]}", which is not a declared token`,
            }
          : { path: 'body', message: message.split('\n')[0] ?? message },
      ],
    };
  }
}
