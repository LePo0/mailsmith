import type { FormatIssue } from './issues';

export type RawData = Record<string, unknown>;

/** Upgrades data from version `n` to `n + 1`. Must be pure. */
export type Migration = (data: RawData) => RawData;

export interface MigrationPlan {
  /** Latest version this build understands. */
  current: number;
  /** Keyed by the version they upgrade *from*. */
  migrations: Readonly<Record<number, Migration>>;
}

export function isRecord(value: unknown): value is RawData {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Checks `formatVersion` and upgrades older data step by step to `plan.current`.
 * Never breaks existing shared files: every past version must keep a migration.
 */
export function migrate(
  data: unknown,
  plan: MigrationPlan,
): { ok: true; value: RawData } | { ok: false; issue: FormatIssue } {
  if (!isRecord(data)) {
    return { ok: false, issue: { path: '', message: 'frontmatter must be a YAML mapping' } };
  }
  const version = data.formatVersion;
  if (version === undefined) {
    return {
      ok: false,
      issue: { path: 'formatVersion', message: `is required (current is ${plan.current})` },
    };
  }
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return {
      ok: false,
      issue: { path: 'formatVersion', message: 'must be a positive integer' },
    };
  }
  if (version > plan.current) {
    return {
      ok: false,
      issue: {
        path: 'formatVersion',
        message: `${version} is newer than this version of mailsmith supports (${plan.current}); please update the app`,
      },
    };
  }
  let result = data;
  for (let v = version; v < plan.current; v++) {
    const step = plan.migrations[v];
    if (!step) throw new Error(`Missing migration from formatVersion ${v} to ${v + 1}`);
    result = { ...step(result), formatVersion: v + 1 };
  }
  return { ok: true, value: result };
}
