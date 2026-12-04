import type { ReactNode } from 'react';
import { DbContext } from './context';
import type { MailsmithDb } from './database';

export function DbProvider({ db, children }: { db: MailsmithDb; children: ReactNode }) {
  return <DbContext value={db}>{children}</DbContext>;
}
