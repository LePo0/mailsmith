import type { Field } from '@mailsmith/core';

/** Props shared by every field editor (one React editor per core field type). */
export interface FieldEditorProps<V> {
  /** DOM id for the control; the form renders the `<label htmlFor>`. */
  inputId: string;
  /** The field definition (e.g. the options of a select). */
  field: Field;
  value: V;
  onChange(value: V): void;
  required: boolean;
  invalid: boolean;
  /** id of the element describing the field (hint / error), for aria-describedby. */
  describedBy?: string;
}
