import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import type { EmailWidthSelection } from '@/db';

export const WIDTH_MIN = 400;
export const WIDTH_MAX = 1000;
export const WIDTH_STEP = 50;
/** The slider position past WIDTH_MAX: no cap. */
const FULL = WIDTH_MAX + WIDTH_STEP;

/** Slider for the max width of the copied email, from WIDTH_MIN px to full width. */
export function EmailWidthControl({ selection }: { selection: EmailWidthSelection }) {
  const { t } = useTranslation();
  const id = useId();
  const saved = selection.value?.width;
  // Set on change, so the thumb follows the finger without waiting for IndexedDB.
  const [moved, setMoved] = useState<number>();
  const position = moved ?? saved ?? FULL;
  if (!selection.value) return null;

  const label =
    position >= FULL ? t('compose.widthFull') : t('compose.widthPx', { value: position });
  return (
    <div className="flex w-full items-center gap-3 sm:w-auto">
      <Label htmlFor={id} className="shrink-0">
        {t('compose.width')}
      </Label>
      <input
        id={id}
        type="range"
        min={WIDTH_MIN}
        max={FULL}
        step={WIDTH_STEP}
        value={position}
        aria-valuetext={label}
        onChange={(event) => {
          const next = Number(event.target.value);
          setMoved(next);
          void selection.setWidth(next >= FULL ? undefined : next);
        }}
        className="h-11 min-w-0 flex-1 accent-primary sm:w-40 sm:flex-none"
      />
      {/* Not an <output>: its live region would announce every step (aria-valuetext does). */}
      <span aria-hidden className="w-28 shrink-0 text-sm text-muted-foreground tabular-nums">
        {label}
      </span>
    </div>
  );
}
