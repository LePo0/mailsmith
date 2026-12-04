import {
  checkFieldTypes,
  render,
  validateTemplate,
  type FormatIssue,
  type Template,
  DEFAULT_LOCALE,
  DEFAULT_THEME,
} from '@mailsmith/core';
import { Copy, Download, Save, Trash2 } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker, useNavigate } from 'react-router';
import { IssueList } from '@/components/IssueList';
import { PageHeader } from '@/components/PageHeader';
import { BrandSelect } from '@/components/BrandSelect';
import { ThemeSelect } from '@/components/ThemeSelect';
import { Toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { templatesRepo, useBrands, useDb, useThemes } from '@/db';
import { templateFile } from '@/db/transfer';
import { EmailPreview } from '@/features/compose/EmailPreview';
import { ariaShortcut, SHORTCUTS, shortcutLabel, useShortcut } from '@/hooks/useShortcut';
import { useToast } from '@/hooks/useToast';
import { saveFile } from '@/lib/files';
import { CodeEditor } from './CodeEditor';
import { cleanField, sampleValues, toRows, type FieldRow } from './fieldRows';
import { FieldListEditor } from './FieldListEditor';
import { duplicateTemplate } from './newTemplate';

interface Meta {
  name: string;
  description: string;
  /** "" = default locale. */
  locale: string;
  subject: string;
  body: string;
}

function toTemplate(
  meta: Meta,
  rows: readonly FieldRow[],
  formatVersion: Template['formatVersion'],
) {
  const template: Template = {
    formatVersion,
    name: meta.name,
    subject: meta.subject,
    fields: rows.map((row) => cleanField(row.field)),
    body: meta.body,
  };
  if (meta.description.trim()) template.description = meta.description;
  if (meta.locale) template.locale = meta.locale;
  return template;
}

/** Key-order-independent comparison (records read back from IndexedDB use schema order). */
function canonical(template: Template): string {
  return JSON.stringify([
    template.formatVersion,
    template.name,
    template.description?.trim() ? template.description : '',
    template.locale ?? '',
    template.subject,
    template.fields.map(cleanField),
    template.body,
  ]);
}

function check(template: Template): FormatIssue[] {
  const result = validateTemplate(template);
  if (!result.ok) return result.issues;
  return checkFieldTypes(template);
}

/** Working copy of one template; changes are written on Save only. */
export function TemplateEditor({ id, saved }: { id: string; saved: Template }) {
  const { t } = useTranslation();
  const db = useDb();
  const navigate = useNavigate();
  const { toast, notify, clear } = useToast();
  const [meta, setMeta] = useState<Meta>(() => ({
    name: saved.name,
    description: saved.description ?? '',
    locale: saved.locale ?? '',
    subject: saved.subject,
    body: saved.body,
  }));
  const [rows, setRows] = useState(() => toRows(saved.fields));
  const [showIssues, setShowIssues] = useState(false);

  const draft = useMemo(() => toTemplate(meta, rows, saved.formatVersion), [meta, rows, saved]);
  const issues = useMemo(() => check(draft), [draft]);
  const dirty = canonical(draft) !== canonical(saved);
  const leaving = useRef(false);

  // Unsaved changes: confirm before leaving the page (in-app or browser navigation).
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !leaving.current && dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(t('editor.leaveConfirm'))) blocker.proceed();
    else blocker.reset();
  }, [blocker, t]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const themeSelection = useThemes(db, DEFAULT_THEME);
  const { theme } = themeSelection;
  const brandSelection = useBrands(db);
  const { brand } = brandSelection;
  const deferredDraft = useDeferredValue(draft);
  const preview = useMemo(
    () =>
      brand
        ? render(deferredDraft, sampleValues(deferredDraft), theme, brand, {
            partial: true,
          })
        : undefined,
    [deferredDraft, theme, brand],
  );

  /** Returns the draft if valid; otherwise shows its issues. */
  function validDraft(): Template | null {
    if (issues.length === 0) return draft;
    setShowIssues(true);
    notify(t('editor.fixErrors'), 'error');
    return null;
  }

  async function handleSave() {
    const template = validDraft();
    if (!template) return;
    // Once edited, a built-in template is the user's own: it is not re-seeded or reset.
    await templatesRepo(db).save(template, { id, builtIn: false });
    setShowIssues(false);
    notify(t('editor.saved'));
  }

  async function handleExport() {
    const template = validDraft();
    if (template) await saveFile(templateFile(template));
  }

  async function handleDuplicate() {
    const copyId = await duplicateTemplate(db, saved, t('editor.copyName', { name: saved.name }));
    void navigate(`/editor/${encodeURIComponent(copyId)}`);
  }

  async function handleDelete() {
    if (!window.confirm(t('editor.deleteConfirm', { name: saved.name }))) return;
    await templatesRepo(db).remove(id);
    leaving.current = true;
    void navigate('/', { replace: true });
  }

  // Ctrl/⌘+S saves (and never opens the browser's "Save page" dialog here).
  useShortcut(SHORTCUTS.save, () => {
    if (dirty) void handleSave();
  });

  const setMetaField = (key: keyof Meta) => (value: string) =>
    setMeta((current) => ({ ...current, [key]: value }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={saved.name}
        description={dirty ? t('editor.unsaved') : t('editor.description')}
        actions={
          <>
            <Button
              onClick={() => void handleSave()}
              disabled={!dirty}
              title={t('shortcuts.save', { keys: shortcutLabel(SHORTCUTS.save) })}
              aria-keyshortcuts={ariaShortcut(SHORTCUTS.save)}
            >
              <Save aria-hidden />
              {t('editor.save')}
            </Button>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download aria-hidden />
              {t('library.export')}
            </Button>
            <Button variant="outline" onClick={() => void handleDuplicate()}>
              <Copy aria-hidden />
              {t('editor.duplicate')}
            </Button>
            <Button variant="outline" onClick={() => void handleDelete()}>
              <Trash2 aria-hidden />
              {t('editor.delete')}
            </Button>
          </>
        }
      />

      {showIssues && issues.length > 0 && (
        <IssueList title={t('compose.templateErrors')} groups={[{ issues }]} />
      )}

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="editor-details" className="flex flex-col gap-4">
            <h2 id="editor-details" className="text-lg font-semibold">
              {t('editor.details')}
            </h2>
            <TextInput
              id="template-name"
              label={t('editor.name')}
              value={meta.name}
              onChange={setMetaField('name')}
            />
            <TextInput
              id="template-description"
              label={t('editor.descriptionLabel')}
              value={meta.description}
              onChange={setMetaField('description')}
            />
            <LocaleSelect value={meta.locale} onChange={setMetaField('locale')} />
            <TextInput
              id="template-subject"
              label={t('editor.subject', { tag: '{{name}}' })}
              value={meta.subject}
              onChange={setMetaField('subject')}
              mono
            />
          </section>

          <section aria-labelledby="editor-fields" className="flex flex-col gap-4">
            <h2 id="editor-fields" className="text-lg font-semibold">
              {t('compose.fields')}
            </h2>
            <FieldListEditor rows={rows} onChange={setRows} />
          </section>

          <section aria-labelledby="editor-body" className="flex flex-col gap-2">
            <h2 id="editor-body" className="text-lg font-semibold">
              {t('editor.body')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t('editor.bodyHint', {
                tag: '{{name}}',
                block: '{{#if name}}…{{/if}}',
                list: '{{field "items"}}',
              })}
            </p>
            <CodeEditor
              value={meta.body}
              onChange={setMetaField('body')}
              labelledBy="editor-body"
            />
          </section>
        </div>

        <section
          aria-labelledby="editor-preview"
          className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="editor-preview" className="text-lg font-semibold">
              {t('compose.preview')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <BrandSelect selection={brandSelection} />
              <ThemeSelect selection={themeSelection} />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{t('editor.previewHint')}</p>
          {preview?.ok ? (
            <>
              <div className="flex items-center gap-2 rounded-md border px-3 py-2">
                <span className="text-sm text-muted-foreground">{t('compose.subject')}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {preview.value.subject}
                </span>
              </div>
              <EmailPreview html={preview.value.html} title={t('compose.previewFrameTitle')} />
            </>
          ) : preview ? (
            <IssueList title={t('editor.previewErrors')} groups={[{ issues: preview.issues }]} />
          ) : null}
        </section>
      </div>
      <Toast message={toast} onDone={clear} />
    </div>
  );
}

function TextInput({
  id,
  label,
  value,
  onChange,
  mono = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange(value: string): void;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        className={mono ? 'font-mono' : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/** Common email languages; a template's own locale is kept even if not listed. */
const LOCALES = [
  'en-US',
  'en-GB',
  'fr-FR',
  'fr-CA',
  'de-DE',
  'es-ES',
  'it-IT',
  'nl-NL',
  'pt-BR',
  'pt-PT',
];

function LocaleSelect({ value, onChange }: { value: string; onChange(value: string): void }) {
  const { t, i18n } = useTranslation();
  const names = new Intl.DisplayNames([i18n.language], { type: 'language' });
  const name = (tag: string) => names.of(tag) ?? tag;
  const locales = value && !LOCALES.includes(value) ? [value, ...LOCALES] : LOCALES;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="template-locale">{t('editor.locale')}</Label>
      <NativeSelect
        id="template-locale"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{t('editor.localeDefault', { name: name(DEFAULT_LOCALE) })}</option>
        {locales.map((tag) => (
          <option key={tag} value={tag}>
            {name(tag)}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
