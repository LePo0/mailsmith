/**
 * App installation helpers.
 * - Chromium (Android, desktop) fires `beforeinstallprompt`: we keep the event
 *   and show our own "Install" button.
 * - iOS has no prompt: users must tap Share → "Add to Home Screen", so we explain it.
 */

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

/** Call once at startup: the event can fire before React renders. */
export function listenForInstallPrompt(target: Window = window): void {
  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // Keep the mini-infobar away; we show our own button.
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  target.addEventListener('appinstalled', () => {
    deferred = null;
    emit();
  });
}

export const installPromptStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => deferred,
  /** Shows the browser's install dialog. Returns whether the user accepted. */
  async prompt(): Promise<boolean> {
    const event = deferred;
    if (!event) return false;
    deferred = null; // A prompt event can only be used once.
    emit();
    await event.prompt();
    return (await event.userChoice).outcome === 'accepted';
  },
};

/** Running as an installed app (home screen / desktop window). */
export function isStandalone(win: Window = window): boolean {
  const nav = win.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || win.matchMedia?.('(display-mode: standalone)').matches === true;
}

/** iPhone / iPad (iPadOS reports itself as a Mac with a touch screen). */
export function isIos(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator): boolean {
  return (
    /iPad|iPhone|iPod/.test(nav.userAgent) ||
    (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)
  );
}
