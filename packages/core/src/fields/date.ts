import { z } from 'zod';
import { escapeHtml } from './escape';
import type { FieldContext, FieldType } from './types';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD" as a calendar date (UTC midnight); null if it is not a real date. */
function parseIsoDate(value: string): Date | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date
    : null;
}

function formatDate(value: string, { locale }: FieldContext): string {
  const date = parseIsoDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}

/** Calendar date stored as "YYYY-MM-DD" ("" when empty), rendered as a long local date. */
export const dateField: FieldType<string> = {
  type: 'date',
  schema: z
    .string()
    .refine((value) => value === '' || parseIsoDate(value) !== null, 'must be a YYYY-MM-DD date'),
  defaultValue: '',
  isEmpty: (value) => value === '',
  block: false,
  format: formatDate,
  toHtml: (value, context) => escapeHtml(formatDate(value, context)),
  toText: formatDate,
};
