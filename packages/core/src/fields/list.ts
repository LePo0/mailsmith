import { z } from 'zod';
import { escapeHtml } from './escape';
import type { FieldType } from './types';

const items = (value: readonly string[]) =>
  value.map((item) => item.trim()).filter((item) => item !== '');

/** Bullet list of short text items; blank items are ignored. */
export const listField: FieldType<string[]> = {
  type: 'list',
  schema: z.array(z.string()),
  defaultValue: [],
  isEmpty: (value) => items(value).length === 0,
  block: true,
  toHtml: (value) => {
    const list = items(value);
    if (list.length === 0) return '';
    return `<ul>\n${list.map((item) => `<li>${escapeHtml(item)}</li>`).join('\n')}\n</ul>`;
  },
  toText: (value) =>
    items(value)
      .map((item) => `- ${item}`)
      .join('\n'),
};
