import { z } from 'zod';
import type { FieldContext, FieldType } from './types';

function formatNumber(value: number | null, { locale }: FieldContext): string {
  return value === null
    ? ''
    : new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(value);
}

/** A number (null when empty), rendered with the locale's separators: 1,234.5 or 1 234,5. */
export const numberField: FieldType<number | null> = {
  type: 'number',
  schema: z.number().finite().nullable(),
  defaultValue: null,
  isEmpty: (value) => value === null,
  block: false,
  format: formatNumber,
  // Intl output contains no HTML special characters.
  toHtml: formatNumber,
  toText: formatNumber,
};
