import { z } from 'zod';
import type { Field } from '../format/schemas';
import { escapeHtml } from './escape';
import { coerceValue, getFieldType } from './registry';
import type { FieldContext, FieldDefinitionIssue, FieldType } from './types';

/** One item of a repeat field: a value per sub-field id. */
export type RepeatItem = Record<string, unknown>;

const subFields = (field: Field): Field[] => field.fields ?? [];

/** An item whose sub-fields are all empty is ignored (e.g. one added by mistake). */
export function isBlankItem(field: Field, item: RepeatItem): boolean {
  return subFields(field).every((sub) => {
    const type = getFieldType(sub.type);
    return !type || type.isEmpty(item[sub.id] as never, sub);
  });
}

const filledItems = (value: readonly RepeatItem[], field: Field) =>
  value.filter((item) => !isBlankItem(field, item));

/** Sub-field values of one item, rendered and joined: "Website – On track". */
function itemLine(item: RepeatItem, context: FieldContext, mode: 'html' | 'text'): string {
  return subFields(context.field)
    .map((sub) => {
      const type = getFieldType(sub.type);
      if (!type || type.isEmpty(item[sub.id] as never, sub)) return '';
      const subContext = { field: sub, locale: context.locale };
      const value = item[sub.id] as never;
      if (type.block) {
        // Lists inline: "Design, Build".
        const text = type
          .toText(value, subContext)
          .split('\n')
          .map((line) => line.replace(/^- /, '').trim())
          .filter(Boolean)
          .join(', ');
        return mode === 'html' ? escapeHtml(text) : text;
      }
      const output =
        mode === 'html' ? type.toHtml(value, subContext) : type.toText(value, subContext);
      return output.replace(/\s*\n\s*/g, ', ');
    })
    .filter(Boolean)
    .join(' – ');
}

/**
 * Repeatable section: a list of items, each with the same sub-fields
 * (e.g. one item per project with a name, a status and notes).
 */
export const repeatField: FieldType<RepeatItem[]> = {
  type: 'repeat',
  schema: z.array(z.record(z.string(), z.unknown())),
  defaultValue: [],
  isEmpty: (value, field) => filledItems(value, field).length === 0,
  block: true,
  usesFields: true,
  checkField(field: Field): FieldDefinitionIssue[] {
    if (!field.fields) return [{ path: 'fields', message: 'is required for a repeat field' }];
    return field.fields.flatMap((sub, index) =>
      sub.fields !== undefined || sub.type === 'repeat'
        ? [{ path: `fields[${index}].type`, message: 'repeat fields cannot be nested' }]
        : [],
    );
  },
  // Every item gets a valid value for each sub-field (stale ones become defaults).
  normalize: (value, field) =>
    value.map((item) =>
      Object.fromEntries(subFields(field).map((sub) => [sub.id, coerceValue(sub, item[sub.id])])),
    ),
  checkValue(value, field) {
    return value.flatMap((item, index) =>
      isBlankItem(field, item)
        ? []
        : subFields(field).flatMap((sub) => {
            const type = getFieldType(sub.type);
            return !sub.optional && type?.isEmpty(item[sub.id] as never, sub)
              ? [{ path: `[${index}].${sub.id}`, message: 'is required' }]
              : [];
          }),
    );
  },
  contextValue: (value, { field }, display) =>
    filledItems(value, field).map((item) =>
      Object.fromEntries(subFields(field).map((sub) => [sub.id, display(sub, item[sub.id])])),
    ),
  toHtml(value, context) {
    const items = filledItems(value, context.field);
    if (items.length === 0) return '';
    const lines = items.map((item) => `<li>${itemLine(item, context, 'html')}</li>`);
    return `<ul>\n${lines.join('\n')}\n</ul>`;
  },
  toText: (value, context) =>
    filledItems(value, context.field)
      .map((item) => `- ${itemLine(item, context, 'text')}`)
      .join('\n'),
};
