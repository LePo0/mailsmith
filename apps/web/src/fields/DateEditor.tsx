import { Input } from '@/components/ui/input';
import type { FieldEditorProps } from './types';

/** Native date picker; the value is "YYYY-MM-DD" (or "" when empty). */
export function DateEditor({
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
      type="date"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="w-auto min-w-44"
    />
  );
}
