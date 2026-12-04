import { DEFAULT_THEME } from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Download, FileUp, LayoutTemplate, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/EmptyState';
import { FilePickerButton } from '@/components/FilePickerButton';
import { IssueList } from '@/components/IssueList';
import { PageHeader } from '@/components/PageHeader';
import { Toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { brandRepo, themesRepo, useDb, useThemes } from '@/db';
import { importThemeFiles, themeFile, type ImportReport } from '@/db/transfer';
import { useToast } from '@/hooks/useToast';
import { saveFile } from '@/lib/files';
import { ThemePreview } from './ThemePreview';

export function ThemesPage() {
  const { t } = useTranslation();
  const db = useDb();
  const selection = useThemes(db, DEFAULT_THEME);
  const { themes, selectedId, select } = selection;
  const brand = useLiveQuery(() => brandRepo(db).get(), [db]);
  const { toast, notify, clear } = useToast();
  const [failed, setFailed] = useState<ImportReport['failed']>([]);

  async function handleImport(files: File[]) {
    const report = await importThemeFiles(db, files);
    setFailed(report.failed);
    if (report.imported.length > 0) {
      notify(t('themes.imported', { count: report.imported.length }));
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(t('themes.deleteConfirm', { name }))) return;
    await themesRepo(db).remove(id);
  }

  return (
    <>
      <PageHeader
        title={t('themes.title')}
        description={t('themes.description')}
        actions={
          <FilePickerButton
            variant="outline"
            accept=".md,text/markdown"
            multiple
            label={t('themes.importFiles')}
            onFiles={(files) => void handleImport(files)}
          >
            <FileUp aria-hidden />
            {t('themes.import')}
          </FilePickerButton>
        }
      />
      {failed.length > 0 && (
        <div className="mb-6">
          <IssueList
            title={t('library.importFailed', { count: failed.length })}
            groups={failed.map(({ fileName, issues }) => ({ name: fileName, issues }))}
          />
        </div>
      )}
      {themes === undefined ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : themes.length === 0 ? (
        <EmptyState icon={LayoutTemplate} title={t('themes.empty')} text={t('themes.emptyText')} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <ul className="flex flex-col gap-4">
            {themes.map(({ id, theme, builtIn }) => {
              const selected = id === selectedId;
              return (
                <li key={id}>
                  <Card
                    className={selected ? 'border-primary' : undefined}
                    aria-current={selected ? 'true' : undefined}
                  >
                    <CardHeader>
                      <CardTitle>{theme.name}</CardTitle>
                      {theme.description && <CardDescription>{theme.description}</CardDescription>}
                    </CardHeader>
                    <CardFooter className="flex-wrap justify-between gap-2">
                      <div className="flex gap-2">
                        {builtIn && <Badge>{t('common.builtIn')}</Badge>}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t('themes.exportOne', { name: theme.name })}
                          title={t('themes.export')}
                          onClick={() => void saveFile(themeFile(theme))}
                        >
                          <Download aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t('themes.deleteOne', { name: theme.name })}
                          title={t('editor.delete')}
                          onClick={() => void handleDelete(id, theme.name)}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                        {selected ? (
                          <Badge className="h-11 gap-1 px-3 md:h-8">
                            <Check aria-hidden className="size-4" />
                            {t('themes.selected')}
                          </Badge>
                        ) : (
                          <Button size="sm" onClick={() => void select(id)}>
                            <span aria-hidden>{t('themes.use')}</span>
                            <span className="sr-only">
                              {t('themes.useOne', { name: theme.name })}
                            </span>
                          </Button>
                        )}
                      </div>
                    </CardFooter>
                  </Card>
                </li>
              );
            })}
          </ul>
          <section
            aria-labelledby="themes-preview"
            className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6"
          >
            <h2 id="themes-preview" className="text-lg font-semibold">
              {t('themes.previewOf', { name: selection.theme.name })}
            </h2>
            {brand && <ThemePreview theme={selection.theme} brand={brand} />}
          </section>
        </div>
      )}
      <Toast message={toast} onDone={clear} />
    </>
  );
}
