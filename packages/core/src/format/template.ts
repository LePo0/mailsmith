import { joinFrontmatter } from './frontmatter';
import type { ParseResult } from './issues';
import type { MigrationPlan } from './migrate';
import {
  TEMPLATE_FORMAT_VERSION,
  TemplateFrontmatterSchema,
  type Field,
  type Template,
} from './schemas';
import { parseFrontmatterFile, stringifyYaml } from './yaml';

/** Upgrades for older template files, keyed by the version they upgrade from. */
export const templateMigrations: MigrationPlan = {
  current: TEMPLATE_FORMAT_VERSION,
  migrations: {},
};

/** Parses a template `.md` file. Never throws on invalid input: returns readable issues. */
export function parseTemplate(source: string): ParseResult<Template> {
  return parseFrontmatterFile(source, TemplateFrontmatterSchema, templateMigrations);
}

function serializeField(field: Field): Record<string, unknown> {
  return {
    id: field.id,
    type: field.type,
    ...(field.label !== undefined && { label: field.label }),
    ...(field.optional !== undefined && { optional: field.optional }),
    ...(field.options !== undefined && { options: field.options }),
    ...(field.fields !== undefined && { fields: field.fields.map(serializeField) }),
  };
}

/** Writes a template as a `.md` file in canonical form (stable key order and style). */
export function serializeTemplate(template: Template): string {
  const frontmatter = {
    formatVersion: template.formatVersion,
    name: template.name,
    ...(template.description !== undefined && { description: template.description }),
    ...(template.locale !== undefined && { locale: template.locale }),
    subject: template.subject,
    fields: template.fields.map(serializeField),
  };
  return joinFrontmatter(stringifyYaml(frontmatter, ['fields']), template.body);
}
