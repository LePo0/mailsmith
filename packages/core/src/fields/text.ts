import { z } from 'zod';
import { escapeHtml } from './escape';
import type { FieldType } from './types';

/** Single-line text. */
export const textField: FieldType<string> = {
  type: 'text',
  schema: z.string(),
  defaultValue: '',
  isEmpty: (value) => value.trim() === '',
  block: false,
  toHtml: (value) => escapeHtml(value),
  toText: (value) => value,
};
