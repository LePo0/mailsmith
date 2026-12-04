import { createContext, useContext } from 'react';
import type { MailsmithDb } from './database';

export const DbContext = createContext<MailsmithDb | null>(null);

/** The app database. Tests provide a fresh one through `DbProvider`. */
export function useDb(): MailsmithDb {
  const db = useContext(DbContext);
  if (!db) throw new Error('useDb() must be used inside <DbProvider>');
  return db;
}
