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
