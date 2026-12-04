import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/PageHeader';

/** Placeholder until Step 6. */
export function BrandPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('brand.title')} description={t('brand.description')} />
      <p className="text-muted-foreground">{t('common.comingSoon')}</p>
    </>
  );
}
