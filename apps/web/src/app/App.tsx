import { useState } from 'react';
import { createHashRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { DbProvider, type MailsmithDb } from '@/db';
import { routes } from './routes';

/**
 * Hash routing: works on static hosting (GitHub Pages) and offline in the PWA
 * without server-side rewrites.
 */
export function App({ db }: { db: MailsmithDb }) {
  const [router] = useState(() => createHashRouter(routes));
  return (
    <DbProvider db={db}>
      <RouterProvider router={router} />
    </DbProvider>
  );
}
