import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { z } from 'zod';
import { formatIssue, type FormatIssue, type ParseResult } from '../format/issues';
import { BrandSchema, type Brand, type Template, type Theme } from '../format/schemas';
import { parseTemplate, serializeTemplate } from '../format/template';
import { serializeTheme } from '../format/theme';
import { parseThemeImport } from '../render/check-theme';
import type { Values } from '../render/values';
import { slugify } from './slug';

/** 2: several brands (`brands.json`); 1: one brand (`brand.json`), still readable. */
export const BACKUP_VERSION = 2;
const MAX_ENTRY_BYTES = 5 * 1024 * 1024;

export interface BrandEntry {
  id: string;
  name: string;
  brand: Brand;
}

/** Id given to the single brand of a version-1 backup (the app's first brand id). */
export const LEGACY_BRAND_ID = 'default';

const BrandsSchema = z.array(
  z.strictObject({ id: z.string().min(1), name: z.string(), brand: BrandSchema }),
);

/** Everything a user owns, as plain data. */
export interface BackupData {
  templates: { id: string; builtIn: boolean; template: Template }[];
  themes: { id: string; builtIn: boolean; theme: Theme }[];
  /** `name` may be empty (a brand from before names existed). */
  brands: BrandEntry[];
  drafts: Record<string, Values>;
}

const EntrySchema = z.object({
  id: z.string().min(1),
  builtIn: z.boolean(),
  file: z.string().min(1),
});

const ManifestSchema = z.object({
  app: z.literal('mailsmith'),
  backupVersion: z.number().int().positive(),
  exportedAt: z.string(),
  templates: z.array(EntrySchema),
  themes: z.array(EntrySchema),
});
type Manifest = z.infer<typeof ManifestSchema>;

const DraftsSchema = z.record(z.string(), z.record(z.string(), z.unknown()));

const fileName = (index: number, name: string, extension: string) =>
  `${String(index + 1).padStart(2, '0')}-${slugify(name)}${extension}`;

/**
 * Builds a `.zip` backup: templates and themes as their shareable `.md` files,
 * plus `brands.json`, `drafts.json` and a `manifest.json` that keeps ids.
 */
export function createBackup(data: BackupData, exportedAt: Date = new Date()): Uint8Array {
  const files: Record<string, Uint8Array> = {};
  const manifest: Manifest = {
    app: 'mailsmith',
    backupVersion: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    templates: data.templates.map(({ id, builtIn, template }, index) => {
      const file = `templates/${fileName(index, template.name, '.md')}`;
      files[file] = strToU8(serializeTemplate(template));
      return { id, builtIn, file };
    }),
    themes: data.themes.map(({ id, builtIn, theme }, index) => {
      const file = `themes/${fileName(index, theme.name, '.theme.md')}`;
      files[file] = strToU8(serializeTheme(theme));
      return { id, builtIn, file };
    }),
  };
  files['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));
  files['brands.json'] = strToU8(JSON.stringify(data.brands, null, 2));
  files['drafts.json'] = strToU8(JSON.stringify(data.drafts, null, 2));
  return zipSync(files, { level: 6 });
}

const issue = (path: string, message: string): FormatIssue => ({ path, message });

/** Reads and fully validates a backup. Nothing is partially accepted. */
export function readBackup(bytes: Uint8Array): ParseResult<BackupData> {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter: (file) =>
        file.originalSize <= MAX_ENTRY_BYTES &&
        (file.name.endsWith('.json') || file.name.endsWith('.md')),
    });
  } catch {
    return { ok: false, issues: [issue('', 'is not a valid .zip backup')] };
  }

  const readJson = (
    name: string,
  ): { ok: true; value: unknown } | { ok: false; issue: FormatIssue } => {
    const entry = entries[name];
    if (!entry) return { ok: false, issue: issue(name, 'is missing from the backup') };
    try {
      return { ok: true, value: JSON.parse(strFromU8(entry)) as unknown };
    } catch {
      return { ok: false, issue: issue(name, 'is not valid JSON') };
    }
  };

  const manifestJson = readJson('manifest.json');
  if (!manifestJson.ok) return { ok: false, issues: [manifestJson.issue] };
  const manifest = ManifestSchema.safeParse(manifestJson.value);
  if (!manifest.success) {
    return { ok: false, issues: [issue('manifest.json', 'is not a mailsmith backup manifest')] };
  }
  if (manifest.data.backupVersion > BACKUP_VERSION) {
    return {
      ok: false,
      issues: [
        issue('manifest.json', 'comes from a newer version of mailsmith; please update the app'),
      ],
    };
  }

  const issues: FormatIssue[] = [];
  const readFile = <T>(file: string, parse: (source: string) => ParseResult<T>): T | undefined => {
    const entry = entries[file];
    if (!entry) {
      issues.push(issue(file, 'is missing from the backup'));
      return undefined;
    }
    const result = parse(strFromU8(entry));
    if (!result.ok) {
      issues.push(...result.issues.map((i) => issue(file, formatIssue(i))));
      return undefined;
    }
    return result.value;
  };

  const templates = manifest.data.templates.flatMap(({ id, builtIn, file }) => {
    const template = readFile(file, parseTemplate);
    return template ? [{ id, builtIn, template }] : [];
  });
  const themes = manifest.data.themes.flatMap(({ id, builtIn, file }) => {
    // Themes are untrusted HTML: same security checks as a single theme import.
    const theme = readFile(file, parseThemeImport);
    return theme ? [{ id, builtIn, theme }] : [];
  });

  let brands: BrandEntry[] = [];
  if (manifest.data.backupVersion === 1) {
    const brandJson = readJson('brand.json');
    if (!brandJson.ok) issues.push(brandJson.issue);
    else {
      const parsed = BrandSchema.safeParse(brandJson.value);
      if (parsed.success) brands = [{ id: LEGACY_BRAND_ID, name: '', brand: parsed.data }];
      else issues.push(issue('brand.json', 'contains invalid brand settings'));
    }
  } else {
    const brandsJson = readJson('brands.json');
    if (!brandsJson.ok) issues.push(brandsJson.issue);
    else {
      const parsed = BrandsSchema.safeParse(brandsJson.value);
      if (parsed.success) brands = parsed.data;
      else issues.push(issue('brands.json', 'contains invalid brand settings'));
    }
  }

  let drafts: Record<string, Values> = {};
  const draftsJson = readJson('drafts.json');
  if (!draftsJson.ok) issues.push(draftsJson.issue);
  else {
    const parsed = DraftsSchema.safeParse(draftsJson.value);
    if (parsed.success) drafts = parsed.data;
    else issues.push(issue('drafts.json', 'contains invalid drafts'));
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, value: { templates, themes, brands, drafts } };
}
