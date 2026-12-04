import { useLiveQuery } from 'dexie-react-hooks';
import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { templatesRepo, useDb } from '@/db';

/** Compose without a template: choose one. */
export function TemplatePicker() {
  const { t } = useTranslation();
  const db = useDb();
  const templates = useLiveQuery(() => templatesRepo(db).list(), [db]);
  if (templates === undefined)
    return <p className="text-muted-foreground">{t('common.loading')}</p>;
  if (templates.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title={t('library.empty')}
        text={t('library.emptyText')}
        actions={
          <Button asChild>
            <Link to="/">{t('compose.backToLibrary')}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="flex flex-col divide-y rounded-xl border">
      {templates.map(({ id, template }) => (
        <li key={id}>
          <Link
            to={`/compose/${encodeURIComponent(id)}`}
            className="flex min-h-14 flex-col justify-center px-4 py-2 hover:bg-accent"
          >
            <span className="font-medium">{template.name}</span>
            {template.description && (
              <span className="text-sm text-muted-foreground">{template.description}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
