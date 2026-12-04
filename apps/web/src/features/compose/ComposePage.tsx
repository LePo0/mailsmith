import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { templatesRepo, useDb } from '@/db';

/** Placeholder until Step 4 (form, preview, copy). */
export function ComposePage() {
  const { t } = useTranslation();
  const db = useDb();
  const { templateId } = useParams();
  // `null` = not found, `undefined` = still loading.
  const record = useLiveQuery(
    async () => (templateId ? ((await templatesRepo(db).get(templateId)) ?? null) : null),
    [db, templateId],
  );

  const backToLibrary = (
    <Button asChild variant="outline">
      <Link to="/">{t('compose.backToLibrary')}</Link>
    </Button>
  );

  if (!templateId) {
    return (
      <>
        <PageHeader title={t('compose.title')} description={t('compose.pickTemplate')} />
        {backToLibrary}
      </>
    );
  }
  if (record === undefined) return <p className="text-muted-foreground">{t('common.loading')}</p>;
  if (record === null) {
    return (
      <>
        <PageHeader title={t('compose.title')} description={t('compose.templateNotFound')} />
        {backToLibrary}
      </>
    );
  }
  return <PageHeader title={record.template.name} description={t('common.comingSoon')} />;
}
