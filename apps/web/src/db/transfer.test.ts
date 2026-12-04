import { serializeTemplate, type Template } from '@mailsmith/core';
import { createTestDatabase } from '@/test/db';
import { brandsRepo, BUILT_IN_TEMPLATE_IDS, draftsRepo, templatesRepo } from '.';
import { seedDatabase } from './seed';
import { backupFile, importTemplateFiles, restoreBackup, templateFile } from './transfer';

const template: Template = {
  formatVersion: 1,
  name: 'Été — Relance',
  subject: 'Hello {{who}}',
  fields: [{ id: 'who', type: 'text', label: 'Who' }],
  body: 'Hi {{who}}\n',
};

describe('template files', () => {
  it('exports a canonical .md named after the template', async () => {
    const file = templateFile(template);
    expect(file.name).toBe('ete-relance.md');
    expect(await file.text()).toBe(serializeTemplate(template));
  });

  it('imports valid files as new templates and reports invalid ones', async () => {
    const db = createTestDatabase();
    const report = await importTemplateFiles(db, [
      templateFile(template),
      new File(['---\nname: x\n---\n'], 'broken.md'),
      new File(
        [serializeTemplate({ ...template, fields: [{ id: 'd', type: 'color' }] })],
        'date.md',
      ),
    ]);
    expect(report.imported).toHaveLength(1);
    expect((await templatesRepo(db).get(report.imported[0]!.id))?.template).toEqual(template);
    expect(report.failed.map((f) => f.fileName)).toEqual(['broken.md', 'date.md']);
    expect(report.failed[1]!.issues[0]).toMatchObject({
      path: 'fields[0].type',
      message: '"color" is not a known field type',
    });
    expect(await templatesRepo(db).list()).toHaveLength(1);
  });
});

describe('backup', () => {
  it('restores everything into another database', async () => {
    const source = createTestDatabase();
    await seedDatabase(source);
    const id = await templatesRepo(source).save(template);
    await brandsRepo(source).create('ACME', { primary: '#ff0000' });
    await brandsRepo(source).create('Globex', { primary: '#00ff00' });
    await draftsRepo(source).save(id, { who: 'Ada' });

    const file = await backupFile(source, new Date('2026-12-04T10:00:00Z'));
    expect(file.name).toBe('mailsmith-backup-2026-12-04.zip');

    const target = createTestDatabase();
    const other = await templatesRepo(target).save({ ...template, name: 'Kept' });
    const result = await restoreBackup(target, file);
    expect(result).toEqual({ ok: true, value: { templates: 4, themes: 2 } });
    expect((await templatesRepo(target).get(id))?.template).toEqual(template);
    expect((await templatesRepo(target).get(BUILT_IN_TEMPLATE_IDS.weeklyReport))?.builtIn).toBe(
      true,
    );
    expect(await templatesRepo(target).get(other)).toBeDefined();
    expect(
      (await brandsRepo(target).list()).map(({ id, name, brand }) => [id, name, brand]),
    ).toEqual([
      ['default', 'ACME', { primary: '#ff0000' }],
      [expect.any(String), 'Globex', { primary: '#00ff00' }],
    ]);
    expect(await draftsRepo(target).get(id)).toEqual({ who: 'Ada' });
  });

  it('rejects invalid files without writing anything', async () => {
    const db = createTestDatabase();
    const result = await restoreBackup(db, new Blob(['not a zip']));
    expect(result.ok).toBe(false);
    expect(await templatesRepo(db).list()).toEqual([]);
  });
});
