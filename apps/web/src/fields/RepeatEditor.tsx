import {
  coerceValue,
  getFieldType,
  isBlankItem,
  type Field,
  type RepeatItem,
} from '@mailsmith/core';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getFieldEditor } from './registry';
import type { FieldEditorProps } from './types';

const emptyItem = (field: Field): RepeatItem =>
  Object.fromEntries((field.fields ?? []).map((sub) => [sub.id, coerceValue(sub, undefined)]));

const subLabel = (sub: Field) => sub.label ?? sub.id;

/**
 * Repeatable section: one card per item, each with the sub-fields' editors.
 * An empty section shows one blank item to fill in (blank items are ignored when rendering).
 */
export function RepeatEditor({
  inputId,
  field,
  value,
  onChange,
  invalid,
}: FieldEditorProps<RepeatItem[]>) {
  const { t } = useTranslation();
  const subFields = field.fields ?? [];
  const items = value.length > 0 ? value : [emptyItem(field)];
  const label = field.label ?? field.id;

  const setItem = (index: number, item: RepeatItem) =>
    onChange(items.map((current, i) => (i === index ? item : current)));
  const move = (index: number, delta: -1 | 1) => {
    const next = [...items];
    [next[index], next[index + delta]] = [next[index + delta]!, next[index]!];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-3">
        {items.map((item, index) => {
          const name = t('compose.itemName', { label, n: index + 1 });
          const blank = isBlankItem(field, item);
          return (
            <li key={index} className="rounded-md border p-3">
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1 text-sm font-medium text-muted-foreground">{name}</legend>
                {subFields.map((sub) => {
                  const editor = getFieldEditor(sub.type);
                  const type = getFieldType(sub.type);
                  if (!editor || !type) return null;
                  const Editor = editor.component;
                  const id = `${inputId}-${index}-${sub.id}`;
                  const missing =
                    invalid && !blank && !sub.optional && type.isEmpty(item[sub.id] as never, sub);
                  return (
                    <div key={sub.id} className="flex flex-col gap-1.5">
                      <Label htmlFor={id}>
                        {subLabel(sub)}
                        {sub.optional && (
                          <span className="font-normal text-muted-foreground">
                            {t('compose.optional')}
                          </span>
                        )}
                      </Label>
                      <Editor
                        inputId={id}
                        field={sub}
                        value={coerceValue(sub, item[sub.id])}
                        onChange={(subValue: unknown) =>
                          setItem(index, { ...item, [sub.id]: subValue })
                        }
                        required={!sub.optional}
                        invalid={missing}
                      />
                    </div>
                  );
                })}
              </fieldset>
              <div className="mt-2 flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('editor.moveUp', { name })}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('editor.moveDown', { name })}
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('compose.removeItem', { name })}
                  disabled={value.length === 0}
                  onClick={() => onChange(items.filter((_, i) => i !== index))}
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
        onClick={() => onChange([...items, emptyItem(field)])}
      >
        <Plus aria-hidden />
        {t('compose.addItem', { label })}
      </Button>
    </div>
  );
}
