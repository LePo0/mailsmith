import { z } from 'zod';
import { escapeHtml } from './escape';
import type { FieldType } from './types';

/** Multi-line text; line breaks are kept. */
export const textareaField: FieldType<string> = {
  type: 'textarea',
  schema: z.string(),
  defaultValue: '',
  isEmpty: (value) => value.trim() === '',
  block: false,
  toHtml: (value) => escapeHtml(value.trim()).replace(/\n/g, '<br>\n'),
  toText: (value) => value.trim(),
};
