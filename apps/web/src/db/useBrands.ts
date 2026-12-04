import type { Brand } from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import type { BrandRecord, MailsmithDb } from './database';
import { preferencesRepo } from './preferences';
import { brandsRepo } from './repositories';

export interface BrandSelection {
  /** `undefined` while loading. */
  brands: BrandRecord[] | undefined;
  selectedId: string | undefined;
  /** Selected brand, else the first one, else an empty brand (theme defaults). */
  brand: Brand | undefined;
  select(id: string): Promise<void>;
}

/** Brands and the selected one (shared by Compose, Editor, Brand and Themes). */
export function useBrands(db: MailsmithDb): BrandSelection {
  const brands = useLiveQuery(() => brandsRepo(db).list(), [db]);
  const preferred = useLiveQuery(
    async () => (await preferencesRepo(db).getBrandId()) ?? null,
    [db],
  );
  const loading = brands === undefined || preferred === undefined;
  const record = brands?.find((r) => r.id === preferred) ?? brands?.[0];
  const select = useCallback(
    (id: string) =>
      preferencesRepo(db)
        .setBrandId(id)
        .then(() => {}),
    [db],
  );
  return {
    brands,
    selectedId: record?.id,
    brand: loading ? undefined : (record?.brand ?? {}),
    select,
  };
}
