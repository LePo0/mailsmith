import { joinFrontmatter } from './frontmatter';
import type { ParseResult } from './issues';
import type { MigrationPlan } from './migrate';
import {
  THEME_FORMAT_VERSION,
  ThemeFrontmatterSchema,
  type Theme,
  type ThemeToken,
} from './schemas';
import { parseFrontmatterFile, stringifyYaml } from './yaml';

/** Upgrades for older theme files, keyed by the version they upgrade from. */
export const themeMigrations: MigrationPlan = {
  current: THEME_FORMAT_VERSION,
  migrations: {},
};

/**
 * Parses a `.theme.md` file. Only checks structure: security checks on the HTML
 * layout (scripts, triple-stash usage) happen at import time.
 */
export function parseTheme(source: string): ParseResult<Theme> {
  return parseFrontmatterFile(source, ThemeFrontmatterSchema, themeMigrations);
}

function serializeToken(token: ThemeToken): Record<string, unknown> {
  return {
    type: token.type,
    ...(token.label !== undefined && { label: token.label }),
    ...(token.default !== undefined && { default: token.default }),
  };
}

/** Writes a theme as a `.theme.md` file in canonical form. */
export function serializeTheme(theme: Theme): string {
  const frontmatter = {
    formatVersion: theme.formatVersion,
    name: theme.name,
    ...(theme.description !== undefined && { description: theme.description }),
    tokens: Object.fromEntries(
      Object.entries(theme.tokens).map(([name, token]) => [name, serializeToken(token)]),
    ),
  };
  return joinFrontmatter(stringifyYaml(frontmatter, ['tokens']), theme.body);
}
