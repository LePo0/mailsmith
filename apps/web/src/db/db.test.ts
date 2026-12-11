import type { Template } from '@mailsmith/core';
import { createTestDatabase } from '@/test/db';
import {
  brandsRepo,
  BUILT_IN_TEMPLATE_IDS,
  BUILT_IN_THEME_IDS,
  DEFAULT_BRAND_ID,
  draftsRepo,
  templatesRepo,
  themesRepo,
} from '.';
import { seedDatabase } from './seed';

const template = (name: string): Template => ({
  formatVersion: 1,
  name,
  subject: 'Hi',
  fields: [{ id: 'a', type: 'text' }],
  body: 'Hello {{a}}',
});

describe('templatesRepo', () => {
  it('saves, lists by name, updates and removes', async () => {
    const db = createTestDatabase();
    const repo = templatesRepo(db);
    const b = await repo.save(template('beta'));
    const a = await repo.save(template('Alpha'));
    expect((await repo.list()).map((r) => r.template.name)).toEqual(['Alpha', 'beta']);

    const before = await repo.get(a);
    await repo.save(template('Alpha 2'), { id: a });
    const after = await repo.get(a);
    expect(after?.template.name).toBe('Alpha 2');
    expect(after?.createdAt).toBe(before?.createdAt);
    expect(after?.builtIn).toBe(false);

    await draftsRepo(db).save(b, { a: 'x' });
    await repo.remove(b);
    expect(await repo.get(b)).toBeUndefined();
    expect(await draftsRepo(db).get(b)).toBeUndefined();
  });

  it('rejects invalid templates', async () => {
    const repo = templatesRepo(createTestDatabase());
    await expect(repo.save({ ...template('x'), name: '' })).rejects.toThrow();
  });

  it('stores plain data (no class instances)', async () => {
    const db = createTestDatabase();
    const id = await templatesRepo(db).save(template('x'));
    const record = await db.templates.get(id);
    expect(Object.getPrototypeOf(record?.template)).toBe(Object.prototype);
  });
});

describe('brandsRepo', () => {
  it('creates brands (the first one with the default id), lists them oldest first', async () => {
    const repo = brandsRepo(createTestDatabase());
    expect(await repo.list()).toEqual([]);
    const first = await repo.create('ACME', { primary: '#123456' });
    const second = await repo.create('Globex');
    expect(first).toBe(DEFAULT_BRAND_ID);
    expect(second).not.toBe(first);
    expect((await repo.list()).map((r) => [r.id, r.name, r.brand])).toEqual([
      [first, 'ACME', { primary: '#123456' }],
      [second, 'Globex', {}],
    ]);
  });

  it('keeps creation order for brands created in the same millisecond', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    const repo = brandsRepo(createTestDatabase());
    const names = ['A', 'B', 'C', 'D'];
    for (const name of names) await repo.create(name);
    expect((await repo.list()).map((r) => r.name)).toEqual(names);
    vi.restoreAllMocks();
  });

  it('validates on save, renames and removes', async () => {
    const repo = brandsRepo(createTestDatabase());
    const id = await repo.create('ACME');
    await repo.save(id, { accent: '#abcdef' });
    await repo.rename(id, 'ACME Corp');
    expect(await repo.get(id)).toMatchObject({ name: 'ACME Corp', brand: { accent: '#abcdef' } });
    await expect(repo.save(id, { primary: 'blue' })).rejects.toThrow();
    await expect(repo.create('Bad', { primary: 'blue' })).rejects.toThrow();
    await repo.remove(id);
    expect(await repo.list()).toEqual([]);
  });

  it('reads a brand saved by an older version (no name, no createdAt)', async () => {
    const db = createTestDatabase();
    await db.brand.put({ id: DEFAULT_BRAND_ID, brand: { primary: '#123456' }, updatedAt: 1 });
    expect(await brandsRepo(db).list()).toEqual([
      { id: DEFAULT_BRAND_ID, brand: { primary: '#123456' }, updatedAt: 1 },
    ]);
  });
});

describe('draftsRepo', () => {
  it('saves and reads values per template', async () => {
    const repo = draftsRepo(createTestDatabase());
    expect(await repo.get('t1')).toBeUndefined();
    await repo.save('t1', { done: ['a'] });
    expect(await repo.get('t1')).toEqual({ done: ['a'] });
  });
});

