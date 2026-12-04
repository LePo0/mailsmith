import type { Field } from '@mailsmith/core';

/** "project_name" / "projectName" → "Project name" when a field has no label. */
export function fieldLabel(field: Field): string {
  if (field.label) return field.label;
  const words = field.id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const fieldInputId = (field: Field) => `field-${field.id}`;
