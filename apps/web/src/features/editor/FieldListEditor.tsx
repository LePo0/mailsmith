import { fieldTypes, type Field } from '@mailsmith/core';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import { useState } from 'react';
import { moveRow, newField, toRows, type FieldRow } from './fieldRows';

const TYPE_KEYS = {
  text: 'editor.types.text',
  textarea: 'editor.types.textarea',
  list: 'editor.types.list',
  date: 'editor.types.date',
  number: 'editor.types.number',
  select: 'editor.types.select',
  repeat: 'editor.types.repeat',
} as const;

export function FieldListEditor({
  rows,
  onChange,
  nested = false,
}: {
  rows: FieldRow[];
  onChange(rows: FieldRow[]): void;
  /** Sub-fields of a repeat field: repeat fields cannot be nested. */
  nested?: boolean;
}) {
  const { t } = useTranslation();
  const update = (index: number, patch: Partial<Field>) =>
    onChange(
      rows.map((row, i) => (i === index ? { ...row, field: { ...row.field, ...patch } } : row)),
    );

  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t('editor.noFields')}</p>}
      <ol className="flex flex-col gap-3">
        {rows.map(({ key, field }, index) => {
          const name = field.label || field.id || String(index + 1);
          return (
            <li key={key} className="rounded-md border p-3">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">{t('editor.fieldLegend', { name })}</legend>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${key}-id`}>{t('editor.fieldId')}</Label>
                  <Input
                    id={`${key}-id`}
                    value={field.id}
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(event) => update(index, { id: event.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${key}-type`}>{t('editor.fieldType')}</Label>
                  <NativeSelect
                    id={`${key}-type`}
                    value={field.type}
                    onChange={(event) => update(index, { type: event.target.value })}
                  >
                    {Object.keys(fieldTypes)
                      .filter((type) => !(nested && fieldTypes[type]?.usesFields))
                      .map((type) => {
                        const key = TYPE_KEYS[type as keyof typeof TYPE_KEYS];
                        return (
                          <option key={type} value={type}>
                            {key ? t(key) : type}
                          </option>
                        );
                      })}
                    {!(field.type in fieldTypes) && (
                      <option value={field.type}>{field.type}</option>
                    )}
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${key}-label`}>{t('editor.fieldLabel')}</Label>
                  <Input
                    id={`${key}-label`}
                    value={field.label ?? ''}
                    placeholder={field.id}
                    onChange={(event) => update(index, { label: event.target.value })}
                  />
                </div>
                <label className="flex min-h-11 items-center gap-2 self-end text-sm md:min-h-9">
                  <input
                    type="checkbox"
                    className="size-5 accent-primary"
                    checked={field.optional ?? false}
                    onChange={(event) => update(index, { optional: event.target.checked })}
                  />
                  {t('editor.fieldOptional')}
                </label>
                {fieldTypes[field.type]?.usesOptions && (
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor={`${key}-options`}>{t('editor.fieldOptions')}</Label>
                    <Textarea
                      id={`${key}-options`}
                      rows={3}
                      value={(field.options ?? []).join('\n')}
                      onChange={(event) =>
                        update(index, { options: event.target.value.split('\n') })
                      }
                    />
                  </div>
                )}
                {fieldTypes[field.type]?.usesFields && (
                  <SubFields
                    name={name}
                    fields={field.fields ?? []}
                    onChange={(fields) => update(index, { fields })}
                  />
                )}
              </fieldset>
              <div className="mt-2 flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('editor.moveUp', { name })}
                  disabled={index === 0}
                  onClick={() => onChange(moveRow(rows, index, -1))}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('editor.moveDown', { name })}
                  disabled={index === rows.length - 1}
                  onClick={() => onChange(moveRow(rows, index, 1))}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('editor.removeField', { name })}
                  onClick={() => onChange(rows.filter((_, i) => i !== index))}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      <Button
        variant="outline"
        className="self-start"
        onClick={() => onChange([...rows, newField(rows)])}
      >
        <Plus aria-hidden />
        {t('editor.addField')}
      </Button>
    </div>
  );
}

/** Sub-fields of a repeat field, edited with the same list editor. */
function SubFields({
  name,
  fields,
  onChange,
}: {
  name: string;
  fields: Field[];
  onChange(fields: Field[]): void;
}) {
  const { t } = useTranslation();
  // Rows keep stable keys while sub-field ids are edited; this editor is the only writer.
  const [rows, setRows] = useState(() => toRows(fields));
  return (
    <div
      role="group"
      aria-label={t('editor.subFieldsOf', { name })}
      className="flex flex-col gap-2 border-l-2 pl-3 sm:col-span-2"
    >
      <p className="text-sm font-medium">{t('editor.subFields')}</p>
      <FieldListEditor
        nested
        rows={rows}
        onChange={(next) => {
          setRows(next);
          onChange(next.map((row) => row.field));
        }}
      />
    </div>
  );
}
