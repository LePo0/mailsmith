import {
  BrandSchema,
  TemplateSchema,
  ThemeSchema,
  type Brand,
  type Template,
  type Theme,
  type Values,
} from '@mailsmith/core';
import type { MailsmithDb, TemplateRecord, ThemeRecord } from './database';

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

export const DEFAULT_BRAND_ID = 'default';

export function brandRepo(db: MailsmithDb) {
  return {
    async get(): Promise<Brand> {
      return (await db.brand.get(DEFAULT_BRAND_ID))?.brand ?? {};
    },
    async save(brand: Brand): Promise<void> {
      await db.brand.put({
        id: DEFAULT_BRAND_ID,
        brand: BrandSchema.parse(brand),
        updatedAt: Date.now(),
      });
    },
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
