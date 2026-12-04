import { describe, expect, it } from 'vitest';
import { migrate, type MigrationPlan } from './migrate';

const v1: MigrationPlan = { current: 1, migrations: {} };

describe('migrate', () => {
  it('is a no-op for current-version data', () => {
    expect(migrate({ formatVersion: 1, name: 'x' }, v1)).toEqual({
      ok: true,
      value: { formatVersion: 1, name: 'x' },
    });
  });

  it('applies migrations step by step and bumps formatVersion', () => {
    const plan: MigrationPlan = {
      current: 3,
      migrations: {
        1: ({ title, ...rest }) => ({ ...rest, name: title }),
        2: (data) => ({ ...data, fields: [] }),
      },
    };
    expect(migrate({ formatVersion: 1, title: 'Old' }, plan)).toEqual({
      ok: true,
      value: { formatVersion: 3, name: 'Old', fields: [] },
    });
  });

  it('rejects files from a newer version', () => {
    expect(migrate({ formatVersion: 2 }, v1)).toMatchObject({
      ok: false,
      issue: { path: 'formatVersion', message: expect.stringContaining('newer') },
    });
  });

  it.each([
    [undefined, 'is required'],
    ['1', 'positive integer'],
    [0, 'positive integer'],
    [1.5, 'positive integer'],
  ])('rejects formatVersion %j', (formatVersion, message) => {
    expect(migrate({ formatVersion }, v1)).toMatchObject({
      ok: false,
      issue: { path: 'formatVersion', message: expect.stringContaining(message) },
    });
  });

  it.each([null, 'text', [1, 2]])('rejects non-mapping frontmatter %j', (data) => {
    expect(migrate(data, v1)).toMatchObject({ ok: false, issue: { path: '' } });
  });

  it('throws on a gap in the migration chain (programming error)', () => {
    expect(() => migrate({ formatVersion: 1 }, { current: 2, migrations: {} })).toThrow(
      /Missing migration/,
    );
  });
});
