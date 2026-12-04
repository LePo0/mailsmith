import { useEffect } from 'react';
import { cn } from '@/lib/utils';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

/**
 * Short status message. Mobile: above the action bar and bottom nav.
 * Desktop: bottom right. Announced to screen readers via role="status".
 */
export function Toast({ message, onDone }: { message: ToastMessage | null; onDone(): void }) {
  useEffect(() => {
    if (!message) return;
    const handle = setTimeout(onDone, 3500);
    return () => clearTimeout(handle);
  }, [message, onDone]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center md:inset-x-auto md:right-6 md:bottom-6"
    >
      {message && (
        <p
          key={message.id}
          className={cn(
            'rounded-md px-4 py-2 text-sm shadow-lg',
            message.tone === 'success'
              ? 'bg-primary text-primary-foreground'
              : 'bg-destructive text-white',
          )}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
