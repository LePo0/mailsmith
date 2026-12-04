import { coerceValue, getFieldType } from '../fields';
import type { FormatIssue, ParseResult } from '../format/issues';
import type { Template } from '../format/schemas';

/** Values entered by the user, keyed by field id. */
export type Values = Record<string, unknown>;

export interface ValidateOptions {
  /**
   * When true, missing or empty required fields are not reported (live preview
   * while the user is still typing).
   */
  partial?: boolean;
}

/**
 * Checks values against the template's fields and returns a complete set:
 * every field present; missing, invalid or stale values (e.g. a draft saved
 * before a field changed type) replaced by the type's default.
 * Unknown keys in `values` are dropped.
 */
export function validateValues(
  template: Template,
  values: Values,
  options: ValidateOptions = {},
): ParseResult<Values> {
  const issues: FormatIssue[] = [];
  const result: Values = {};

  template.fields.forEach((field, index) => {
    const fieldType = getFieldType(field.type);
    if (!fieldType) {
      issues.push({
        path: `fields[${index}].type`,
        message: `"${field.type}" is not a known field type`,
      });
      return;
    }
    const raw = Object.hasOwn(values, field.id) ? values[field.id] : undefined;
    result[field.id] = coerceValue(field, raw);
    if (options.partial) return;
    const value = result[field.id];
    if (!field.optional && fieldType.isEmpty(value, field)) {
      issues.push({ path: field.id, message: 'is required' });
    }
    // e.g. a required sub-field left empty in an item of a repeat field.
    for (const issue of fieldType.checkValue?.(value, field) ?? []) {
      issues.push({ path: `${field.id}${issue.path}`, message: issue.message });
    }
  });

  return issues.length > 0 ? { ok: false, issues } : { ok: true, value: result };
}
