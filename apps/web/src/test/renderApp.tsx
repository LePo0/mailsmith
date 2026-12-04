import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { routes } from '@/app/routes';
import { DbProvider, type MailsmithDb } from '@/db';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase } from './db';

/** Renders the whole app (real routes) on a fresh seeded database. */
export async function renderApp(
  path = '/',
  { setup }: { setup?: (db: MailsmithDb) => Promise<unknown> } = {},
) {
  const db = createTestDatabase();
  await seedDatabase(db);
  await setup?.(db);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <DbProvider db={db}>
      <RouterProvider router={router} />
    </DbProvider>,
  );
  return { db, router };
}
