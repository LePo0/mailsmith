import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Reads a file from the repository's `templates/` or `themes/` folders.
 * Uses the working directory (packages/core, as set by `pnpm -F core test`)
 * because `import.meta.url` is not a file URL under the jsdom environment.
 */
export function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), '../..', relativePath), 'utf8');
}
