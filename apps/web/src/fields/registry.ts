import type { ComponentType } from 'react';
import { DateEditor } from './DateEditor';
import { ListEditor } from './ListEditor';
import { NumberEditor } from './NumberEditor';
import { SelectEditor } from './SelectEditor';
import { TextareaEditor } from './TextareaEditor';
import { TextEditor } from './TextEditor';
import type { FieldEditorProps } from './types';

/**
 * React editors keyed by core field type (parallel to `fieldTypes` in core).
 * `hintKey` is an optional i18n key shown under the field.
 */
export interface FieldEditor {
  // `any` only in the registry map: each editor keeps its own value type.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<FieldEditorProps<any>>;
  hintKey?: 'compose.listHint';
}

export const fieldEditors: Readonly<Record<string, FieldEditor>> = {
  text: { component: TextEditor },
  textarea: { component: TextareaEditor },
  list: { component: ListEditor, hintKey: 'compose.listHint' },
  date: { component: DateEditor },
  number: { component: NumberEditor },
  select: { component: SelectEditor },
};

export function getFieldEditor(type: string): FieldEditor | undefined {
  return Object.hasOwn(fieldEditors, type) ? fieldEditors[type] : undefined;
}
