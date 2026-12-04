import type { z } from 'zod';
import { formatPath, type FormatIssue, type PathSegment } from './issues';

function valueAt(data: unknown, path: readonly PathSegment[]): unknown {
  let current = data;
  for (const seg of path) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<PathSegment, unknown>)[seg];
  }
  return current;
}

function toPath(path: readonly PropertyKey[]): PathSegment[] {
  return path.map((seg) => (typeof seg === 'symbol' ? String(seg) : seg));
}

/**
 * Turns Zod issues into readable issues. `locate` maps a path to a source line
 * when the data came from a file.
 */
export function zodIssues(
  error: z.ZodError,
  data: unknown,
  locate: (path: readonly PathSegment[]) => number | undefined = () => undefined,
): FormatIssue[] {
  const at = (path: readonly PathSegment[]) => {
    const line = locate(path);
    return line === undefined ? {} : { line };
  };
  return error.issues.flatMap((issue): FormatIssue[] => {
    const path = toPath(issue.path);
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({
        path: formatPath([...path, key]),
        message: 'is not a known property',
        ...at([...path, key]),
      }));
    }
    let message = issue.message;
    if (issue.code === 'invalid_type') {
      message =
        valueAt(data, path) === undefined ? 'is required' : `must be of type ${issue.expected}`;
    } else if (issue.code === 'invalid_value' && path.join() === 'formatVersion') {
      message = `must be ${String(issue.values[0])}`;
    } else if (issue.code === 'invalid_value') {
      message = `must be one of: ${issue.values.map(String).join(', ')}`;
    }
    return [{ path: formatPath(path), message, ...at(path) }];
  });
}
