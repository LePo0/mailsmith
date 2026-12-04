import {
  installPromptStore,
  isIos,
  isStandalone,
  listenForInstallPrompt,
  type BeforeInstallPromptEvent,
} from './install';

describe('install prompt', () => {
  it('keeps the event, prompts once, and forgets it', async () => {
    const target = new EventTarget() as Window;
    listenForInstallPrompt(target);
    const listener = vi.fn();
    const unsubscribe = installPromptStore.subscribe(listener);

    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(async () => {}),
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    }) as BeforeInstallPromptEvent;
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(installPromptStore.getSnapshot()).toBe(event);

    expect(await installPromptStore.prompt()).toBe(true);
    expect(event.prompt).toHaveBeenCalledOnce();
    expect(installPromptStore.getSnapshot()).toBeNull();
    expect(await installPromptStore.prompt()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});

describe('platform detection', () => {
  it('detects iPhone, iPad and iPadOS desktop mode', () => {
    expect(
      isIos({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', maxTouchPoints: 5 }),
    ).toBe(true);
    expect(
      isIos({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', maxTouchPoints: 5 }),
    ).toBe(true);
    expect(
      isIos({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', maxTouchPoints: 0 }),
    ).toBe(false);
    expect(
      isIos({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 7)', maxTouchPoints: 5 }),
    ).toBe(false);
  });

  it('detects standalone mode', () => {
    const win = (standalone: boolean, displayMode: boolean) =>
      ({
        navigator: { standalone },
        matchMedia: () => ({ matches: displayMode }),
      }) as unknown as Window;
    expect(isStandalone(win(true, false))).toBe(true);
    expect(isStandalone(win(false, true))).toBe(true);
    expect(isStandalone(win(false, false))).toBe(false);
  });
});
