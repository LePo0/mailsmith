import { Document, LineCounter, Scalar, isCollection, isPair, parseDocument, visit } from 'yaml';
import type { Node } from 'yaml';
import type { z } from 'zod';
import { normalizeSource, splitFrontmatter } from './frontmatter';
import { formatPath, type FormatIssue, type ParseResult, type PathSegment } from './issues';
import { migrate, type MigrationPlan, type RawData } from './migrate';

interface Located {
  doc: Document;
  lineCounter: LineCounter;
  firstLine: number;
}

/** 1-based file line of the YAML node at `path`, falling back to the closest ancestor. */
function lineOf(loc: Located, path: readonly PathSegment[]): number | undefined {
  for (let depth = path.length; depth >= 0; depth--) {
    const node: unknown =
      depth === 0 ? loc.doc.contents : loc.doc.getIn(path.slice(0, depth), true);
    const range = (node as Node | undefined)?.range;
    if (range) return loc.lineCounter.linePos(range[0]).line + loc.firstLine - 1;
  }
  return undefined;
}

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

/** Turns Zod issues into readable, line-located issues. */
function zodIssues(error: z.ZodError, data: unknown, loc: Located): FormatIssue[] {
  return error.issues.flatMap((issue): FormatIssue[] => {
    const path = toPath(issue.path);
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({
        path: formatPath([...path, key]),
        message: 'is not a known property',
        line: lineOf(loc, [...path, key]),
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
    return [{ path: formatPath(path), message, line: lineOf(loc, path) }];
  });
}

/**
 * Shared reader for `.md` files with YAML frontmatter:
 * split → YAML parse → formatVersion migration → Zod validation.
 */
export function parseFrontmatterFile<S extends z.ZodType<RawData>>(
  source: string,
  schema: S,
  plan: MigrationPlan,
): ParseResult<z.output<S> & { body: string }> {
  const split = splitFrontmatter(normalizeSource(source));
  if (!split.ok) return { ok: false, issues: [split.issue] };
  const { yaml, body, yamlFirstLine } = split.value;

  const lineCounter = new LineCounter();
  const doc = parseDocument(yaml, { lineCounter, prettyErrors: false });
  const loc: Located = { doc, lineCounter, firstLine: yamlFirstLine };
  if (doc.errors.length > 0) {
    return {
      ok: false,
      issues: doc.errors.map((err) => ({
        path: '',
        message: `has invalid YAML: ${err.message.split('\n')[0] ?? err.code}`,
        line: lineCounter.linePos(err.pos[0]).line + yamlFirstLine - 1,
      })),
    };
  }

  const raw: unknown = doc.toJS();
  const migrated = migrate(raw, plan);
  if (!migrated.ok) {
    const path = migrated.issue.path ? [migrated.issue.path] : [];
    return { ok: false, issues: [{ ...migrated.issue, line: lineOf(loc, path) }] };
  }

  const result = schema.safeParse(migrated.value);
  if (!result.success) {
    return { ok: false, issues: zodIssues(result.error, migrated.value, loc) };
  }
  return { ok: true, value: { ...result.data, body } };
}

/**
 * Serializes frontmatter data to YAML. Keys keep insertion order.
 * Items of the sequences/mappings at `flowPaths` are written in compact flow style,
 * e.g. `- { id: client, type: text }`.
 * Strings containing Handlebars (`{{`) are always double-quoted: unquoted, a value
 * starting with `{{` would be read back as a YAML mapping.
 */
export function stringifyYaml(data: RawData, flowPaths: readonly string[] = []): string {
  const doc = new Document(data);
  for (const key of flowPaths) {
    const collection = doc.get(key, true);
    if (!isCollection(collection)) continue;
    for (const item of collection.items) {
      const node: unknown = isPair(item) ? item.value : item;
      if (isCollection(node)) node.flow = true;
    }
  }
  visit(doc, {
    Scalar(_key, node) {
      if (typeof node.value === 'string' && node.value.includes('{{')) {
        node.type = Scalar.QUOTE_DOUBLE;
      }
    },
  });
  return doc.toString({ lineWidth: 0 });
}
