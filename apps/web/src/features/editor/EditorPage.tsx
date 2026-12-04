import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { templatesRepo, useDb } from '@/db';
import { createTemplate } from './newTemplate';
import { TemplateEditor } from './TemplateEditor';

export function EditorPage() {
  const { t } = useTranslation();
  const db = useDb();
  const navigate = useNavigate();
  const { templateId } = useParams();
  // `null` = not found, `undefined` = still loading.
  const record = useLiveQuery(
    async () => (templateId ? ((await templatesRepo(db).get(templateId)) ?? null) : null),
    [db, templateId],
  );
  const templates = useLiveQuery(() => templatesRepo(db).list(), [db]);

  async function handleNew() {
    const id = await createTemplate(db, {
      name: t('editor.newTemplateName'),
      greeting: t('editor.newTemplateGreeting'),
    });
    void navigate(`/editor/${encodeURIComponent(id)}`);
  }

  if (!templateId) {
    return (
      <>
        <PageHeader
          title={t('editor.title')}
          description={t('editor.pickTemplate')}
          actions={
            <Button onClick={() => void handleNew()}>
              <Plus aria-hidden />
              {t('library.new')}
            </Button>
          }
        />
        <ul className="flex flex-col gap-2">
          {templates?.map(({ id, template }) => (
            <li key={id}>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link to={`/editor/${encodeURIComponent(id)}`}>{template.name}</Link>
              </Button>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (record === undefined) return <p className="text-muted-foreground">{t('common.loading')}</p>;
  if (record === null) {
    return (
      <>
        <PageHeader title={t('editor.title')} description={t('compose.templateNotFound')} />
        <Button asChild variant="outline">
          <Link to="/">{t('compose.backToLibrary')}</Link>
        </Button>
      </>
    );
  }
  return <TemplateEditor key={record.id} id={record.id} saved={record.template} />;
}
