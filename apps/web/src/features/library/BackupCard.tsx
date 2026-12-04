import type { FormatIssue } from '@mailsmith/core';
import { Archive, ArchiveRestore } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FilePickerButton } from '@/components/FilePickerButton';
import { IssueList } from '@/components/IssueList';
import type { ToastMessage } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useDb } from '@/db';
import { saveFile } from '@/lib/files';

/** Export / restore everything (templates, themes, brand, drafts) as one `.zip`. */
export function BackupCard({
  notify,
}: {
  notify(text: string, tone?: ToastMessage['tone']): void;
}) {
  const { t } = useTranslation();
  const db = useDb();
  const [issues, setIssues] = useState<FormatIssue[]>([]);

  async function handleExport() {
    const { backupFile } = await import('@/db/transfer');
    const result = await saveFile(await backupFile(db));
    if (result === 'downloaded') notify(t('backup.exported'));
  }

  async function handleRestore([file]: File[]) {
    if (!file || !window.confirm(t('backup.restoreConfirm'))) return;
    const { restoreBackup } = await import('@/db/transfer');
    const result = await restoreBackup(db, file);
    if (!result.ok) {
      setIssues(result.issues);
      notify(t('backup.restoreFailed'), 'error');
      return;
    }
    setIssues([]);
    notify(t('backup.restored', { count: result.value.templates }));
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>{t('backup.title')}</CardTitle>
        <CardDescription>{t('backup.description')}</CardDescription>
      </CardHeader>
      {issues.length > 0 && (
        <div>
          <IssueList title={t('backup.invalid')} groups={[{ issues }]} />
        </div>
      )}
      <CardFooter className="flex-wrap gap-2">
        <Button variant="outline" onClick={() => void handleExport()}>
          <Archive aria-hidden />
          {t('backup.export')}
        </Button>
        <FilePickerButton
          variant="outline"
          accept=".zip,application/zip"
          label={t('backup.restoreFile')}
          onFiles={(files) => void handleRestore(files)}
        >
          <ArchiveRestore aria-hidden />
          {t('backup.restore')}
        </FilePickerButton>
      </CardFooter>
    </Card>
  );
}
