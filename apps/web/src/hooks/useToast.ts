import { useCallback, useState } from 'react';
import type { ToastMessage } from '@/components/Toast';

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const clear = useCallback(() => setToast(null), []);
  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') =>
      setToast({ id: Date.now(), text, tone }),
    [],
  );
  return { toast, notify, clear };
}
