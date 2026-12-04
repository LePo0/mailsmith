import type { Template } from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileText, FileUp, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { IssueList } from '@/components/IssueList';
import { EmptyState } from '@/components/EmptyState';
import { FilePickerButton } from '@/components/FilePickerButton';
import { PageHeader } from '@/components/PageHeader';
import { Toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { templatesRepo, useDb } from '@/db';
import type { ImportReport } from '@/db/transfer';
import { createTemplate } from '@/features/editor/newTemplate';
import { useToast } from '@/hooks/useToast';
import { saveFile } from '@/lib/files';
import { BackupCard } from './BackupCard';

async function exportTemplate(template: Template) {
  const { templateFile } = await import('@/db/transfer');
  await saveFile(templateFile(template));
}

export function LibraryPage() {
  const { t } = useTranslation();
  const db = useDb();
  const navigate = useNavigate();
  const templates = useLiveQuery(() => templatesRepo(db).list(), [db]);
  const { toast, notify, clear } = useToast();
  const [failed, setFailed] = useState<ImportReport['failed']>([]);

  async function handleNew() {
    const id = await createTemplate(db, {
      name: t('editor.newTemplateName'),
      greeting: t('editor.newTemplateGreeting'),
    });
    void navigate(`/editor/${encodeURIComponent(id)}`);
  }

  async function handleImport(files: File[]) {
    // Loaded on demand: keeps the format/security checks out of the main bundle.
    const { importTemplateFiles } = await import('@/db/transfer');
    const report = await importTemplateFiles(db, files);
    setFailed(report.failed);
    if (report.imported.length > 0) {
      notify(t('library.imported', { count: report.imported.length }));
    }
  }

  return (
    <>
      <PageHeader
        title={t('library.title')}
        description={t('library.description')}
        actions={
          <>
            <Button onClick={() => void handleNew()}>
              <Plus aria-hidden />
              {t('library.new')}
            </Button>
            <FilePickerButton
              variant="outline"
              accept=".md,text/markdown"
              multiple
              label={t('library.importFiles')}
              onFiles={(files) => void handleImport(files)}
            >
              <FileUp aria-hidden />
              {t('library.import')}
            </FilePickerButton>
          </>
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
      {templates === undefined ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : templates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('library.empty')}
          text={t('library.emptyText')}
          actions={
            <Button onClick={() => void handleNew()}>
              <Plus aria-hidden />
              {t('library.new')}
            </Button>
          }
        />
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
                <CardFooter className="mt-auto flex-wrap justify-between gap-2">
                  {builtIn ? <Badge>{t('common.builtIn')}</Badge> : <span />}
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('library.exportOne', { name: template.name })}
                      title={t('library.export')}
                      onClick={() => void exportTemplate(template)}
                    >
                      <Download aria-hidden />
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link
                        to={`/editor/${encodeURIComponent(id)}`}
                        aria-label={t('library.editOne', { name: template.name })}
                      >
                        <Pencil aria-hidden />
                        {t('library.edit')}
                      </Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link
                        to={`/compose/${encodeURIComponent(id)}`}
                        aria-label={t('library.useOne', { name: template.name })}
                      >
                        {t('library.use')}
                      </Link>
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <BackupCard notify={notify} />
      <Toast message={toast} onDone={clear} />
    </>
  );
}
