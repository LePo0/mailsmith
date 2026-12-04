import type { Field } from '../format/schemas';
import { dateField } from './date';
import { listField } from './list';
import { numberField } from './number';
import { selectField } from './select';
import { textField } from './text';
import { textareaField } from './textarea';
import type { FieldType } from './types';

/**
 * All field types, keyed by `type`. `any` is allowed here only: each entry
 * keeps its own value type, the map erases it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const fieldTypes: Readonly<Record<string, FieldType<any>>> = {
  [textField.type]: textField,
  [textareaField.type]: textareaField,
  [listField.type]: listField,
  [dateField.type]: dateField,
  [numberField.type]: numberField,
  [selectField.type]: selectField,
};

export function getFieldType(type: string): FieldType<unknown> | undefined {
  return Object.hasOwn(fieldTypes, type) ? fieldTypes[type] : undefined;
}

/** Issues for unknown field types and invalid field definitions (e.g. a select without options). */
export function checkFieldTypes(template: {
  fields: readonly Field[];
}): { path: string; message: string }[] {
  return template.fields.flatMap((field, index) => {
    const path = `fields[${index}]`;
    const fieldType = getFieldType(field.type);
    if (!fieldType) {
      return [{ path: `${path}.type`, message: `"${field.type}" is not a known field type` }];
    }
    if (field.options !== undefined && !fieldType.usesOptions) {
      return [{ path: `${path}.options`, message: `is not used by ${field.type} fields` }];
    }
    return (fieldType.checkField?.(field) ?? []).map((issue) => ({
      path: `${path}.${issue.path}`,
      message: issue.message,
    }));
  });
}

/**
 * A stored value made safe for the field: invalid or stale values (wrong type,
 * removed option) become the type's default.
 */
export function coerceValue(field: Field, raw: unknown): unknown {
  const fieldType = getFieldType(field.type);
  if (!fieldType) return raw;
  if (raw === undefined) return structuredClone(fieldType.defaultValue);
  const parsed = fieldType.schema.safeParse(raw);
  if (!parsed.success) return structuredClone(fieldType.defaultValue);
  return fieldType.normalize ? fieldType.normalize(parsed.data, field) : parsed.data;
}