describe('seedDatabase', () => {
  it('adds the built-in template and theme once', async () => {
    const db = createTestDatabase();
    expect(await seedDatabase(db)).toBe(true);
    expect(await seedDatabase(db)).toBe(false);

    const templates = await templatesRepo(db).list();
    expect(templates.map((r) => [r.id, r.builtIn, r.template.name])).toEqual([
      [BUILT_IN_TEMPLATE_IDS.meetingFollowUp, true, 'Meeting follow-up'],
      [BUILT_IN_TEMPLATE_IDS.projectStatus, true, 'Project status'],
      [BUILT_IN_TEMPLATE_IDS.weeklyReport, true, 'Weekly client report'],
    ]);
    expect((await themesRepo(db).list()).map((r) => [r.id, r.builtIn, r.theme.name])).toEqual([
      [BUILT_IN_THEME_IDS.headerBanner, true, 'Header banner'],
      [BUILT_IN_THEME_IDS.minimal, true, 'Minimal'],
    ]);
  });

  it('upgrades a seed-1 database: adds the new themes, drops the old built-in "Default"', async () => {
    const db = createTestDatabase();
    await themesRepo(db).save(
      { formatVersion: 1, name: 'Default', tokens: {}, body: '{{{content}}}' },
      { id: 'builtin:default', builtIn: true },
    );
    await db.meta.put({ key: 'seedVersion', value: 1 });
    expect(await seedDatabase(db)).toBe(true);
    expect((await themesRepo(db).list()).map((r) => r.id)).toEqual([
      BUILT_IN_THEME_IDS.headerBanner,
      BUILT_IN_THEME_IDS.minimal,
    ]);
  });

  it('does not bring back a built-in the user deleted', async () => {
    const db = createTestDatabase();
    await seedDatabase(db);
    await templatesRepo(db).remove(BUILT_IN_TEMPLATE_IDS.weeklyReport);
    await seedDatabase(db);
    expect((await templatesRepo(db).list()).map((r) => r.id)).toEqual([
      BUILT_IN_TEMPLATE_IDS.meetingFollowUp,
      BUILT_IN_TEMPLATE_IDS.projectStatus,
    ]);
  });

  it('adds new built-ins on upgrade, without bringing back deleted ones', async () => {
    const db = createTestDatabase();
    await seedDatabase(db);
    await templatesRepo(db).remove(BUILT_IN_TEMPLATE_IDS.weeklyReport);
    await templatesRepo(db).remove(BUILT_IN_TEMPLATE_IDS.meetingFollowUp);
    await db.meta.put({ key: 'seedVersion', value: 2 });
    await seedDatabase(db);
    // Seeds 3 and 5 introduced these templates: they come back, the older one does not.
    expect((await templatesRepo(db).list()).map((r) => r.id)).toEqual([
      BUILT_IN_TEMPLATE_IDS.meetingFollowUp,
      BUILT_IN_TEMPLATE_IDS.projectStatus,
    ]);
  });

  it('updates built-in themes on upgrade', async () => {
    const db = createTestDatabase();
    await seedDatabase(db);
    const repo = themesRepo(db);
    const minimal = (await repo.get(BUILT_IN_THEME_IDS.minimal))!.theme;
    // State of a seed-5 database: the 600px-wide version of the theme.
    await repo.save(
      {
        ...minimal,
        body: minimal.body.replace('width="100%" cellpadding', 'width="600" cellpadding'),
      },
      { id: BUILT_IN_THEME_IDS.minimal, builtIn: true },
    );
    await db.meta.put({ key: 'seedVersion', value: 5 });

    await seedDatabase(db);
    const body = (await repo.get(BUILT_IN_THEME_IDS.minimal))!.theme.body;
    expect(body).not.toContain('width="600"');
    expect(body).not.toContain('max-width: 600px');
  });

  it('updates unedited built-ins on upgrade, never ones the user edited', async () => {
    const db = createTestDatabase();
    await seedDatabase(db);
    const repo = templatesRepo(db);
    const weekly = (await repo.get(BUILT_IN_TEMPLATE_IDS.weeklyReport))!.template;
    const meeting = (await repo.get(BUILT_IN_TEMPLATE_IDS.meetingFollowUp))!.template;
    // State of a seed-3 database: old built-in versions, one of them edited by the user.
    const old = { ...weekly, fields: weekly.fields.filter((field) => field.id !== 'next') };
    await repo.save(old, { id: BUILT_IN_TEMPLATE_IDS.weeklyReport, builtIn: true });
    await repo.save(
      { ...meeting, name: 'My meeting recap' },
      { id: BUILT_IN_TEMPLATE_IDS.meetingFollowUp, builtIn: false },
    );
    await db.meta.put({ key: 'seedVersion', value: 3 });

    await seedDatabase(db);
    const updated = (await repo.get(BUILT_IN_TEMPLATE_IDS.weeklyReport))!;
    expect(updated.builtIn).toBe(true);
    expect(updated.template.fields.map((field) => field.id)).toContain('next');
    expect((await repo.get(BUILT_IN_TEMPLATE_IDS.meetingFollowUp))!.template.name).toBe(
      'My meeting recap',
    );
  });
});
