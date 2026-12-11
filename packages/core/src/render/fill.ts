import Handlebars from 'handlebars';
import { getFieldType } from '../fields';
import { escapeHtml } from '../fields/escape';
import type { FormatIssue, ParseResult } from '../format/issues';
import { DEFAULT_LOCALE, type Field, type Template } from '../format/schemas';
import type { Values } from './values';

/**
 * `html`: the output is Markdown that will become HTML (values are HTML- and Markdown-escaped).
 * `text`: the output is Markdown that will become plain text (values are Markdown-escaped).
 */
export type FillMode = 'html' | 'text';

/**
 * Markdown with slot markers. `{{field "id"}}` output is not run through Markdown:
 * it is inserted afterwards with `resolveSlots`, so field HTML cannot be mangled.
 */
export interface FilledBody {
  markdown: string;
  /** `slots[i]` replaces `slotMarker(i)`, already in the target format. */
  slots: string[];
}

export const slotMarker = (index: number) => `MAILSMITHSLOT${index}X`;
const SLOT_PATTERN = /MAILSMITHSLOT(\d+)X/g;

const MARKDOWN_SPECIALS = /[\\`*_{}[\]()#+\-.!|~<>]/g;

/** Backslash-escapes Markdown punctuation so user text is never parsed as Markdown. */
export function escapeMarkdown(text: string): string {
  return text.replace(MARKDOWN_SPECIALS, (char) => `\\${char}`);
}

type Escaper = (text: string) => string;

const ESCAPERS: Record<FillMode | 'subject', Escaper> = {
  // escapeHtml turns ' into &#39;, whose `#` escapeMarkdown would backslash: Markdown
  // then no longer sees an entity and shows "&#39;" literally. Keep numeric entities whole.
  html: (text) => escapeMarkdown(escapeHtml(text)).replace(/&\\#(\d+);/g, '&#$1;'),
  text: escapeMarkdown,
  subject: (text) => text,
};

function escapeValue(value: unknown, escape: Escaper): unknown {
  if (typeof value === 'string') return escape(value);
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    // Items of a repeat field.
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, escapeValue(item, escape)]),
    );
  }
  // Blank list items are ignored everywhere, so `{{#if list}}` is false for a list of blanks.
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item !== 'string' || item.trim() !== '')
      .map((item) => escapeValue(item, escape));
  }
  return value;
}

/** Isolated Handlebars environment: only the built-in block helpers and `field`. */
const hb = Handlebars.create();
hb.unregisterHelper('log');
hb.unregisterHelper('lookup');

const COMPILE_OPTIONS = {
  noEscape: true, // values are escaped up front, per mode
  strict: true, // typos such as {{clinet}} are errors, not silent blanks
  knownHelpers: { field: true },
  knownHelpersOnly: true,
} as const;

const RUNTIME_OPTIONS = {
  allowProtoPropertiesByDefault: false,
  allowProtoMethodsByDefault: false,
} as const;

function handlebarsIssue(path: string, error: unknown): FormatIssue {
  const message = error instanceof Error ? error.message : String(error);
  const parse = /^Parse error on line (\d+):/.exec(message);
  if (parse) {
    const expected = /Expecting (.+), got/.exec(message)?.[1];
    return {
      path,
      line: Number(parse[1]),
      message: `has a template syntax error${expected ? ` (expecting ${expected})` : ''}`,
    };
  }
  const runtime = /^"?(.+?)"? not defined in .* - (\d+):\d+$/.exec(message);
  if (runtime) {
    return { path, line: Number(runtime[2]), message: `uses unknown variable "${runtime[1]}"` };
  }
  return { path, message: message.split('\n')[0] ?? message };
}

function run(
  path: string,
  source: string,
  template: Template,
  values: Values,
  target: FillMode | 'subject',
  slots: string[] | undefined,
): ParseResult<string> {
  const mode: FillMode = target === 'html' ? 'html' : 'text';
  const fields = new Map(template.fields.map((field) => [field.id, field]));
  const locale = template.locale ?? DEFAULT_LOCALE;
  // `{{id}}` uses the type's display text when it has one (dates, numbers, repeat items).
  const display = (field: Field, value: unknown): unknown => {
    const fieldType = getFieldType(field.type);
    const fieldContext = { field, locale };
    if (fieldType?.format) return fieldType.format(value, fieldContext);
    if (fieldType?.contextValue) return fieldType.contextValue(value, fieldContext, display);
    return value;
  };
  const context = Object.fromEntries(
    Object.entries(values).map(([id, value]) => [
      id,
      escapeValue(fields.has(id) ? display(fields.get(id)!, value) : value, ESCAPERS[target]),
    ]),
  );
  const helpers = {
    field(id: unknown) {
      const field = typeof id === 'string' ? fields.get(id) : undefined;
      if (!field) throw new Error(`{{field}} refers to unknown field "${String(id)}"`);
      const fieldType = getFieldType(field.type);
      if (!fieldType) throw new Error(`"${field.type}" is not a known field type`);
      const value = values[field.id] ?? fieldType.defaultValue;
      const fieldContext = { field, locale };
      const output =
        mode === 'html'
          ? fieldType.toHtml(value, fieldContext)
          : fieldType.toText(value, fieldContext);
      if (!slots) return output.replace(/\s*\n\s*/g, ', ');
      slots.push(output);
      const marker = slotMarker(slots.length - 1);
      return fieldType.block ? `\n\n${marker}\n\n` : marker;
    },
  };
  try {
    const compiled = hb.compile(source, COMPILE_OPTIONS);
    return { ok: true, value: compiled(context, { ...RUNTIME_OPTIONS, helpers }) };
  } catch (error) {
    return { ok: false, issues: [handlebarsIssue(path, error)] };
  }
}

/**
 * Fills the template body with (validated) values. Returns Markdown with slot
 * markers for `{{field "id"}}`; see `resolveSlots`.
 */
export function fillBody(
  template: Template,
  values: Values,
  mode: FillMode,
): ParseResult<FilledBody> {
  const slots: string[] = [];
  const result = run('body', template.body, template, values, mode, slots);
  return result.ok ? { ok: true, value: { markdown: result.value, slots } } : result;
}

/** Fills the subject line: plain text, single line. */
export function fillSubject(template: Template, values: Values): ParseResult<string> {
  const result = run('subject', template.subject, template, values, 'subject', undefined);
  return result.ok ? { ok: true, value: result.value.replace(/\s+/g, ' ').trim() } : result;
}

/** Replaces slot markers with their content; block slots replace their whole paragraph. */
export function resolveSlots(output: string, slots: readonly string[], mode: FillMode): string {
  const slot = (index: string) => slots[Number(index)] ?? '';
  if (mode === 'html') {
    return output
      .replace(/<p>MAILSMITHSLOT(\d+)X<\/p>\n?/g, (_m, index: string) => {
        const html = slot(index);
        return html ? `${html}\n` : '';
      })
      .replace(SLOT_PATTERN, (_m, index: string) => slot(index));
  }
  return output.replace(SLOT_PATTERN, (_m, index: string) => slot(index));
}
