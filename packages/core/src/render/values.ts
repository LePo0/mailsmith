import { getFieldType } from '../fields';
import type { FormatIssue, ParseResult } from '../format/issues';
import type { Template } from '../format/schemas';

/** Values entered by the user, keyed by field id. */
export type Values = Record<string, unknown>;

export interface ValidateOptions {
  /**
   * When true, missing or empty required fields are not reported (live preview
   * while the user is still typing). Type errors are always reported.
   */
  partial?: boolean;
}

/**
 * Checks values against the template's fields and returns a complete set:
 * every field present, missing values replaced by the type's default.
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
    if (raw === undefined) {
      result[field.id] = structuredClone(fieldType.defaultValue);
    } else {
      const parsed = fieldType.schema.safeParse(raw);
      if (!parsed.success) {
        issues.push({ path: field.id, message: `has an invalid value for a ${field.type} field` });
        return;
      }
      result[field.id] = parsed.data;
    }
    if (!options.partial && !field.optional && fieldType.isEmpty(result[field.id])) {
      issues.push({ path: field.id, message: 'is required' });
    }
  });

  return issues.length > 0 ? { ok: false, issues } : { ok: true, value: result };
}
