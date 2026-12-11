import { formatIssues, parseTemplate, parseTheme, type ParseResult } from '@mailsmith/core';
import meetingFollowUpSource from '../../../../templates/meeting-follow-up.md?raw';
import projectStatusSource from '../../../../templates/project-status.md?raw';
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

/**
 * `since`: the seed version that introduced the built-in.
 * `updated`: the last seed version that changed it; existing copies the user has
 * not edited (still `builtIn`) are replaced by the new version.
 */
const builtInTemplates = () => [
  {
    id: BUILT_IN_TEMPLATE_IDS.weeklyReport,
    since: 1,
    updated: 4, // "Planned next week" list
    template: load(parseTemplate(weeklyReportSource)),
  },
  {
    id: BUILT_IN_TEMPLATE_IDS.meetingFollowUp,
    since: 3,
    updated: 4, // date field
    template: load(parseTemplate(meetingFollowUpSource)),
  },
  {
    id: BUILT_IN_TEMPLATE_IDS.projectStatus,
    since: 5,
    updated: 5, // repeatable sections
    template: load(parseTemplate(projectStatusSource)),
  },
];

const builtInThemes = () => [
  // updated 6: full width (no 600px cap).
  { id: BUILT_IN_THEME_IDS.minimal, since: 2, updated: 6, theme: load(parseTheme(minimalSource)) },
  {
    id: BUILT_IN_THEME_IDS.headerBanner,
    since: 2,
    updated: 6,
    theme: load(parseTheme(headerBannerSource)),
  },
];

/**
 * Adds the built-ins introduced after the seed version already applied (all of
 * them on first launch) and updates unedited ones changed since. A built-in the
 * user deleted is never added back; one the user edited is never overwritten.
 */
export async function seedDatabase(db: MailsmithDb): Promise<boolean> {
  return db.transaction('rw', db.templates, db.themes, db.meta, async () => {
    const applied = (await db.meta.get(SEED_KEY))?.value;
    const version = typeof applied === 'number' ? applied : 0;
    if (version >= SEED_VERSION) return false;

    const templates = templatesRepo(db);
    for (const { id, since, updated, template } of builtInTemplates()) {
      const existing = await db.templates.get(id);
      const add = since > version && !existing;
      const update = updated > version && since <= version && existing?.builtIn === true;
      if (add || update) await templates.save(template, { id, builtIn: true });
    }
    const themes = themesRepo(db);
    for (const { id, since, updated, theme } of builtInThemes()) {
      const existing = await db.themes.get(id);
      const add = since > version && !existing;
      const update = updated > version && since <= version && existing?.builtIn === true;
      if (add || update) await themes.save(theme, { id, builtIn: true });
    }
    if (version === 1 && (await db.themes.get(LEGACY_DEFAULT_THEME_ID))?.builtIn) {
      await db.themes.delete(LEGACY_DEFAULT_THEME_ID);
    }
    await db.meta.put({ key: SEED_KEY, value: SEED_VERSION });
    return true;
  });
}
