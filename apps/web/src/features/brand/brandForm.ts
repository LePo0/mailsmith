import { BrandSchema, type Brand } from '@mailsmith/core';

export const BRAND_KEYS = ['primary', 'accent', 'logo', 'font', 'signature'] as const;
export type BrandKey = (typeof BRAND_KEYS)[number];

/** Form state: every brand value as a string, `''` meaning "use the theme default". */
export type BrandForm = Record<BrandKey, string>;

export function toForm(brand: Brand): BrandForm {
  return {
    primary: brand.primary ?? '',
    accent: brand.accent ?? '',
    logo: brand.logo ?? '',
    font: brand.font ?? '',
    signature: brand.signature ?? '',
  };
}

/** Validates the form. Empty values are left out (the theme default applies). */
export function fromForm(
  form: BrandForm,
): { ok: true; brand: Brand } | { ok: false; invalid: BrandKey[] } {
  const candidate = Object.fromEntries(
    BRAND_KEYS.flatMap((key) => {
      const value = key === 'signature' ? form[key] : form[key].trim();
      return value.trim() === '' ? [] : [[key, value]];
    }),
  );
  const result = BrandSchema.safeParse(candidate);
  if (result.success) return { ok: true, brand: result.data };
  const invalid = new Set(result.error.issues.map((issue) => issue.path[0] as BrandKey));
  return { ok: false, invalid: BRAND_KEYS.filter((key) => invalid.has(key)) };
}

/** Web-safe font stacks (available on Windows, macOS, iOS and Android mail apps). */
export const WEB_SAFE_FONTS = [
  { label: 'Arial', stack: 'Arial, Helvetica, sans-serif' },
  { label: 'Helvetica', stack: 'Helvetica, Arial, sans-serif' },
  { label: 'Verdana', stack: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', stack: 'Tahoma, Verdana, sans-serif' },
  { label: 'Trebuchet MS', stack: "'Trebuchet MS', Helvetica, sans-serif" },
  { label: 'Georgia', stack: 'Georgia, serif' },
  { label: 'Times New Roman', stack: "'Times New Roman', Times, serif" },
  { label: 'Courier New', stack: "'Courier New', Courier, monospace" },
] as const;

export const LOGO_MAX_BYTES = 200 * 1024;
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export function isEmbeddedImage(logo: string): boolean {
  return logo.trim().startsWith('data:');
}

export type LogoFileError = 'type' | 'size';

/** Reads an uploaded logo as a data URI, after type and size checks. */
export async function readLogoFile(
  file: File,
): Promise<{ ok: true; dataUri: string } | { ok: false; error: LogoFileError }> {
  if (!LOGO_TYPES.includes(file.type)) return { ok: false, error: 'type' };
  if (file.size > LOGO_MAX_BYTES) return { ok: false, error: 'size' };
  const dataUri = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(file);
  });
  return { ok: true, dataUri };
}
