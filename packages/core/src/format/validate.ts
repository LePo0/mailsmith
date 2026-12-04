import type { ParseResult } from './issues';
import { TemplateSchema, ThemeSchema, type Template, type Theme } from './schemas';
import { zodIssues } from './zod-issues';

/** Validates an in-memory template (e.g. from the editor). Issues have no line numbers. */
export function validateTemplate(value: unknown): ParseResult<Template> {
  const result = TemplateSchema.safeParse(value);
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, issues: zodIssues(result.error, value) };
}

/** Validates an in-memory theme. Issues have no line numbers. */
export function validateTheme(value: unknown): ParseResult<Theme> {
  const result = ThemeSchema.safeParse(value);
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, issues: zodIssues(result.error, value) };
}
