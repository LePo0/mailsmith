/** A problem found while reading a file, located as precisely as possible. */
export interface FormatIssue {
  /** Dotted path to the offending value, e.g. `fields[1].id`. Empty for the whole file. */
  path: string;
  /** Human-readable message, phrased to follow the path (e.g. "is required"). */
  message: string;
  /** 1-based line in the source file, when known. */
  line?: number;
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; issues: FormatIssue[] };

export type PathSegment = string | number;

export function formatPath(path: readonly PathSegment[]): string {
  return path.reduce<string>((acc, seg) => {
    if (typeof seg === 'number') return `${acc}[${seg}]`;
    return acc ? `${acc}.${seg}` : seg;
  }, '');
}

/** One issue as a single readable line, e.g. `line 7: fields[1].id is required`. */
export function formatIssue(issue: FormatIssue): string {
  const where = issue.line !== undefined ? `line ${issue.line}: ` : '';
  const subject = issue.path ? `${issue.path} ` : '';
  return `${where}${subject}${issue.message}`;
}

export function formatIssues(issues: readonly FormatIssue[]): string {
  return issues.map(formatIssue).join('\n');
}
