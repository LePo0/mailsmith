import {
  Document,
  LineCounter,
  Scalar,
  isCollection,
  isMap,
  isPair,
  parseDocument,
  visit,
} from 'yaml';
import type { Node } from 'yaml';
import type { z } from 'zod';
import { normalizeSource, splitFrontmatter } from './frontmatter';
import type { ParseResult, PathSegment } from './issues';
import { migrate, type MigrationPlan, type RawData } from './migrate';
import { zodIssues } from './zod-issues';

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
    return {
      ok: false,
      issues: zodIssues(result.error, migrated.value, (path) => lineOf(loc, path)),
    };
  }
  return { ok: true, value: { ...result.data, body } };
}

/**
 * Serializes frontmatter data to YAML. Keys keep insertion order.
 * Items of the sequences/mappings at `flowPaths` are written in compact flow style,
 * e.g. `- { id: client, type: text }`. An item with its own `fields` (a repeat field)
 * stays in block style, with its sub-fields in flow style, so lines stay short.
 * Strings containing Handlebars (`{{`) are always double-quoted: unquoted, a value
 * starting with `{{` would be read back as a YAML mapping.
 */
export function stringifyYaml(data: RawData, flowPaths: readonly string[] = []): string {
  const doc = new Document(data);
  const flowItems = (collection: unknown) => {
    if (!isCollection(collection)) return;
    for (const item of collection.items) {
      const node: unknown = isPair(item) ? item.value : item;
      if (!isCollection(node)) continue;
      const nested: unknown = isMap(node) ? node.get('fields', true) : undefined;
      if (nested) flowItems(nested);
      else node.flow = true;
    }
  };
  for (const key of flowPaths) flowItems(doc.get(key, true));
  visit(doc, {
    Scalar(_key, node) {
      if (typeof node.value === 'string' && node.value.includes('{{')) {
        node.type = Scalar.QUOTE_DOUBLE;
      }
    },
  });
  return doc.toString({ lineWidth: 0 });
}
