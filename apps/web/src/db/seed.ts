import { formatIssues, parseTemplate, parseTheme, type ParseResult } from '@mailsmith/core';
import weeklyReportSource from '../../../../templates/weekly-report.md?raw';
import headerBannerSource from '../../../../themes/header-banner.theme.md?raw';
import minimalSource from '../../../../themes/minimal.theme.md?raw';
import type { MailsmithDb } from './database';
import { templatesRepo, themesRepo } from './repositories';

/** Bump to add new built-ins for existing users (seeding only adds missing ids). */
export const SEED_VERSION = 2;
const SEED_KEY = 'seedVersion';

export const BUILT_IN_TEMPLATE_IDS = { weeklyReport: 'builtin:weekly-report' } as const;
export const BUILT_IN_THEME_IDS = {
  minimal: 'builtin:minimal',
  headerBanner: 'builtin:header-banner',
} as const;

/** Seed 1 stored the minimal theme as "Default" under this id. */
const LEGACY_DEFAULT_THEME_ID = 'builtin:default';

function load<T>(result: ParseResult<T>): T {
  if (!result.ok) throw new Error(formatIssues(result.issues));
  return result.value;
}

const builtInTemplates = () => [
  { id: BUILT_IN_TEMPLATE_IDS.weeklyReport, template: load(parseTemplate(weeklyReportSource)) },
];

const builtInThemes = () => [
  { id: BUILT_IN_THEME_IDS.minimal, theme: load(parseTheme(minimalSource)) },
  { id: BUILT_IN_THEME_IDS.headerBanner, theme: load(parseTheme(headerBannerSource)) },
];

/**
 * Adds built-in templates and themes once per seed version. A built-in the
 * user deleted is not added back by later launches.
 */
export async function seedDatabase(db: MailsmithDb): Promise<boolean> {
  return db.transaction('rw', db.templates, db.themes, db.meta, async () => {
    const applied = (await db.meta.get(SEED_KEY))?.value;
    const version = typeof applied === 'number' ? applied : 0;
    if (version >= SEED_VERSION) return false;

    const templates = templatesRepo(db);
    for (const { id, template } of builtInTemplates()) {
      if (!(await db.templates.get(id))) await templates.save(template, { id, builtIn: true });
    }
    const themes = themesRepo(db);
    for (const { id, theme } of builtInThemes()) {
      if (!(await db.themes.get(id))) await themes.save(theme, { id, builtIn: true });
    }
    if (version === 1 && (await db.themes.get(LEGACY_DEFAULT_THEME_ID))?.builtIn) {
      await db.themes.delete(LEGACY_DEFAULT_THEME_ID);
    }
    await db.meta.put({ key: SEED_KEY, value: SEED_VERSION });
    return true;
  });
}
