/**
 * File import/export and backups. Not exported from `@/db`: it pulls in the theme
 * checks (Handlebars), so the always-loaded Library imports it on demand.
 */
import {
  checkFieldTypes,
  createBackup,
  parseTemplate,
  parseThemeImport,
  readBackup,
  serializeTemplate,
  serializeTheme,
  slugify,
  type BackupData,
  type FormatIssue,
  type ParseResult,
  type Template,
  type Theme,
} from '@mailsmith/core';
import { dateStamp } from '@/lib/files';
import type { MailsmithDb } from './database';
import { brandsRepo, templatesRepo, themesRepo } from './repositories';

// ---------------------------------------------------------------------------
// Single templates (.md)
// ---------------------------------------------------------------------------

export function templateFile(template: Template): File {
  return new File([serializeTemplate(template)], `${slugify(template.name)}.md`, {
    type: 'text/markdown',
  });
}

/** Parses an imported `.md` (untrusted): format, then field types this app supports. */
export function parseTemplateImport(source: string): ParseResult<Template> {
  const parsed = parseTemplate(source);
  if (!parsed.ok) return parsed;
  const unknownTypes = checkFieldTypes(parsed.value);
  return unknownTypes.length > 0 ? { ok: false, issues: unknownTypes } : parsed;
}

export interface ImportReport {
  imported: { fileName: string; id: string; name: string }[];
  failed: { fileName: string; issues: FormatIssue[] }[];
}

/** Imports each valid file as a new item; invalid files are reported, not saved. */
async function importFiles<T extends { name: string }>(
  files: readonly File[],
  parse: (source: string) => ParseResult<T>,
  save: (item: T) => Promise<string>,
): Promise<ImportReport> {
  const report: ImportReport = { imported: [], failed: [] };
  for (const file of files) {
    const result = parse(await file.text());
    if (!result.ok) {
      report.failed.push({ fileName: file.name, issues: result.issues });
      continue;
    }
    const id = await save(result.value);
    report.imported.push({ fileName: file.name, id, name: result.value.name });
  }
  return report;
}

export function importTemplateFiles(db: MailsmithDb, files: readonly File[]) {
  return importFiles(files, parseTemplateImport, (template) =>
    templatesRepo(db).save(template, { builtIn: false }),
  );
}

// ---------------------------------------------------------------------------
// Single themes (.theme.md)
// ---------------------------------------------------------------------------

export function themeFile(theme: Theme): File {
  return new File([serializeTheme(theme)], `${slugify(theme.name)}.theme.md`, {
    type: 'text/markdown',
  });
}

/** Imports themes after the security checks (`parseThemeImport`). */
export function importThemeFiles(db: MailsmithDb, files: readonly File[]) {
  return importFiles(files, parseThemeImport, (theme) =>
    themesRepo(db).save(theme, { builtIn: false }),
  );
}

// ---------------------------------------------------------------------------
// Full backup (.zip)
// ---------------------------------------------------------------------------

export async function collectBackup(db: MailsmithDb): Promise<BackupData> {
  const [templates, themes, brands, drafts] = await Promise.all([
    db.templates.toArray(),
    db.themes.toArray(),
    brandsRepo(db).list(),
    db.drafts.toArray(),
  ]);
  return {
    templates: templates.map(({ id, builtIn, template }) => ({ id, builtIn, template })),
    themes: themes.map(({ id, builtIn, theme }) => ({ id, builtIn, theme })),
    brands: brands.map(({ id, name, brand }) => ({ id, name: name ?? '', brand })),
    drafts: Object.fromEntries(drafts.map(({ templateId, values }) => [templateId, values])),
  };
}

export async function backupFile(db: MailsmithDb, now: Date = new Date()): Promise<File> {
  const bytes = createBackup(await collectBackup(db), now);
  return new File([bytes as Uint8Array<ArrayBuffer>], `mailsmith-backup-${dateStamp(now)}.zip`, {
    type: 'application/zip',
  });
}

/**
 * Restores a backup: validates everything first, then writes in one transaction.
 * Items with the same id are replaced; other existing data is kept.
 */
export async function restoreBackup(
  db: MailsmithDb,
  file: Blob,
): Promise<ParseResult<{ templates: number; themes: number }>> {
  const backup = readBackup(new Uint8Array(await file.arrayBuffer()));
  if (!backup.ok) return backup;
  const { templates, themes, brands, drafts } = backup.value;
  const now = Date.now();
  await db.transaction('rw', [db.templates, db.themes, db.brand, db.drafts], async () => {
    await db.templates.bulkPut(templates.map((t) => ({ ...t, createdAt: now, updatedAt: now })));
    await db.themes.bulkPut(themes.map((t) => ({ ...t, createdAt: now, updatedAt: now })));
    await db.brand.bulkPut(
      brands.map(({ id, name, brand }, index) => ({
        id,
        name,
        brand,
        // Keep the backup order (brands are listed oldest first).
        createdAt: now + index,
        updatedAt: now,
      })),
    );
    await db.drafts.bulkPut(
      Object.entries(drafts).map(([templateId, values]) => ({
        templateId,
        values,
        updatedAt: now,
      })),
    );
  });
  return { ok: true, value: { templates: templates.length, themes: themes.length } };
}
