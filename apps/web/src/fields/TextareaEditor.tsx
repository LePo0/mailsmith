import { Textarea } from '@/components/ui/textarea';
import type { FieldEditorProps } from './types';

export function TextareaEditor({
  inputId,
  value,
  onChange,
  required,
  invalid,
  describedBy,
}: FieldEditorProps<string>) {
  return (
    <Textarea
      id={inputId}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
  );
}
