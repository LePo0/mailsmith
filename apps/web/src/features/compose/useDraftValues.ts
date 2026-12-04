import type { Values } from '@mailsmith/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { draftsRepo, type MailsmithDb } from '@/db';

export const AUTOSAVE_DELAY_MS = 400;

interface State {
  templateId: string;
  values: Values;
  /** True once the user changed something since loading. */
  dirty: boolean;
}

/**
 * Values for a template, loaded from its draft and autosaved (debounced)
 * as the user types. `values` is undefined while the draft loads.
 */
export function useDraftValues(db: MailsmithDb, templateId: string) {
  const [state, setState] = useState<State>();
  const pending = useRef<{ templateId: string; values: Values } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void draftsRepo(db)
      .get(templateId)
      .then((values) => {
        if (!cancelled) setState({ templateId, values: values ?? {}, dirty: false });
      });
    return () => {
      cancelled = true;
    };
  }, [db, templateId]);

  // Debounced autosave.
  useEffect(() => {
    if (!state?.dirty) return;
    pending.current = { templateId: state.templateId, values: state.values };
    const handle = setTimeout(() => {
      pending.current = null;
      void draftsRepo(db).save(state.templateId, state.values);
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(handle);
  }, [db, state]);

  // Flush a pending save when leaving the page.
  useEffect(
    () => () => {
      const last = pending.current;
      if (last) void draftsRepo(db).save(last.templateId, last.values);
    },
    [db],
  );

  const setValue = useCallback(
    (id: string, value: unknown) =>
      setState((prev) =>
        prev ? { ...prev, values: { ...prev.values, [id]: value }, dirty: true } : prev,
      ),
    [],
  );

  const reset = useCallback(async () => {
    pending.current = null;
    setState((prev) => (prev ? { ...prev, values: {}, dirty: false } : prev));
    await draftsRepo(db).remove(templateId);
  }, [db, templateId]);

  const values = state?.templateId === templateId ? state.values : undefined;
  return { values, setValue, reset };
}
