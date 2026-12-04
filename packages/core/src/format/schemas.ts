import { z } from 'zod';

export const TEMPLATE_FORMAT_VERSION = 1;
export const THEME_FORMAT_VERSION = 1;

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const identifier = z
  .string()
  .regex(IDENTIFIER, 'must start with a letter or "_" and contain only letters, digits and "_"');
/** Default for templates without a `locale`. */
export const DEFAULT_LOCALE = 'en-US';

function isLocale(value: string): boolean {
  try {
    return (
      Intl.getCanonicalLocales(value).length === 1 &&
      /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]+)*$/.test(value)
    );
  } catch {
    return false;
  }
}

const nonEmpty = z.string().trim().min(1, 'must not be empty');
const hexColor = z.string().regex(HEX_COLOR, 'must be a hex color such as "#1a73e8"');
const imageSource = z
  .string()
  .regex(
    /^(?:https:\/\/|data:image\/)[^\s"'<>]*$/,
    'must be an https:// URL or a data:image/ URI, without spaces or quotes',
  );
/**
 * CSS font stack. Only single quotes, so the value is safe both inside a
 * double-quoted `style="..."` attribute and inside a `<style>` block.
 */
const fontStack = z
  .string()
  .regex(
    /^[A-Za-z0-9 ,'-]+$/,
    'must be a font list such as "Georgia, \'Times New Roman\', serif" (single quotes only)',
  );

/** Value checks per theme token type (`text` is free text, HTML-escaped when rendered). */
export const TOKEN_VALUE_SCHEMAS = {
  color: hexColor,
  image: imageSource,
  font: fontStack,
  text: z.string(),
} as const;

// ---------------------------------------------------------------------------
// Template
// ---------------------------------------------------------------------------

/** One field of a template's form. */
export interface Field {
  id: string;
  /** Field type name, resolved against the field registry when rendering. */
  type: string;
  label?: string;
  optional?: boolean;
  /** Choices of a `select` field. */
  options?: string[];
  /** Fields of each item of a `repeat` field (one level, no nested repeats). */
  fields?: Field[];
}

export const FieldSchema: z.ZodType<Field> = z.strictObject({
  id: identifier,
  type: z.string().regex(/^[a-z][a-z0-9-]*$/, 'must be a lowercase type name such as "text"'),
  label: nonEmpty.optional(),
  optional: z.boolean().optional(),
  options: z.array(nonEmpty).min(1, 'must list at least one option').optional(),
  fields: z.lazy(() => fieldList.min(1, 'must list at least one field')).optional(),
});

const fieldList = z.array(FieldSchema).superRefine((fields, ctx) => {
  const seen = new Set<string>();
  fields.forEach((field, index) => {
    if (seen.has(field.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [index, 'id'],
        message: `"${field.id}" is already used by another field`,
      });
    }
    seen.add(field.id);
  });
});

/** Everything stored in a template's YAML frontmatter. */
export const TemplateFrontmatterSchema = z.strictObject({
  formatVersion: z.literal(TEMPLATE_FORMAT_VERSION),
  name: nonEmpty,
  description: z.string().optional(),
  /** Language of the email (BCP 47, e.g. "fr-FR"), used to format dates and numbers. */
  locale: z
    .string()
    .refine(isLocale, 'must be a language tag such as "en-US" or "fr-FR"')
    .optional(),
  /** Handlebars string, may reference field ids. */
  subject: z.string(),
  fields: fieldList.default([]),
});
export type TemplateFrontmatter = z.infer<typeof TemplateFrontmatterSchema>;

export const TemplateSchema = TemplateFrontmatterSchema.extend({
  /** Markdown + Handlebars body. */
  body: z.string(),
});
export type Template = z.infer<typeof TemplateSchema>;

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

export const TOKEN_TYPES = ['color', 'image', 'font', 'text'] as const;
export type TokenType = (typeof TOKEN_TYPES)[number];

export const ThemeTokenSchema = z
  .strictObject({
    type: z.enum(TOKEN_TYPES),
    label: nonEmpty.optional(),
    /** Used when the brand does not provide a value. */
    default: z.string().optional(),
  })
  .superRefine((token, ctx) => {
    if (token.default === undefined) return;
    const result = TOKEN_VALUE_SCHEMAS[token.type].safeParse(token.default);
    if (!result.success) {
      ctx.addIssue({
        code: 'custom',
        path: ['default'],
        message: result.error.issues[0]?.message ?? 'is invalid',
      });
    }
  });
export type ThemeToken = z.infer<typeof ThemeTokenSchema>;

/** Everything stored in a theme's YAML frontmatter. */
export const ThemeFrontmatterSchema = z.strictObject({
  formatVersion: z.literal(THEME_FORMAT_VERSION),
  name: nonEmpty,
  description: z.string().optional(),
  /** Brand tokens the layout uses, referenced as `{{brand.<name>}}`. */
  tokens: z.record(identifier, ThemeTokenSchema).default({}),
});
export type ThemeFrontmatter = z.infer<typeof ThemeFrontmatterSchema>;

export const ThemeSchema = ThemeFrontmatterSchema.extend({
  /** Email HTML layout (table-based), with a `{{{content}}}` slot. */
  body: z.string(),
});
export type Theme = z.infer<typeof ThemeSchema>;

// ---------------------------------------------------------------------------
// Brand (local only, never shared)
// ---------------------------------------------------------------------------

export const BrandSchema = z.strictObject({
  primary: hexColor.optional(),
  accent: hexColor.optional(),
  /** Public https URL preferred: data URIs are stripped by Gmail on paste. */
  logo: imageSource.optional(),
  /** CSS font stack with web-safe fallbacks. */
  font: fontStack.optional(),
  /** Markdown signature, appended to the email body. */
  signature: z.string().optional(),
});
export type Brand = z.infer<typeof BrandSchema>;
