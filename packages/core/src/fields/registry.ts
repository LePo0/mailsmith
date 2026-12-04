import { listField } from './list';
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
};

export function getFieldType(type: string): FieldType<unknown> | undefined {
  return Object.hasOwn(fieldTypes, type) ? fieldTypes[type] : undefined;
}

/** Issues for fields whose type has no registered implementation (e.g. from a newer app). */
export function checkFieldTypes(template: {
  fields: readonly { type: string }[];
}): { path: string; message: string }[] {
  return template.fields.flatMap((field, index) =>
    getFieldType(field.type)
      ? []
      : [{ path: `fields[${index}].type`, message: `"${field.type}" is not a known field type` }],
  );
}
