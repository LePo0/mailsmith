import { useLiveQuery } from 'dexie-react-hooks';
import type { MailsmithDb } from './database';
import { preferencesRepo } from './preferences';

export interface EmailWidthSelection {
  /** `undefined` while loading; `{ width: undefined }` = full width. */
  value: { width: number | undefined } | undefined;
  setWidth(width: number | undefined): Promise<unknown>;
}

/** The saved max width of copied emails (Compose). */
export function useEmailWidth(db: MailsmithDb): EmailWidthSelection {
  const value = useLiveQuery(
    async () => ({ width: await preferencesRepo(db).getEmailWidth() }),
    [db],
  );
  return { value, setWidth: (width) => preferencesRepo(db).setEmailWidth(width) };
}
