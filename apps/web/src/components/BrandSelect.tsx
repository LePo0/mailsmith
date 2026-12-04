import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { BrandSelection } from '@/db';
import { useBrandName } from '@/hooks/useBrandName';

/** Picks the brand used by previews and copies (saved as a preference). */
export function BrandSelect({ selection }: { selection: BrandSelection }) {
  const { t } = useTranslation();
  const id = useId();
  const brandName = useBrandName();
  const { brands, selectedId, select } = selection;
  if (!brands || brands.length < 2) return null;
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="shrink-0">
        {t('brand.picker')}
      </Label>
      <NativeSelect
        id={id}
        value={selectedId}
        onChange={(event) => void select(event.target.value)}
        className="md:w-auto"
      >
        {brands.map((record) => (
          <option key={record.id} value={record.id}>
            {brandName(record)}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
