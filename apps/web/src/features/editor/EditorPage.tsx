import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/PageHeader';

/** Placeholder until Step 5. */
export function EditorPage() {
  const { t } = useTranslation();
  return <PageHeader title={t('editor.title')} description={t('common.comingSoon')} />;
}
