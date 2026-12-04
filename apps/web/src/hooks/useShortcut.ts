import { useEffect, useRef } from 'react';

export interface Shortcut {
  key: string;
  /** Ctrl on Windows/Linux, ⌘ on Apple devices (either is accepted). */
  mod: true;
  shift?: boolean;
}

export const SHORTCUTS = {
  copy: { key: 'Enter', mod: true },
  copyText: { key: 'Enter', mod: true, shift: true },
  save: { key: 's', mod: true },
} as const satisfies Record<string, Shortcut>;

export function isApple(nav: Pick<Navigator, 'userAgent'> = navigator): boolean {
  return /Mac|iPhone|iPad|iPod/.test(nav.userAgent);
}

export function matchesShortcut(event: KeyboardEvent, shortcut: Shortcut): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    event.shiftKey === (shortcut.shift ?? false) &&
    !event.altKey &&
    event.key.toLowerCase() === shortcut.key.toLowerCase()
  );
}

/** Human label, e.g. "⌘⇧↵" on Apple devices and "Ctrl+Shift+Enter" elsewhere. */
export function shortcutLabel(shortcut: Shortcut, apple = isApple()): string {
  const key = shortcut.key.length === 1 ? shortcut.key.toUpperCase() : shortcut.key;
  if (apple) return `⌘${shortcut.shift ? '⇧' : ''}${key === 'Enter' ? '↵' : key}`;
  return ['Ctrl', shortcut.shift && 'Shift', key].filter(Boolean).join('+');
}

/** `aria-keyshortcuts` value (both modifiers, so it is right on every platform). */
export function ariaShortcut(shortcut: Shortcut): string {
  const parts = (mod: string) =>
    [mod, shortcut.shift && 'Shift', shortcut.key].filter(Boolean).join('+');
  return `${parts('Control')} ${parts('Meta')}`;
}

/** Runs `handler` on the shortcut anywhere on the page (default browser action prevented). */
export function useShortcut(shortcut: Shortcut, handler: () => void, enabled = true): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !matchesShortcut(event, shortcut)) return;
      event.preventDefault();
      latest.current();
    };
    // Capture: runs before editors (CodeMirror) handle the key.
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [shortcut, enabled]);
}
