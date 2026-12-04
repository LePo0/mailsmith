import type { Brand, Template, Theme, Values } from '@mailsmith/core';
import Dexie, { type EntityTable } from 'dexie';

/** Stored records are plain data: core objects plus bookkeeping fields. */
export interface TemplateRecord {
  id: string;
  template: Template;
  builtIn: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ThemeRecord {
  id: string;
  theme: Theme;
  builtIn: boolean;
  createdAt: number;
  updatedAt: number;
}

/** One brand (colors, logo, font, signature) per client or company. */
export interface BrandRecord {
  id: string;
  /** Empty or missing for the first brand of older versions: shown as "My brand". */
  name?: string;
  brand: Brand;
  createdAt?: number;
  updatedAt: number;
}

/** Last values entered for a template (autosave). */
export interface DraftRecord {
  templateId: string;
  values: Values;
  updatedAt: number;
}

/** App bookkeeping, e.g. which seed version was applied. */
export interface MetaRecord {
  key: string;
  value: unknown;
}

export type MailsmithDb = Dexie & {
  templates: EntityTable<TemplateRecord, 'id'>;
  themes: EntityTable<ThemeRecord, 'id'>;
  brand: EntityTable<BrandRecord, 'id'>;
  drafts: EntityTable<DraftRecord, 'templateId'>;
  meta: EntityTable<MetaRecord, 'key'>;
};

export const DB_NAME = 'mailsmith';

/** Opens (or creates) the IndexedDB database. Bump the version for schema changes. */
export function createDatabase(name: string = DB_NAME): MailsmithDb {
  const db = new Dexie(name) as MailsmithDb;
  db.version(1).stores({
    templates: 'id, updatedAt',
    themes: 'id, updatedAt',
    brand: 'id',
    drafts: 'templateId, updatedAt',
    meta: 'key',
  });
  return db;
}
