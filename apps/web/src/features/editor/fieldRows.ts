import type { Field, Template, Values } from '@mailsmith/core';

/** A field with a stable React key, so rows keep focus while ids are edited. */
export interface FieldRow {
  key: string;
  field: Field;
}

let counter = 0;
const nextKey = () => `row-${++counter}`;

export function toRows(fields: readonly Field[]): FieldRow[] {
  return fields.map((field) => ({ key: nextKey(), field }));
}

export function newField(rows: readonly FieldRow[]): FieldRow {
  const ids = new Set(rows.map((row) => row.field.id));
  let n = rows.length + 1;
  while (ids.has(`field${n}`)) n++;
  return { key: nextKey(), field: { id: `field${n}`, type: 'text' } };
}

export function moveRow(rows: readonly FieldRow[], index: number, delta: -1 | 1): FieldRow[] {
  const target = index + delta;
  if (target < 0 || target >= rows.length) return [...rows];
  const next = [...rows];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

/** Drops empty optional properties so the saved/exported file stays minimal. */
export function cleanField(field: Field): Field {
  const clean: Field = { id: field.id, type: field.type };
  if (field.label?.trim()) clean.label = field.label;
  if (field.optional) clean.optional = true;
  return clean;
}

/** Placeholder values for the editor preview. */
export function sampleValues(template: Pick<Template, 'fields'>): Values {
  const values: Values = {};
  for (const field of template.fields) {
    const label = field.label ?? field.id;
    values[field.id] = field.type === 'list' ? ['Item 1', 'Item 2'] : `[${label}]`;
  }
  return values;
}
