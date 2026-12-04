import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Input. 16px text on mobile so iOS Safari does not zoom on focus.
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 disabled:opacity-50 md:h-9 md:text-sm',
        className,
      )}
      {...props}
    />
  );
}
