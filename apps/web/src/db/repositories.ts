import {
  BrandSchema,
  TemplateSchema,
  ThemeSchema,
  type Brand,
  type Template,
  type Theme,
  type Values,
} from '@mailsmith/core';
import type { BrandRecord, MailsmithDb, TemplateRecord, ThemeRecord } from './database';

export interface SaveOptions {
  /** Existing id to update; a new id is generated when omitted. */
  id?: string;
  builtIn?: boolean;
}

const byName =
  <T>(name: (record: T) => string) =>
  (a: T, b: T) =>
    name(a).localeCompare(name(b), undefined, { sensitivity: 'base' });

export function templatesRepo(db: MailsmithDb) {
  return {
    async list(): Promise<TemplateRecord[]> {
      return (await db.templates.toArray()).sort(byName((r) => r.template.name));
    },
    get: (id: string) => db.templates.get(id),
    /** Validates, then inserts or updates. Returns the record id. */
    async save(template: Template, options: SaveOptions = {}): Promise<string> {
      const valid = TemplateSchema.parse(template);
      const id = options.id ?? crypto.randomUUID();
      const now = Date.now();
      await db.transaction('rw', db.templates, async () => {
        const existing = await db.templates.get(id);
        await db.templates.put({
          id,
          template: valid,
          builtIn: options.builtIn ?? existing?.builtIn ?? false,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
      });
      return id;
    },
    async remove(id: string): Promise<void> {
      await db.transaction('rw', db.templates, db.drafts, async () => {
        await db.templates.delete(id);
        await db.drafts.delete(id);
      });
    },
  };
}

export function themesRepo(db: MailsmithDb) {
  return {
    async list(): Promise<ThemeRecord[]> {
      return (await db.themes.toArray()).sort(byName((r) => r.theme.name));
    },
    get: (id: string) => db.themes.get(id),
    async save(theme: Theme, options: SaveOptions = {}): Promise<string> {
      const valid = ThemeSchema.parse(theme);
      const id = options.id ?? crypto.randomUUID();
      const now = Date.now();
      await db.transaction('rw', db.themes, async () => {
        const existing = await db.themes.get(id);
        await db.themes.put({
          id,
          theme: valid,
          builtIn: options.builtIn ?? existing?.builtIn ?? false,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
      });
      return id;
    },
    remove: (id: string) => db.themes.delete(id),
  };
}

/** Id of the first brand (also the id of the brand in version-1 backups). */
export const DEFAULT_BRAND_ID = 'default';

export function brandsRepo(db: MailsmithDb) {
  return {
    /** Oldest first, so the first brand stays first. */
    async list(): Promise<BrandRecord[]> {
      return (await db.brand.toArray()).sort(
        (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.id.localeCompare(b.id),
      );
    },
    get: (id: string) => db.brand.get(id),
    /** Adds a brand; the first one gets `DEFAULT_BRAND_ID`. Returns its id. */
    async create(name: string, brand: Brand = {}): Promise<string> {
      const valid = BrandSchema.parse(brand);
      return db.transaction('rw', db.brand, async () => {
        const existing = await db.brand.toArray();
        const id = existing.length === 0 ? DEFAULT_BRAND_ID : crypto.randomUUID();
        // Strictly after every existing brand, even within the same millisecond.
        const latest = Math.max(0, ...existing.map((r) => r.createdAt ?? 0));
        const now = Math.max(Date.now(), latest + 1);
        await db.brand.put({ id, name, brand: valid, createdAt: now, updatedAt: now });
        return id;
      });
    },
    /** Validates and stores the brand settings, creating the record if needed. */
    async save(id: string, brand: Brand): Promise<void> {
      const valid = BrandSchema.parse(brand);
      await db.transaction('rw', db.brand, async () => {
        const existing = await db.brand.get(id);
        const now = Date.now();
        await db.brand.put({
          ...existing,
          id,
          brand: valid,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
      });
    },
    async rename(id: string, name: string): Promise<void> {
      await db.brand.update(id, { name, updatedAt: Date.now() });
    },
    remove: (id: string) => db.brand.delete(id),
  };
}

export function draftsRepo(db: MailsmithDb) {
  return {
    async get(templateId: string): Promise<Values | undefined> {
      return (await db.drafts.get(templateId))?.values;
    },
    async save(templateId: string, values: Values): Promise<void> {
      await db.drafts.put({ templateId, values, updatedAt: Date.now() });
    },
    remove: (templateId: string) => db.drafts.delete(templateId),
  };
}
