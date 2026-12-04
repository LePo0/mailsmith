import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Native `<select>` styled like Input: the platform picker is the best one on phones. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        'h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 md:h-9 md:text-sm',
        className,
      )}
      {...props}
    />
  );
}
