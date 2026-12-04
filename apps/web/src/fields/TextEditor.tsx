import { Input } from '@/components/ui/input';
import type { FieldEditorProps } from './types';

export function TextEditor({
  inputId,
  value,
  onChange,
  required,
  invalid,
  describedBy,
}: FieldEditorProps<string>) {
  return (
    <Input
      id={inputId}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      autoComplete="off"
    />
  );
}
