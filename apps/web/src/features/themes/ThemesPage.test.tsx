import { serializeTheme, DEFAULT_THEME } from '@mailsmith/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BUILT_IN_THEME_IDS, preferencesRepo, themesRepo } from '@/db';
import { saveFile } from '@/lib/files';
import { renderApp } from '@/test/renderApp';

vi.mock('@/lib/files', async (importOriginal) => ({
  ...(await importOriginal<typeof FilesModule>()),
  saveFile: vi.fn(async () => 'downloaded'),
}));
import type * as FilesModule from '@/lib/files';

const themeSource = (name: string, extra = '') =>
  serializeTheme({ ...DEFAULT_THEME, name, body: `${DEFAULT_THEME.body}${extra}` });

beforeEach(() => {
  vi.mocked(saveFile).mockClear();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('Themes page', () => {
  it('selects a theme for previews and copies', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/themes');
    expect(await screen.findByRole('heading', { name: 'Preview: Minimal' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Use Header banner' }));
    expect(
      await screen.findByRole('heading', { name: 'Preview: Header banner' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Use Header banner' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Use Minimal' })).toBeInTheDocument();
    expect(await preferencesRepo(db).getThemeId()).toBe(BUILT_IN_THEME_IDS.headerBanner);
  });

  it('imports safe themes and rejects unsafe ones with readable errors', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/themes');
    await user.upload(await screen.findByLabelText('Theme files to import'), [
      new File([themeSource('Corporate')], 'corporate.theme.md'),
      new File([themeSource('Evil', '<img src="https://x" onerror="steal()">')], 'evil.theme.md'),
    ]);
    expect(await screen.findByText('1 theme imported.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Corporate' })).toBeInTheDocument();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('evil.theme.md');
    expect(alert).toHaveTextContent('must not use event handler attributes');
    expect((await themesRepo(db).list()).map((r) => r.theme.name)).not.toContain('Evil');
  });

  it('exports and deletes themes', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/themes');
    await user.click(await screen.findByRole('button', { name: 'Export Minimal as .theme.md' }));
    const file = vi.mocked(saveFile).mock.calls[0]![0];
    expect(file.name).toBe('minimal.theme.md');
    expect(await file.text()).toBe(serializeTheme(DEFAULT_THEME));

    await user.click(screen.getByRole('button', { name: 'Delete Header banner' }));
    await waitFor(async () => expect(await themesRepo(db).list()).toHaveLength(1));
    const list = screen.getAllByRole('listitem');
    expect(list).toHaveLength(1);
    expect(within(list[0]!).getByRole('heading')).toHaveTextContent('Minimal');
  });
});
