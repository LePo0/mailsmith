import {
  formatIssue,
  render,
  validateValues,
  type RenderedEmail,
  type Template,
  type Values,
  DEFAULT_THEME,
} from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy, Mail, RotateCcw, Share2, Type } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { BrandSelect } from '@/components/BrandSelect';
import { EmailWidthControl } from '@/components/EmailWidthControl';
import { ThemeSelect } from '@/components/ThemeSelect';
import { Toast } from '@/components/Toast';
import { ariaShortcut, SHORTCUTS, shortcutLabel, useShortcut } from '@/hooks/useShortcut';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/button';
import { templatesRepo, useBrands, useDb, useEmailWidth, useThemes } from '@/db';
import { ComposeForm } from './ComposeForm';
import { EmailPreview } from './EmailPreview';
import { fieldInputId } from './fields';
import { canShareText, copyEmail, copyText, mailtoUrl, shareEmail } from './output';
import { TemplatePicker } from './TemplatePicker';
import { useDraftValues } from './useDraftValues';

/** Field id of a value issue path: "projects[0].name" → "projects". */
const issueFieldId = (path: string) => path.split(/[.[]/)[0] ?? path;

/** Focuses a field's input, or the first input of a field group (repeat). */
function focusField(inputId: string) {
  const element = document.getElementById(inputId);
  const target =
    element instanceof HTMLFieldSetElement
      ? element.querySelector<HTMLElement>('input, textarea, select')
      : element;
  target?.focus();
}

export function ComposePage() {
  const { t } = useTranslation();
  const db = useDb();
  const { templateId } = useParams();
  // `null` = not found, `undefined` = still loading.
  const record = useLiveQuery(
    async () => (templateId ? ((await templatesRepo(db).get(templateId)) ?? null) : null),
    [db, templateId],
  );

  if (!templateId) {
    return (
      <>
        <PageHeader title={t('compose.title')} description={t('compose.pickTemplate')} />
        <TemplatePicker />
      </>
    );
  }
  if (record === undefined) return <p className="text-muted-foreground">{t('common.loading')}</p>;
  if (record === null) {
    return (
      <>
        <PageHeader title={t('compose.title')} description={t('compose.templateNotFound')} />
        <Button asChild variant="outline">
          <Link to="/">{t('compose.backToLibrary')}</Link>
        </Button>
      </>
    );
  }
  return <Composer key={record.id} templateId={record.id} template={record.template} />;
}

function Composer({ templateId, template }: { templateId: string; template: Template }) {
  const { t } = useTranslation();
  const db = useDb();
  const { values, setValue, reset } = useDraftValues(db, templateId);
  const themeSelection = useThemes(db, DEFAULT_THEME);
  const { theme } = themeSelection;
  const brandSelection = useBrands(db);
  const { brand } = brandSelection;
  const widthSelection = useEmailWidth(db);
  const maxWidth = widthSelection.value?.width;
  const [showErrors, setShowErrors] = useState(false);
  const { toast, notify, clear: clearToast } = useToast();

  const deferredValues = useDeferredValue(values);
  const preview = useMemo(
    () =>
      deferredValues && brand
        ? render(template, deferredValues, theme, brand, { partial: true, maxWidth })
        : undefined,
    [template, deferredValues, theme, brand, maxWidth],
  );

  const errors = useMemo(() => {
    if (!showErrors || !values) return {};
    const result = validateValues(template, values);
    if (result.ok) return {};
    return Object.fromEntries(
      result.issues.map((issue) => {
        const id = issueFieldId(issue.path);
        // "projects[0].name": a required sub-field of a repeat item.
        return [id, id === issue.path ? t('compose.required') : t('compose.itemsIncomplete')];
      }),
    );
  }, [showErrors, values, template, t]);

  // Shortcuts press the toolbar buttons: same code path as a click.
  const copyButton = useRef<HTMLButtonElement>(null);
  const copyTextButton = useRef<HTMLButtonElement>(null);
  useShortcut(SHORTCUTS.copy, () => copyButton.current?.click());
  useShortcut(SHORTCUTS.copyText, () => copyTextButton.current?.click());

  if (!values || !brand) return <p className="text-muted-foreground">{t('common.loading')}</p>;

  /** Full render with required checks; on failure, shows field errors. */
  const finalEmail = (current: Values): RenderedEmail | null => {
    const result = render(template, current, theme, brand, { maxWidth });
    if (result.ok) return result.value;
    setShowErrors(true);
    notify(t('compose.fixErrors'), 'error');
    const first = template.fields.find((field) =>
      result.issues.some((issue) => issueFieldId(issue.path) === field.id),
    );
    if (first) focusField(fieldInputId(first));
    return null;
  };

  const handleCopy = async () => {
    const email = finalEmail(values);
    if (!email) return;
    const result = await copyEmail(email);
    if (result === 'rich') notify(t('compose.copied'));
    else if (result === 'text') notify(t('compose.copiedAsText'));
    else notify(t('compose.copyFailed'), 'error');
  };

  const handleCopyText = async () => {
    const email = finalEmail(values);
    if (!email) return;
    if (await copyText(email.text)) notify(t('compose.textCopied'));
    else notify(t('compose.copyFailed'), 'error');
  };

  const handleCopySubject = async () => {
    if (!preview?.ok) return;
    if (await copyText(preview.value.subject)) notify(t('compose.subjectCopied'));
    else notify(t('compose.copyFailed'), 'error');
  };

  const handleShare = async () => {
    const email = finalEmail(values);
    if (!email) return;
    if ((await shareEmail(email)) === 'failed') notify(t('compose.shareFailed'), 'error');
  };

  const handleMailto = () => {
    const email = finalEmail(values);
    if (email) window.location.href = mailtoUrl(email);
  };

  const handleReset = async () => {
    if (!window.confirm(t('compose.resetConfirm'))) return;
    setShowErrors(false);
    await reset();
  };

  const shareSupported = canShareText();
  const subject = preview?.ok ? preview.value.subject : '';

  return (
    <div className="pb-20 md:pb-0">
      <PageHeader title={template.name} description={template.description} />
      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        <section aria-labelledby="compose-form-title" className="flex flex-col gap-4">
          <h2 id="compose-form-title" className="text-lg font-semibold">
            {t('compose.fields')}
          </h2>
          <ComposeForm
            fields={template.fields}
            values={values}
            errors={errors}
            onChange={setValue}
          />
          <Button variant="ghost" className="self-start" onClick={() => void handleReset()}>
            <RotateCcw aria-hidden />
            {t('compose.reset')}
          </Button>
        </section>

        <section
          aria-labelledby="compose-preview-title"
          className="flex flex-col gap-4 md:sticky md:top-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="compose-preview-title" className="text-lg font-semibold">
              {t('compose.preview')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <BrandSelect selection={brandSelection} />
              <ThemeSelect selection={themeSelection} />
            </div>
          </div>
          <EmailWidthControl selection={widthSelection} />

          {/* Desktop toolbar; on mobile the main actions live in the bottom bar. */}
          <div className="hidden flex-wrap gap-2 md:flex">
            <Button
              ref={copyButton}
              onClick={() => void handleCopy()}
              title={t('shortcuts.copy', { keys: shortcutLabel(SHORTCUTS.copy) })}
              aria-keyshortcuts={ariaShortcut(SHORTCUTS.copy)}
            >
              <Copy aria-hidden />
              {t('compose.copy')}
            </Button>
            <Button
              ref={copyTextButton}
              variant="outline"
              onClick={() => void handleCopyText()}
              title={t('shortcuts.copyText', { keys: shortcutLabel(SHORTCUTS.copyText) })}
              aria-keyshortcuts={ariaShortcut(SHORTCUTS.copyText)}
            >
              <Type aria-hidden />
              {t('compose.copyText')}
            </Button>
            <Button variant="outline" onClick={handleMailto}>
              <Mail aria-hidden />
              {t('compose.email')}
            </Button>
            {shareSupported && (
              <Button variant="outline" onClick={() => void handleShare()}>
                <Share2 aria-hidden />
                {t('compose.share')}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-md border px-3 py-2">
            <span className="text-sm text-muted-foreground">{t('compose.subject')}</span>
            <span
              className="min-w-0 flex-1 truncate text-sm font-medium"
              data-testid="compose-subject"
            >
              {subject}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('compose.copySubject')}
              title={t('compose.copySubject')}
              disabled={!subject}
              onClick={() => void handleCopySubject()}
            >
              <Copy aria-hidden />
            </Button>
          </div>

          {preview === undefined ? (
            <p className="text-muted-foreground">{t('common.loading')}</p>
          ) : preview.ok ? (
            <EmailPreview html={preview.value.html} title={t('compose.previewFrameTitle')} />
          ) : (
            <div role="alert" className="rounded-md border border-destructive/40 p-3 text-sm">
              <p className="font-medium text-destructive">{t('compose.templateErrors')}</p>
              <ul className="mt-2 list-disc pl-5">
                {preview.issues.map((issue) => (
                  <li key={formatIssue(issue)}>{formatIssue(issue)}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Secondary actions on mobile. */}
          <div className="flex flex-wrap gap-2 md:hidden">
            <Button variant="outline" onClick={() => void handleCopyText()}>
              <Type aria-hidden />
              {t('compose.copyText')}
            </Button>
            <Button variant="outline" onClick={handleMailto}>
              <Mail aria-hidden />
              {t('compose.email')}
            </Button>
          </div>
        </section>
      </div>

      {/* Mobile sticky action bar, just above the bottom navigation. */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 flex gap-2 border-t bg-background/95 p-2 backdrop-blur md:hidden">
        <Button className="flex-1" onClick={() => void handleCopy()}>
          <Copy aria-hidden />
          {t('compose.copy')}
        </Button>
        {shareSupported ? (
          <Button variant="secondary" className="flex-1" onClick={() => void handleShare()}>
            <Share2 aria-hidden />
            {t('compose.share')}
          </Button>
        ) : (
          <Button variant="secondary" className="flex-1" onClick={() => void handleCopyText()}>
            <Type aria-hidden />
            {t('compose.copyText')}
          </Button>
        )}
      </div>

      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}
