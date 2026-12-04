import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { templatesRepo, useDb } from '@/db';

export function LibraryPage() {
  const { t } = useTranslation();
  const db = useDb();
  const templates = useLiveQuery(() => templatesRepo(db).list(), [db]);

  return (
    <>
      <PageHeader title={t('library.title')} description={t('library.description')} />
      {templates === undefined ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : templates.length === 0 ? (
        <p className="text-muted-foreground">{t('library.empty')}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map(({ id, template, builtIn }) => (
            <li key={id}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>{template.name}</CardTitle>
                  {template.description && (
                    <CardDescription>{template.description}</CardDescription>
                  )}
                  <CardDescription>
                    {t('library.fieldCount', { count: template.fields.length })}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="mt-auto justify-between">
                  {builtIn ? <Badge>{t('common.builtIn')}</Badge> : <span />}
                  <Button asChild size="sm">
                    <Link to={`/compose/${encodeURIComponent(id)}`}>{t('library.use')}</Link>
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
