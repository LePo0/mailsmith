import type { ParseResult } from '../format/issues';
import type { Brand, Template, Theme } from '../format/schemas';
import { applyTheme } from './apply-theme';
import { inlineCss } from './css';
import { DEFAULT_THEME } from './default-theme';
import { fillBody, fillSubject, resolveSlots } from './fill';
import { markdownToHtml, toPlainText } from './markdown';
import { sanitize } from './sanitize';
import { validateValues, type Values } from './values';

export interface RenderedEmail {
  subject: string;
  /** Sanitized, inline-styled HTML, ready for `text/html` on the clipboard. */
  html: string;
  /** Plain-text version, for `text/plain`, share and `mailto:`. */
  text: string;
}

export interface RenderOptions {
  /** Do not report empty required fields (live preview). Default: false. */
  partial?: boolean;
}

function withSignature(markdown: string, brand: Brand): string {
  const signature = brand.signature?.trim();
  return signature ? `${markdown.trimEnd()}\n\n${signature}\n` : markdown;
}

/**
 * Full pipeline: validate → fill → Markdown → theme → inline CSS → sanitize,
 * plus the plain-text version. Never throws on bad templates or values.
 */
export function render(
  template: Template,
  values: Values,
  theme: Theme = DEFAULT_THEME,
  brand: Brand = {},
  options: RenderOptions = {},
): ParseResult<RenderedEmail> {
  const valid = validateValues(template, values, { partial: options.partial ?? false });
  if (!valid.ok) return valid;

  const subject = fillSubject(template, valid.value);
  const htmlBody = fillBody(template, valid.value, 'html');
  const textBody = fillBody(template, valid.value, 'text');
  const issues = [subject, htmlBody, textBody].flatMap((r) => (r.ok ? [] : r.issues));
  if (!subject.ok || !htmlBody.ok || !textBody.ok) {
    // The html and text passes report the same body errors: keep one copy.
    const unique = new Map(issues.map((issue) => [JSON.stringify(issue), issue]));
    return { ok: false, issues: [...unique.values()] };
  }

  const contentHtml = resolveSlots(
    markdownToHtml(withSignature(htmlBody.value.markdown, brand)),
    htmlBody.value.slots,
    'html',
  );
  const themed = applyTheme(contentHtml, theme, brand);
  if (!themed.ok) return themed;

  const text = resolveSlots(
    toPlainText(withSignature(textBody.value.markdown, brand)),
    textBody.value.slots,
    'text',
  ).replace(/\n{3,}/g, '\n\n');

  return {
    ok: true,
    value: { subject: subject.value, html: sanitize(inlineCss(themed.value)).trim(), text },
  };
}
