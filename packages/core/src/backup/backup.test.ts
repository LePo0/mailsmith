import { strToU8, unzipSync, zipSync, strFromU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '../render/default-theme';
import type { Template } from '../format/schemas';
import { createBackup, readBackup, type BackupData } from './backup';
import { slugify } from './slug';

const template: Template = {
  formatVersion: 1,
  name: 'Weekly client report',
  subject: 'Week {{week}}',
  fields: [{ id: 'week', type: 'text' }],
  body: 'Hello\n',
};

const data: BackupData = {
  templates: [
    { id: 'builtin:weekly', builtIn: true, template },
    { id: 'u1', builtIn: false, template: { ...template, name: 'Été 2026 / Q3' } },
  ],
  themes: [{ id: 'builtin:default', builtIn: true, theme: DEFAULT_THEME }],
  brands: [
    { id: 'default', name: 'ACME', brand: { primary: '#123456', signature: 'Jane' } },
    { id: 'b2', name: 'Globex', brand: {} },
  ],
  drafts: { 'builtin:weekly': { week: '49' } },
};

describe('createBackup / readBackup', () => {
  it('round-trips all data, ids included', () => {
    expect(readBackup(createBackup(data))).toEqual({ ok: true, value: data });
  });

  it('stores templates and themes as shareable files', () => {
    const files = unzipSync(createBackup(data, new Date('2026-12-04T00:00:00Z')));
    expect(Object.keys(files).sort()).toEqual([
      'brands.json',
      'drafts.json',
      'manifest.json',
      'templates/01-weekly-client-report.md',
      'templates/02-ete-2026-q3.md',
      'themes/01-minimal.theme.md',
    ]);
    expect(strFromU8(files['templates/01-weekly-client-report.md']!)).toContain(
      'name: Weekly client report',
    );
    expect(JSON.parse(strFromU8(files['manifest.json']!))).toMatchObject({
      app: 'mailsmith',
      backupVersion: 2,
      exportedAt: '2026-12-04T00:00:00.000Z',
    });
  });

  it('rejects a file that is not a zip', () => {
    expect(readBackup(strToU8('hello'))).toEqual({
      ok: false,
      issues: [{ path: '', message: 'is not a valid .zip backup' }],
    });
  });

  it('rejects a zip without a manifest', () => {
    expect(readBackup(zipSync({ 'a.md': strToU8('x') }))).toMatchObject({
      ok: false,
      issues: [{ path: 'manifest.json', message: 'is missing from the backup' }],
    });
  });

  it('rejects backups from a newer app version', () => {
    const files = unzipSync(createBackup(data));
    const manifest = JSON.parse(strFromU8(files['manifest.json']!)) as Record<string, unknown>;
    files['manifest.json'] = strToU8(JSON.stringify({ ...manifest, backupVersion: 99 }));
    expect(readBackup(zipSync(files))).toMatchObject({
      ok: false,
      issues: [{ message: expect.stringContaining('newer version') }],
    });
  });

  it('reports invalid files with their name and line, and accepts nothing', () => {
    const files = unzipSync(createBackup(data));
    files['templates/02-ete-2026-q3.md'] = strToU8('---\nformatVersion: 1\nsubject: x\n---\n');
    files['brands.json'] = strToU8('[{"id":"x","name":"X","brand":{"primary":"blue"}}]');
    const result = readBackup(zipSync(files));
    expect(result).toEqual({
      ok: false,
      issues: [
        { path: 'templates/02-ete-2026-q3.md', message: 'line 2: name is required' },
        { path: 'brands.json', message: 'contains invalid brand settings' },
      ],
    });
  });
});

describe('readBackup version 1', () => {
  it('reads the single brand of an older backup as the default brand', () => {
    const files = unzipSync(createBackup(data));
    const manifest = JSON.parse(strFromU8(files['manifest.json']!)) as Record<string, unknown>;
    files['manifest.json'] = strToU8(JSON.stringify({ ...manifest, backupVersion: 1 }));
    delete files['brands.json'];
    files['brand.json'] = strToU8(JSON.stringify({ primary: '#123456' }));
    expect(readBackup(zipSync(files))).toMatchObject({
      ok: true,
      value: { brands: [{ id: 'default', name: '', brand: { primary: '#123456' } }] },
    });
  });
});

describe('readBackup themes', () => {
  it('applies the theme security checks', () => {
    const files = unzipSync(createBackup(data));
    const file = 'themes/01-minimal.theme.md';
    files[file] = strToU8(
      strFromU8(files[file]!).replace('</style>', '</style><script>x()</script>'),
    );
    const result = readBackup(zipSync(files));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.issues[0]).toMatchObject({
      path: file,
      message: expect.stringContaining('must not contain <script> tags'),
    });
  });
});

describe('slugify', () => {
  it.each([
    ['Weekly client report', 'weekly-client-report'],
    ['  Été / Q3 – 2026!! ', 'ete-q3-2026'],
    ['***', 'untitled'],
  ])('%j → %j', (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});
