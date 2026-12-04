import { Textarea } from '@/components/ui/textarea';
import type { FieldEditorProps } from './types';

/**
 * One item per line: the fastest way to type a list, on desktop and mobile.
 * Lines are kept as typed (blank items are ignored when rendering).
 */
export function ListEditor({
  inputId,
  value,
  onChange,
  required,
  invalid,
  describedBy,
}: FieldEditorProps<string[]>) {
  return (
    <Textarea
      id={inputId}
      value={value.join('\n')}
      onChange={(event) => onChange(event.target.value.split('\n'))}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
  );
}
