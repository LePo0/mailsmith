import type { z } from 'zod';
import type { Field } from '../format/schemas';

/** What a field type needs to know about the field and the email when rendering. */
export interface FieldContext {
  field: Field;
  /** BCP 47 language tag used to format dates and numbers. */
  locale: string;
}

/** A problem with a field definition, `path` relative to the field (e.g. "options"). */
export interface FieldDefinitionIssue {
  path: string;
  message: string;
}

/**
 * Behavior of one field type. Plain data + pure functions, no classes.
 * `apps/web` keeps a parallel registry of React editors keyed by `type`.
 */
export interface FieldType<V> {
  type: string;
  /** Validates a value of this type. */
  schema: z.ZodType<V>;
  defaultValue: V;
  /** Whether a value counts as "not filled in" for required fields. */
  isEmpty(value: V, field: Field): boolean;
  /** Block types (e.g. lists) are rendered as their own paragraph by `{{field "id"}}`. */
  block: boolean;
  /** Whether the field definition uses `options` (required then). */
  usesOptions?: boolean;
  /** Whether the field definition has sub-`fields` (repeat), required then. */
  usesFields?: boolean;
  /** Extra checks of the field definition, beyond the shared schema. */
  checkField?(field: Field): FieldDefinitionIssue[];
  /** Fixes a schema-valid value that no longer fits the field (e.g. a removed option). */
  normalize?(value: V, field: Field): V;
  /**
   * Text used for `{{id}}` in the body and subject. Without it, the raw value is used
   * (strings, and arrays for `{{#each}}`).
   */
  format?(value: V, context: FieldContext): string;
  /**
   * Value given to Handlebars for `{{id}}` / `{{#each id}}` when it is not a string
   * (repeat items). `display` gives the display value of a sub-field.
   */
  contextValue?(
    value: V,
    context: FieldContext,
    display: (field: Field, value: unknown) => unknown,
  ): unknown;
  /** Problems with a value beyond "required", e.g. a required sub-field left empty. */
  checkValue?(value: V, field: Field): FieldDefinitionIssue[];
  /** HTML used by the `{{field "id"}}` helper. Must escape user text. */
  toHtml(value: V, context: FieldContext): string;
  /** Plain-text version used by the `{{field "id"}}` helper. */
  toText(value: V, context: FieldContext): string;
}
