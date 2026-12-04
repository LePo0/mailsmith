import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shadcn/ui Label (plain <label>, no Radix dependency).
export function Label({ className, ...props }: ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn(
        'flex items-center gap-2 text-sm font-medium leading-none select-none',
        className,
      )}
      {...props}
    />
  );
}
