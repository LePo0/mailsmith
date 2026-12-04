import type { Field, Values } from '@mailsmith/core';
import { coerceValue, fieldTypes } from '@mailsmith/core';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { getFieldEditor } from '@/fields/registry';
import { fieldInputId, fieldLabel } from './fields';

export function ComposeForm({
  fields,
  values,
  errors,
  onChange,
}: {
  fields: Field[];
  values: Values;
  /** Error message per field id (only shown after a failed copy). */
  errors: Record<string, string>;
  onChange(id: string, value: unknown): void;
}) {
  const { t } = useTranslation();
  return (
    <form noValidate onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-5">
      {fields.map((field) => {
        const editor = getFieldEditor(field.type);
        const fieldType = fieldTypes[field.type];
        const inputId = fieldInputId(field);
        const error = errors[field.id];
        const hint = editor?.hintKey ? t(editor.hintKey) : undefined;
        const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
        if (!editor || !fieldType) {
          return (
            <p key={field.id} className="text-sm text-destructive">
              {t('compose.unknownFieldType', { type: field.type, field: fieldLabel(field) })}
            </p>
          );
        }
        const Editor = editor.component;
        const title = (
          <>
            {fieldLabel(field)}
            {field.optional && (
              <span className="font-normal text-muted-foreground">{t('compose.optional')}</span>
            )}
          </>
        );
        const control = (
          <Editor
            inputId={inputId}
            field={field}
            // Stale draft values (e.g. after a type change) show as empty.
            value={coerceValue(field, values[field.id])}
            onChange={(value: unknown) => onChange(field.id, value)}
            required={!field.optional}
            invalid={Boolean(error)}
            describedBy={describedBy}
          />
        );
        const message = error ? (
          <p id={`${inputId}-error`} className="text-sm text-destructive">
            {error}
          </p>
        ) : (
          hint && (
            <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
              {hint}
            </p>
          )
        );
        // Editors with several inputs (repeat) get a fieldset; the others a label.
        return editor.group ? (
          <fieldset
            key={field.id}
            id={inputId}
            aria-describedby={describedBy}
            className="flex flex-col gap-2"
          >
            <legend className="mb-2 flex items-center gap-1.5 text-sm leading-none font-medium">
              {title}
            </legend>
            {control}
            {message}
          </fieldset>
        ) : (
          <div key={field.id} className="flex flex-col gap-2">
            <Label htmlFor={inputId}>{title}</Label>
            {control}
            {message}
          </div>
        );
      })}
    </form>
  );
}
