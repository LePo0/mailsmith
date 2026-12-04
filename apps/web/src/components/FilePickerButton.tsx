import { useRef, type ComponentProps } from 'react';
import { Button } from '@/components/ui/button';

/**
 * A button that opens the native file picker (on phones: Files, Drive, iCloud…).
 * The input is visually hidden but kept in the DOM so tests can upload to it by label.
 */
export function FilePickerButton({
  accept,
  multiple = false,
  label,
  onFiles,
  children,
  ...buttonProps
}: Omit<ComponentProps<typeof Button>, 'onClick' | 'asChild'> & {
  accept: string;
  multiple?: boolean;
  /** Accessible name of the hidden input. */
  label: string;
  onFiles(files: File[]): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button type="button" onClick={() => input.current?.click()} {...buttonProps}>
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Reset so picking the same file again still fires `change`.
          event.target.value = '';
          if (files.length > 0) onFiles(files);
        }}
      />
    </>
  );
}
