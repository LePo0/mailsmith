import type { MailsmithDb } from './database';

const THEME_KEY = 'selectedThemeId';

/** Small UI preferences kept in the `meta` table (not included in backups). */
export function preferencesRepo(db: MailsmithDb) {
  return {
    async getThemeId(): Promise<string | undefined> {
      const value = (await db.meta.get(THEME_KEY))?.value;
      return typeof value === 'string' ? value : undefined;
    },
    setThemeId: (id: string) => db.meta.put({ key: THEME_KEY, value: id }),
  };
}
