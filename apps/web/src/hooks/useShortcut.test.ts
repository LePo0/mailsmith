import { ariaShortcut, matchesShortcut, SHORTCUTS, shortcutLabel } from './useShortcut';

const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('shortcuts', () => {
  it('matches Ctrl or Cmd, and Shift exactly', () => {
    expect(matchesShortcut(key({ key: 'Enter', ctrlKey: true }), SHORTCUTS.copy)).toBe(true);
    expect(matchesShortcut(key({ key: 'Enter', metaKey: true }), SHORTCUTS.copy)).toBe(true);
    expect(matchesShortcut(key({ key: 'Enter' }), SHORTCUTS.copy)).toBe(false);
    expect(
      matchesShortcut(key({ key: 'Enter', ctrlKey: true, shiftKey: true }), SHORTCUTS.copy),
    ).toBe(false);
    expect(
      matchesShortcut(key({ key: 'Enter', ctrlKey: true, shiftKey: true }), SHORTCUTS.copyText),
    ).toBe(true);
    expect(matchesShortcut(key({ key: 'S', metaKey: true }), SHORTCUTS.save)).toBe(true);
  });

  it('labels per platform', () => {
    expect(shortcutLabel(SHORTCUTS.copy, true)).toBe('⌘↵');
    expect(shortcutLabel(SHORTCUTS.copyText, false)).toBe('Ctrl+Shift+Enter');
    expect(shortcutLabel(SHORTCUTS.save, false)).toBe('Ctrl+S');
    expect(ariaShortcut(SHORTCUTS.copyText)).toBe('Control+Shift+Enter Meta+Shift+Enter');
  });
});
