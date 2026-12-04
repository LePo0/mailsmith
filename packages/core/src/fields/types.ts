import type { z } from 'zod';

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
  isEmpty(value: V): boolean;
  /** Block types (e.g. lists) are rendered as their own paragraph by `{{field "id"}}`. */
  block: boolean;
  /** HTML used by the `{{field "id"}}` helper. Must escape user text. */
  toHtml(value: V): string;
  /** Plain-text version used by the `{{field "id"}}` helper. */
  toText(value: V): string;
}
