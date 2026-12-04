import { z } from 'zod';
import type { Field } from '../format/schemas';
import { escapeHtml } from './escape';
import type { FieldDefinitionIssue, FieldType } from './types';

/** One choice among the field's `options` ("" when nothing is chosen). */
export const selectField: FieldType<string> = {
  type: 'select',
  schema: z.string(),
  defaultValue: '',
  isEmpty: (value) => value === '',
  block: false,
  usesOptions: true,
  checkField(field: Field): FieldDefinitionIssue[] {
    if (!field.options) return [{ path: 'options', message: 'is required for a select field' }];
    const seen = new Set<string>();
    return field.options.flatMap((option, index) => {
      if (seen.has(option)) {
        return [{ path: `options[${index}]`, message: `"${option}" is listed twice` }];
      }
      seen.add(option);
      return [];
    });
  },
  // A choice removed from the template since the draft was saved is dropped.
  normalize: (value, field) => (field.options?.includes(value) ? value : ''),
  toHtml: (value) => escapeHtml(value),
  toText: (value) => value,
};
