import { render, type Brand, type Template, type Theme } from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { useDeferredValue, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { IssueList } from '@/components/IssueList';
import { BUILT_IN_TEMPLATE_IDS, draftsRepo, templatesRepo, useDb } from '@/db';
import { EmailPreview } from '@/features/compose/EmailPreview';
import { sampleValues } from '@/features/editor/fieldRows';

/** Used when the library is empty. */
const FALLBACK_TEMPLATE: Template = {
  formatVersion: 1,
  name: 'Sample',
  subject: 'Sample',
  fields: [{ id: 'items', type: 'list' }],
  body: 'Hello,\n\n**Highlights**\n{{field "items"}}\n\n[A link](https://example.com)\n',
};

/**
 * A sample email (built-in report, filled with its saved values, else sample
 * values) rendered with the given theme and brand.
 */
export function ThemePreview({ theme, brand }: { theme: Theme; brand: Brand }) {
  const { t } = useTranslation();
  const db = useDb();
  const sample = useLiveQuery(async () => {
    const record =
      (await templatesRepo(db).get(BUILT_IN_TEMPLATE_IDS.weeklyReport)) ??
      (await templatesRepo(db).list())[0];
    const template = record?.template ?? FALLBACK_TEMPLATE;
    const draft = record ? await draftsRepo(db).get(record.id) : undefined;
    return { template, values: { ...sampleValues(template), ...draft } };
  }, [db]);
  const deferredBrand = useDeferredValue(brand);
  const preview = useMemo(
    () =>
      sample && render(sample.template, sample.values, theme, deferredBrand, { partial: true }),
    [sample, theme, deferredBrand],
  );

  if (!preview) return null;
  if (!preview.ok) {
    return <IssueList title={t('editor.previewErrors')} groups={[{ issues: preview.issues }]} />;
  }
  return <EmailPreview html={preview.value.html} title={t('compose.previewFrameTitle')} />;
}
