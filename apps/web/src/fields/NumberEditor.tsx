import { useState } from 'react';
import { Input } from '@/components/ui/input';
import type { FieldEditorProps } from './types';

function parse(text: string): number | null {
  if (text.trim() === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

/**
 * Numeric input (decimal keyboard on phones). The typed text is kept while it
 * matches the value, so "1." or "1.50" are not rewritten mid-typing.
 */
export function NumberEditor({
  inputId,
  value,
  onChange,
  required,
  invalid,
  describedBy,
}: FieldEditorProps<number | null>) {
  const [text, setText] = useState(() => (value === null ? '' : String(value)));
  const shown = parse(text) === value ? text : value === null ? '' : String(value);
  return (
    <Input
      id={inputId}
      type="number"
      inputMode="decimal"
      step="any"
      value={shown}
      onChange={(event) => {
        setText(event.target.value);
        onChange(parse(event.target.value));
      }}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="w-auto min-w-44"
    />
  );
}
