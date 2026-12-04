import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { ThemeSelection } from '@/db';

/** Picks the theme used by previews and copies (saved as a preference). */
export function ThemeSelect({ selection }: { selection: ThemeSelection }) {
  const { t } = useTranslation();
  const id = useId();
  const { themes, selectedId, select } = selection;
  if (!themes || themes.length < 2) return null;
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="shrink-0">
        {t('themes.picker')}
      </Label>
      <NativeSelect
        id={id}
        value={selectedId}
        onChange={(event) => void select(event.target.value)}
        className="md:w-auto"
      >
        {themes.map(({ id: themeId, theme }) => (
          <option key={themeId} value={themeId}>
            {theme.name}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
