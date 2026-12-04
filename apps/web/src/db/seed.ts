import { formatIssues, parseTemplate, parseTheme, type ParseResult } from '@mailsmith/core';
import meetingFollowUpSource from '../../../../templates/meeting-follow-up.md?raw';
import weeklyReportSource from '../../../../templates/weekly-report.md?raw';
import headerBannerSource from '../../../../themes/header-banner.theme.md?raw';
import minimalSource from '../../../../themes/minimal.theme.md?raw';
import { BUILT_IN_TEMPLATE_IDS, BUILT_IN_THEME_IDS, SEED_KEY, SEED_VERSION } from './builtins';
import type { MailsmithDb } from './database';
import { templatesRepo, themesRepo } from './repositories';

/** Seed 1 stored the minimal theme as "Default" under this id. */
const LEGACY_DEFAULT_THEME_ID = 'builtin:default';

function load<T>(result: ParseResult<T>): T {
  if (!result.ok) throw new Error(formatIssues(result.issues));
  return result.value;
}

/** `since`: the seed version that introduced the built-in. */
const builtInTemplates = () => [
  {
    id: BUILT_IN_TEMPLATE_IDS.weeklyReport,
    since: 1,
    template: load(parseTemplate(weeklyReportSource)),
  },
  {
    id: BUILT_IN_TEMPLATE_IDS.meetingFollowUp,
    since: 3,
    template: load(parseTemplate(meetingFollowUpSource)),
  },
];

const builtInThemes = () => [
  { id: BUILT_IN_THEME_IDS.minimal, since: 2, theme: load(parseTheme(minimalSource)) },
  { id: BUILT_IN_THEME_IDS.headerBanner, since: 2, theme: load(parseTheme(headerBannerSource)) },
];

/**
 * Adds the built-ins introduced after the seed version already applied (all of
 * them on first launch). A built-in the user deleted is never added back.
 */
export async function seedDatabase(db: MailsmithDb): Promise<boolean> {
  return db.transaction('rw', db.templates, db.themes, db.meta, async () => {
    const applied = (await db.meta.get(SEED_KEY))?.value;
    const version = typeof applied === 'number' ? applied : 0;
    if (version >= SEED_VERSION) return false;

    const templates = templatesRepo(db);
    for (const { id, since, template } of builtInTemplates()) {
      if (since > version && !(await db.templates.get(id))) {
        await templates.save(template, { id, builtIn: true });
      }
    }
    const themes = themesRepo(db);
    for (const { id, since, theme } of builtInThemes()) {
      if (since > version && !(await db.themes.get(id))) {
        await themes.save(theme, { id, builtIn: true });
      }
    }
    if (version === 1 && (await db.themes.get(LEGACY_DEFAULT_THEME_ID))?.builtIn) {
      await db.themes.delete(LEGACY_DEFAULT_THEME_ID);
    }
    await db.meta.put({ key: SEED_KEY, value: SEED_VERSION });
    return true;
  });
}
