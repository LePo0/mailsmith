import { DEFAULT_THEME } from '@mailsmith/core';
import type { Brand } from '@mailsmith/core';
import { Copy, ImageUp, Plus, RotateCcw, Trash2, TriangleAlert, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FilePickerButton } from '@/components/FilePickerButton';
import { PageHeader } from '@/components/PageHeader';
import { ThemeSelect } from '@/components/ThemeSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import {
  brandsRepo,
  useBrands,
  useDb,
  useThemes,
  type BrandRecord,
  type BrandSelection,
  type MailsmithDb,
} from '@/db';
import { useBrandName } from '@/hooks/useBrandName';
import { ThemePreview } from '@/features/themes/ThemePreview';
import {
  fromForm,
  isEmbeddedImage,
  readLogoFile,
  toForm,
  WEB_SAFE_FONTS,
  type BrandForm,
  type BrandKey,
  type LogoFileError,
} from './brandForm';

export const BRAND_AUTOSAVE_DELAY_MS = 400;

interface FormState {
  form: BrandForm;
  /** Last valid brand: drives the preview while a field is being fixed. */
  valid: Brand;
  dirty: boolean;
}

/** Loads one brand, then autosaves valid changes (debounced). */
function useBrandForm(db: MailsmithDb, id: string) {
  const [state, setState] = useState<FormState>();
  const pending = useRef<Brand | null>(null);

  useEffect(() => {
    let cancelled = false;
    void brandsRepo(db)
      .get(id)
      .then((record) => {
        const brand = record?.brand ?? {};
        if (!cancelled) setState({ form: toForm(brand), valid: brand, dirty: false });
      });
    return () => {
      cancelled = true;
    };
  }, [db, id]);

  const parsed = useMemo(() => (state ? fromForm(state.form) : undefined), [state]);

  useEffect(() => {
    if (!state?.dirty || !parsed?.ok) return;
    pending.current = parsed.brand;
    const handle = setTimeout(() => {
      pending.current = null;
      void brandsRepo(db).save(id, parsed.brand);
    }, BRAND_AUTOSAVE_DELAY_MS);
    return () => clearTimeout(handle);
  }, [db, id, state?.dirty, parsed]);

  // Flush a pending save when leaving the page.
  useEffect(
    () => () => {
      if (pending.current) void brandsRepo(db).save(id, pending.current);
    },
    [db, id],
  );

  const set = (key: BrandKey, value: string) =>
    setState((prev) => {
      if (!prev) return prev;
      const form = { ...prev.form, [key]: value };
      const next = fromForm(form);
      return { form, valid: next.ok ? next.brand : prev.valid, dirty: true };
    });
  return { form: state?.form, valid: state?.valid ?? {}, parsed, set };
}

export function BrandPage() {
  const { t } = useTranslation();
  const db = useDb();
  const selection = useBrands(db);
  const { brands, selectedId } = selection;
  const empty = brands?.length === 0;

  // Fresh install: the first brand is created on first visit.
  useEffect(() => {
    if (empty) void brandsRepo(db).create('');
  }, [db, empty]);

  const record = brands?.find((r) => r.id === selectedId);
  return (
    <>
      <PageHeader title={t('brand.title')} description={t('brand.description')} />
      {record && brands ? (
        <div className="flex flex-col gap-8">
          <BrandManager selection={selection} record={record} />
          <BrandEditor key={record.id} record={record} />
        </div>
      ) : (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      )}
    </>
  );
}

