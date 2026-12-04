import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { BUILT_IN_TEMPLATE_IDS, DbProvider, seedDatabase } from '@/db';
import { createTestDatabase } from '@/test/db';
import { routes } from './routes';

async function renderApp(path = '/') {
  const db = createTestDatabase();
  await seedDatabase(db);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <DbProvider db={db}>
      <RouterProvider router={router} />
    </DbProvider>,
  );
  return { db, router };
}

describe('App shell', () => {
  it('lists the seeded template from IndexedDB', async () => {
    await renderApp('/');
    expect(
      await screen.findByRole('heading', { name: 'Weekly client report' }),
    ).toBeInTheDocument();
    expect(screen.getByText('5 fields')).toBeInTheDocument();
    expect(screen.getByText('Built-in')).toBeInTheDocument();
  });

  it('switches between English and French', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await screen.findByRole('heading', { name: 'Templates' });

    const [switcher] = screen.getAllByRole('group', { name: 'Language' });
    await user.click(within(switcher!).getByRole('button', { name: 'fr' }));

    expect(await screen.findByRole('heading', { name: 'Modèles' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Bibliothèque' }).length).toBeGreaterThan(0);
    expect(screen.getByText('5 champs')).toBeInTheDocument();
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
    await user.click(await screen.findByRole('link', { name: 'Use' }));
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

  it('lists the built-in theme', async () => {
    await renderApp('/themes');
    expect(await screen.findByRole('heading', { name: 'Default' })).toBeInTheDocument();
  });
});
