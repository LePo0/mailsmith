import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { themesRepo, useDb } from '@/db';

export function ThemesPage() {
  const { t } = useTranslation();
  const db = useDb();
  const themes = useLiveQuery(() => themesRepo(db).list(), [db]);

  return (
    <>
      <PageHeader title={t('themes.title')} description={t('themes.description')} />
      {themes === undefined ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : themes.length === 0 ? (
        <p className="text-muted-foreground">{t('themes.empty')}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {themes.map(({ id, theme, builtIn }) => (
            <li key={id}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>{theme.name}</CardTitle>
                  {theme.description && <CardDescription>{theme.description}</CardDescription>}
                </CardHeader>
                {builtIn && <Badge>{t('common.builtIn')}</Badge>}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
