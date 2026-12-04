import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BUILT_IN_TEMPLATE_IDS } from '@/db';
import { renderApp } from '@/test/renderApp';

describe('App shell', () => {
  it('lists the seeded template from IndexedDB', async () => {
    await renderApp('/');
    expect(
      await screen.findByRole('heading', { name: 'Weekly client report' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Meeting follow-up' })).toBeInTheDocument();
    expect(screen.getAllByText('6 fields')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Project status' })).toBeInTheDocument();
    expect(screen.getByText('4 fields')).toBeInTheDocument();
    expect(screen.getAllByText('Built-in')).toHaveLength(3);
  });

  it('switches between English and French', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await screen.findByRole('heading', { name: 'Templates' });

    const [switcher] = screen.getAllByRole('group', { name: 'Language' });
    await user.click(within(switcher!).getByRole('button', { name: 'fr' }));

    expect(await screen.findByRole('heading', { name: 'Modèles' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Bibliothèque' }).length).toBeGreaterThan(0);
    expect(screen.getAllByText('6 champs')).toHaveLength(2);
    expect(document.documentElement.lang).toBe('fr');
    for (const group of screen.getAllByRole('group', { name: 'Langue' })) {
      expect(within(group).getByRole('button', { name: 'fr' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(within(group).getByRole('button', { name: 'en' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
    expect(localStorage.getItem('mailsmith.language')).toBe('fr');

    const [switcherFr] = screen.getAllByRole('group', { name: 'Langue' });
    await user.click(within(switcherFr!).getByRole('button', { name: 'en' }));
    expect(await screen.findByRole('heading', { name: 'Templates' })).toBeInTheDocument();
  });

  it('has the five main sections in both navigations (sidebar + bottom bar)', async () => {
    await renderApp('/');
    const navs = screen.getAllByRole('navigation', { name: 'Main navigation' });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      expect(
        within(nav)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual(['Library', 'Compose', 'Editor', 'Brand', 'Themes']);
    }
  });

  it('opens a template in Compose from the library', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/');
    const card = (await screen.findByRole('heading', { name: 'Weekly client report' })).closest(
      'li',
    )!;
    await user.click(within(card).getByRole('link', { name: 'Use Weekly client report' }));
    // Compose is lazy-loaded: navigation completes once its module is loaded.
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `/compose/${encodeURIComponent(BUILT_IN_TEMPLATE_IDS.weeklyReport)}`,
      ),
    );
    expect(
      await screen.findByRole('heading', { name: 'Weekly client report' }),
    ).toBeInTheDocument();
  });

  it('handles unknown templates and routes', async () => {
    await renderApp('/compose/nope');
    expect(await screen.findByText('This template does not exist anymore.')).toBeInTheDocument();
  });

  it('shows a not-found page', async () => {
    await renderApp('/nowhere');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('lists the built-in themes', async () => {
    await renderApp('/themes');
    expect(await screen.findByRole('heading', { name: 'Minimal' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Header banner' })).toBeInTheDocument();
  });

  it('shows an empty state with an action when there are no templates', async () => {
    await renderApp('/', { setup: (db) => db.templates.clear() });
    expect(await screen.findByRole('heading', { name: 'No templates yet.' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'New template' })).toHaveLength(2);
  });

  it('keeps the navigation when a page fails, with a way to recover', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await renderApp('/', {
      setup: async (db) => {
        // A failing read makes the library page throw.
        vi.spyOn(db.templates, 'toArray').mockRejectedValue(new Error('IndexedDB is unavailable'));
      },
    });
    expect(
      await screen.findByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(screen.getByText('IndexedDB is unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload the app' })).toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Main navigation' })).toHaveLength(2);
  });

  it('moves focus to the page heading after navigation, and has a skip link', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await screen.findByRole('heading', { name: 'Templates' });
    const [nav] = screen.getAllByRole('navigation', { name: 'Main navigation' });
    await user.click(within(nav!).getByRole('link', { name: 'Themes' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Themes' })).toHaveFocus(),
    );
    await user.click(screen.getByRole('link', { name: 'Skip to content' }));
    expect(document.getElementById('main')).toHaveFocus();
  });
});
