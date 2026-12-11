import type { MailsmithDb } from './database';

const THEME_KEY = 'selectedThemeId';
const BRAND_KEY = 'selectedBrandId';
const WIDTH_KEY = 'emailWidth';

/** Small UI preferences kept in the `meta` table (not included in backups). */
export function preferencesRepo(db: MailsmithDb) {
  return {
    async getThemeId(): Promise<string | undefined> {
      const value = (await db.meta.get(THEME_KEY))?.value;
      return typeof value === 'string' ? value : undefined;
    },
    setThemeId: (id: string) => db.meta.put({ key: THEME_KEY, value: id }),
    async getBrandId(): Promise<string | undefined> {
      const value = (await db.meta.get(BRAND_KEY))?.value;
      return typeof value === 'string' ? value : undefined;
    },
    setBrandId: (id: string) => db.meta.put({ key: BRAND_KEY, value: id }),
    /** Max width of copied emails in px; `undefined` = full width. */
    async getEmailWidth(): Promise<number | undefined> {
      const value = (await db.meta.get(WIDTH_KEY))?.value;
      return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
    },
    setEmailWidth: (width: number | undefined) =>
      width === undefined
        ? db.meta.delete(WIDTH_KEY)
        : db.meta.put({ key: WIDTH_KEY, value: width }),
  };
}
