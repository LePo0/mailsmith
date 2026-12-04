import { useTranslation } from 'react-i18next';
import type { BrandRecord } from '@/db';

/** "My brand" for the unnamed first brand of older versions. */
export function useBrandName() {
  const { t } = useTranslation();
  return (record: Pick<BrandRecord, 'name'>) => record.name?.trim() || t('brand.defaultName');
}
