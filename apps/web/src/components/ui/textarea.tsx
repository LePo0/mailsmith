import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Textarea. 16px text on mobile so iOS Safari does not zoom on focus.
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'field-sizing-content min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 disabled:opacity-50 md:text-sm',
        className,
      )}
      {...props}
    />
  );
}
