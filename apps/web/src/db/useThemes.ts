import { DEFAULT_THEME, type Theme } from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import type { MailsmithDb, ThemeRecord } from './database';
import { preferencesRepo } from './preferences';
import { themesRepo } from './repositories';
import { BUILT_IN_THEME_IDS } from './seed';

export interface ThemeSelection {
  /** `undefined` while loading. */
  themes: ThemeRecord[] | undefined;
  selectedId: string | undefined;
  /** Selected theme, else the built-in minimal theme, else the first one, else the core default. */
  theme: Theme;
  select(id: string): Promise<void>;
}

/** Themes and the user's selected theme (shared by Compose, Editor, Brand and Themes). */
export function useThemes(db: MailsmithDb): ThemeSelection {
  const themes = useLiveQuery(() => themesRepo(db).list(), [db]);
  const preferred = useLiveQuery(() => preferencesRepo(db).getThemeId(), [db]);
  const record =
    themes?.find((r) => r.id === preferred) ??
    themes?.find((r) => r.id === BUILT_IN_THEME_IDS.minimal) ??
    themes?.[0];
  const select = useCallback(
    (id: string) =>
      preferencesRepo(db)
        .setThemeId(id)
        .then(() => {}),
    [db],
  );
  return { themes, selectedId: record?.id, theme: record?.theme ?? DEFAULT_THEME, select };
}
