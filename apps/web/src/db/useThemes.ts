import type { Theme } from '@mailsmith/core';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import type { MailsmithDb, ThemeRecord } from './database';
import { preferencesRepo } from './preferences';
import { themesRepo } from './repositories';
import { BUILT_IN_THEME_IDS } from './builtins';

export interface ThemeSelection {
  /** `undefined` while loading. */
  themes: ThemeRecord[] | undefined;
  selectedId: string | undefined;
  /** Selected theme, else the built-in minimal theme, else the first one, else `fallback`. */
  theme: Theme;
  select(id: string): Promise<void>;
}

/**
 * Themes and the user's selected theme (shared by Compose, Editor, Brand and Themes).
 * `fallback` is core's `DEFAULT_THEME`, passed in by the (lazy) pages so the main
 * bundle does not parse it.
 */
export function useThemes(db: MailsmithDb, fallback: Theme): ThemeSelection {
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
  return { themes, selectedId: record?.id, theme: record?.theme ?? fallback, select };
}
