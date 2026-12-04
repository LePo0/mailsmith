import {
  checkFieldTypes,
  createBackup,
  parseTemplate,
  readBackup,
  serializeTemplate,
  slugify,
  type BackupData,
  type FormatIssue,
  type ParseResult,
  type Template,
} from '@mailsmith/core';
import { dateStamp } from '@/lib/files';
import type { MailsmithDb } from './database';
import { DEFAULT_BRAND_ID, templatesRepo } from './repositories';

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

/** Imports each valid file as a new template; invalid files are reported, not saved. */
export async function importTemplateFiles(
  db: MailsmithDb,
  files: readonly File[],
): Promise<ImportReport> {
  const report: ImportReport = { imported: [], failed: [] };
  for (const file of files) {
    const result = parseTemplateImport(await file.text());
    if (!result.ok) {
      report.failed.push({ fileName: file.name, issues: result.issues });
      continue;
    }
    const id = await templatesRepo(db).save(result.value, { builtIn: false });
    report.imported.push({ fileName: file.name, id, name: result.value.name });
  }
  return report;
}

// ---------------------------------------------------------------------------
// Full backup (.zip)
// ---------------------------------------------------------------------------

export async function collectBackup(db: MailsmithDb): Promise<BackupData> {
  const [templates, themes, brand, drafts] = await Promise.all([
    db.templates.toArray(),
    db.themes.toArray(),
    db.brand.get(DEFAULT_BRAND_ID),
    db.drafts.toArray(),
  ]);
  return {
    templates: templates.map(({ id, builtIn, template }) => ({ id, builtIn, template })),
    themes: themes.map(({ id, builtIn, theme }) => ({ id, builtIn, theme })),
    brand: brand?.brand ?? {},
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
  const { templates, themes, brand, drafts } = backup.value;
  const now = Date.now();
  await db.transaction('rw', [db.templates, db.themes, db.brand, db.drafts], async () => {
    await db.templates.bulkPut(templates.map((t) => ({ ...t, createdAt: now, updatedAt: now })));
    await db.themes.bulkPut(themes.map((t) => ({ ...t, createdAt: now, updatedAt: now })));
    await db.brand.put({ id: DEFAULT_BRAND_ID, brand, updatedAt: now });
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