/** Brand picker, plus new / duplicate / delete. */
function BrandManager({ selection, record }: { selection: BrandSelection; record: BrandRecord }) {
  const { t } = useTranslation();
  const db = useDb();
  const brandName = useBrandName();
  const brands = selection.brands ?? [];
  const name = brandName(record);

  async function add(newName: string, brand = {}) {
    const id = await brandsRepo(db).create(newName, brand);
    await selection.select(id);
  }

  async function remove() {
    if (!window.confirm(t('brand.deleteConfirm', { name }))) return;
    await brandsRepo(db).remove(record.id);
    const next = brands.find((r) => r.id !== record.id);
    if (next) await selection.select(next.id);
  }

  return (
    <section aria-labelledby="brand-list" className="flex flex-col gap-3">
      <h2 id="brand-list" className="sr-only">
        {t('brand.brands')}
      </h2>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-48 flex-1 flex-col gap-1.5 sm:flex-none">
          <Label htmlFor="brand-picker">{t('brand.picker')}</Label>
          <NativeSelect
            id="brand-picker"
            value={record.id}
            onChange={(event) => void selection.select(event.target.value)}
            className="sm:w-64"
          >
            {brands.map((r) => (
              <option key={r.id} value={r.id}>
                {brandName(r)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <Button
          variant="outline"
          onClick={() => void add(t('brand.newName', { count: brands.length + 1 }))}
        >
          <Plus aria-hidden />
          {t('brand.new')}
        </Button>
        <Button
          variant="outline"
          aria-label={t('brand.duplicateOne', { name })}
          onClick={() => void add(t('editor.copyName', { name }), record.brand)}
        >
          <Copy aria-hidden />
          {t('brand.duplicate')}
        </Button>
        <Button
          variant="outline"
          aria-label={t('brand.deleteOne', { name })}
          disabled={brands.length < 2}
          onClick={() => void remove()}
        >
          <Trash2 aria-hidden />
          {t('brand.delete')}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('brand.brandsHint')}</p>
    </section>
  );
}

function BrandEditor({ record }: { record: BrandRecord }) {
  const { t } = useTranslation();
  const db = useDb();
  const themeSelection = useThemes(db, DEFAULT_THEME);
  const { form, valid, parsed, set } = useBrandForm(db, record.id);
  const [name, setName] = useState(record.name ?? '');

  if (!form || !parsed) return <p className="text-muted-foreground">{t('common.loading')}</p>;
  const invalid = new Set(parsed.ok ? [] : parsed.invalid);
  const tokens = themeSelection.theme.tokens;
  const themeDefault = (key: BrandKey) => tokens[key]?.default;

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <form
          noValidate
          onSubmit={(event) => event.preventDefault()}
          className="flex min-w-0 flex-col gap-6"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="brand-name">{t('brand.name')}</Label>
            <Input
              id="brand-name"
              value={name}
              placeholder={t('brand.defaultName')}
              onChange={(event) => {
                setName(event.target.value);
                void brandsRepo(db).rename(record.id, event.target.value);
              }}
            />
          </div>
          <ColorField
            label={t('brand.primary')}
            value={form.primary}
            fallback={themeDefault('primary') ?? '#1f2937'}
            invalid={invalid.has('primary')}
            onChange={(value) => set('primary', value)}
          />
          <ColorField
            label={t('brand.accent')}
            value={form.accent}
            fallback={themeDefault('accent') ?? '#2563eb'}
            invalid={invalid.has('accent')}
            onChange={(value) => set('accent', value)}
          />
          <LogoField
            value={form.logo}
            invalid={invalid.has('logo')}
            onChange={(value) => set('logo', value)}
          />
          <FontField
            value={form.font}
            invalid={invalid.has('font')}
            onChange={(value) => set('font', value)}
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="brand-signature">{t('brand.signature')}</Label>
            <Textarea
              id="brand-signature"
              aria-describedby="brand-signature-hint"
              value={form.signature}
              onChange={(event) => set('signature', event.target.value)}
            />
            <p id="brand-signature-hint" className="text-sm text-muted-foreground">
              {t('brand.signatureHint')}
            </p>
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {parsed.ok ? t('brand.savedLocally') : t('brand.notSaved')}
          </p>
        </form>

        <section
          aria-labelledby="brand-preview"
          className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="brand-preview" className="text-lg font-semibold">
              {t('compose.preview')}
            </h2>
            <ThemeSelect selection={themeSelection} />
          </div>
          <ThemePreview theme={themeSelection.theme} brand={valid} />
        </section>
      </div>
    </>
  );
}

function FieldError({ id, show, text }: { id: string; show: boolean; text: string }) {
  if (!show) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {text}
    </p>
  );
}

function ColorField({
  label,
  value,
  fallback,
  invalid,
  onChange,
}: {
  label: string;
  value: string;
  fallback: string;
  invalid: boolean;
  onChange(value: string): void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const pickerValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={t('brand.pickColor', { name: label })}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1 md:h-9"
          value={pickerValue}
          onChange={(event) => onChange(event.target.value)}
        />
        <Input
          id={id}
          value={value}
          placeholder={t('brand.themeDefault', { value: fallback })}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          autoCapitalize="off"
          spellCheck={false}
          className="font-mono"
          onChange={(event) => onChange(event.target.value)}
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('brand.reset', { name: label })}
            title={t('brand.useThemeDefault')}
            onClick={() => onChange('')}
          >
            <RotateCcw aria-hidden />
          </Button>
        )}
      </div>
      <FieldError id={`${id}-error`} show={invalid} text={t('brand.invalidColor')} />
    </div>
  );
}

