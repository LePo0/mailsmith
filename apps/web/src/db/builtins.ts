import type { MailsmithDb } from './database';

/**
 * Bump to add new built-ins, or update unedited ones, for existing users
 * (see `since` / `updated` in `seed.ts`).
 */
export const SEED_VERSION = 6;
export const SEED_KEY = 'seedVersion';

export const BUILT_IN_TEMPLATE_IDS = {
  weeklyReport: 'builtin:weekly-report',
  meetingFollowUp: 'builtin:meeting-follow-up',
  projectStatus: 'builtin:project-status',
} as const;
export const BUILT_IN_THEME_IDS = {
  minimal: 'builtin:minimal',
  headerBanner: 'builtin:header-banner',
} as const;

/**
 * Whether `seedDatabase` has work to do. Cheap (one IndexedDB read), so the seed
 * module and its file parsers (yaml) only load on first launch or after an upgrade.
 */
export async function needsSeed(db: MailsmithDb): Promise<boolean> {
  const applied = (await db.meta.get(SEED_KEY))?.value;
  return typeof applied !== 'number' || applied < SEED_VERSION;
}
