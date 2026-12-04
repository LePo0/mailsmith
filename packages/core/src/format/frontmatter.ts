import type { FormatIssue } from './issues';

export interface FrontmatterParts {
  /** Raw YAML between the two `---` lines (without them). */
  yaml: string;
  /** Everything after the closing `---` line, verbatim. */
  body: string;
  /** 1-based line number of the first YAML line in the source file. */
  yamlFirstLine: number;
}

const FENCE = /^---[ \t]*$/;

/** Normalizes line endings and strips a leading BOM. */
export function normalizeSource(source: string): string {
  return source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

/** Splits a `---` fenced YAML frontmatter from the body. Expects normalized input. */
export function splitFrontmatter(
  source: string,
): { ok: true; value: FrontmatterParts } | { ok: false; issue: FormatIssue } {
  const lines = source.split('\n');
  if (!FENCE.test(lines[0] ?? '')) {
    return {
      ok: false,
      issue: {
        path: '',
        line: 1,
        message: 'must start with a "---" line opening the YAML frontmatter',
      },
    };
  }
  const close = lines.findIndex((line, i) => i > 0 && FENCE.test(line));
  if (close === -1) {
    return {
      ok: false,
      issue: {
        path: '',
        line: 1,
        message: 'has no closing "---" line after the YAML frontmatter',
      },
    };
  }
  return {
    ok: true,
    value: {
      yaml: lines.slice(1, close).join('\n'),
      body: lines.slice(close + 1).join('\n'),
      yamlFirstLine: 2,
    },
  };
}

/** Joins YAML text (ending with a newline, or empty) and a body into a fenced file. */
export function joinFrontmatter(yaml: string, body: string): string {
  return `---\n${yaml}---\n${body}`;
}