function LogoField({
  value,
  invalid,
  onChange,
}: {
  value: string;
  invalid: boolean;
  onChange(value: string): void;
}) {
  const { t } = useTranslation();
  const [fileError, setFileError] = useState<LogoFileError | null>(null);
  const embedded = isEmbeddedImage(value);

  async function handleFile([file]: File[]) {
    if (!file) return;
    const result = await readLogoFile(file);
    if (!result.ok) return setFileError(result.error);
    setFileError(null);
    onChange(result.dataUri);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="brand-logo">{t('brand.logo')}</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id="brand-logo"
          className="min-w-0 flex-1 basis-56"
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={embedded ? t('brand.uploadedLogo') : value}
          readOnly={embedded}
          aria-invalid={invalid}
          aria-describedby="brand-logo-hint"
          onChange={(event) => onChange(event.target.value)}
        />
        <FilePickerButton
          variant="outline"
          accept="image/png,image/jpeg,image/gif,image/webp"
          label={t('brand.logoFile')}
          onFiles={(files) => void handleFile(files)}
        >
          <ImageUp aria-hidden />
          {t('brand.upload')}
        </FilePickerButton>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('brand.removeLogo')}
            onClick={() => {
              setFileError(null);
              onChange('');
            }}
          >
            <X aria-hidden />
          </Button>
        )}
      </div>
      <p id="brand-logo-hint" className="text-sm text-muted-foreground">
        {t('brand.logoHint')}
      </p>
      <FieldError id="brand-logo-error" show={invalid} text={t('brand.invalidLogo')} />
      {fileError && (
        <p className="text-sm text-destructive">
          {fileError === 'type' ? t('brand.logoBadType') : t('brand.logoTooLarge')}
        </p>
      )}
      {embedded && (
        <p
          role="note"
          className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('brand.embeddedWarning')}
        </p>
      )}
      {value && !invalid && (
        <img
          src={value}
          alt={t('brand.logoPreview')}
          className="mt-1 h-10 w-auto self-start rounded border object-contain p-1"
        />
      )}
    </div>
  );
}

function FontField({
  value,
  invalid,
  onChange,
}: {
  value: string;
  invalid: boolean;
  onChange(value: string): void;
}) {
  const { t } = useTranslation();
  const known = WEB_SAFE_FONTS.some((font) => font.stack === value);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="brand-font">{t('brand.font')}</Label>
      <NativeSelect
        id="brand-font"
        value={value}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
        style={value ? { fontFamily: value } : undefined}
      >
        <option value="">{t('brand.fontThemeDefault')}</option>
        {WEB_SAFE_FONTS.map((font) => (
          <option key={font.stack} value={font.stack} style={{ fontFamily: font.stack }}>
            {font.label}
          </option>
        ))}
        {value && !known && <option value={value}>{value}</option>}
      </NativeSelect>
      <FieldError id="brand-font-error" show={invalid} text={t('brand.invalidFont')} />
    </div>
  );
}
