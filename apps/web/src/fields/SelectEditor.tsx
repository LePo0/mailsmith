import { useTranslation } from 'react-i18next';
import { NativeSelect } from '@/components/ui/native-select';
import type { FieldEditorProps } from './types';

/** Native select with the field's options; "" means nothing chosen yet. */
export function SelectEditor({
  inputId,
  field,
  value,
  onChange,
  required,
  invalid,
  describedBy,
}: FieldEditorProps<string>) {
  const { t } = useTranslation();
  return (
    <NativeSelect
      id={inputId}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    >
      <option value="">{t('compose.selectPlaceholder')}</option>
      {(field.options ?? []).map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </NativeSelect>
  );
}
