import { DEFAULT_THEME, formatIssues, parseTemplate } from '@mailsmith/core';
import weeklyReportSource from '../../../../templates/weekly-report.md?raw';
import type { MailsmithDb } from './database';
import { templatesRepo, themesRepo } from './repositories';

/** Bump to add new built-ins for existing users (seeding only adds missing ids). */
export const SEED_VERSION = 1;
const SEED_KEY = 'seedVersion';

export const BUILT_IN_TEMPLATE_IDS = { weeklyReport: 'builtin:weekly-report' } as const;
export const BUILT_IN_THEME_IDS = { default: 'builtin:default' } as const;

function builtInTemplates() {
  const weeklyReport = parseTemplate(weeklyReportSource);
  if (!weeklyReport.ok) throw new Error(formatIssues(weeklyReport.issues));
  return [{ id: BUILT_IN_TEMPLATE_IDS.weeklyReport, template: weeklyReport.value }];
}

/**
 * Adds built-in templates and themes once per seed version. A built-in the
 * user deleted is not added back by later launches.
 */
export async function seedDatabase(db: MailsmithDb): Promise<boolean> {
  return db.transaction('rw', db.templates, db.themes, db.meta, async () => {
    const applied = (await db.meta.get(SEED_KEY))?.value;
    if (typeof applied === 'number' && applied >= SEED_VERSION) return false;

    const templates = templatesRepo(db);
    for (const { id, template } of builtInTemplates()) {
      if (!(await db.templates.get(id))) await templates.save(template, { id, builtIn: true });
    }
    if (!(await db.themes.get(BUILT_IN_THEME_IDS.default))) {
      await themesRepo(db).save(DEFAULT_THEME, { id: BUILT_IN_THEME_IDS.default, builtIn: true });
    }
    await db.meta.put({ key: SEED_KEY, value: SEED_VERSION });
    return true;
  });
}
