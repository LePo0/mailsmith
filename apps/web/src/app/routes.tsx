import type { RouteObject } from 'react-router';
import { LibraryPage } from '@/features/library/LibraryPage';
import { AppLayout } from './AppLayout';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';

/** Shared by the hash router (app) and memory routers (tests). */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    // Shown while a lazy page loads on first navigation (e.g. opening #/brand directly).
    hydrateFallbackElement: <span className="sr-only" aria-busy="true" />,
    children: [
      {
        // Pathless wrapper: a failing page shows RouteError inside the layout.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <LibraryPage /> },
          {
            path: 'compose/:templateId?',
            // Lazy: keeps the render pipeline (Handlebars, marked, juice, DOMPurify) out of the main bundle.
            lazy: async () => ({
              Component: (await import('@/features/compose/ComposePage')).ComposePage,
            }),
          },
          {
            path: 'editor/:templateId?',
            // Lazy: CodeMirror and the render pipeline load only when editing.
            lazy: async () => ({
              Component: (await import('@/features/editor/EditorPage')).EditorPage,
            }),
          },
          {
            path: 'brand',
            lazy: async () => ({
              Component: (await import('@/features/brand/BrandPage')).BrandPage,
            }),
          },
          {
            path: 'themes',
            lazy: async () => ({
              Component: (await import('@/features/themes/ThemesPage')).ThemesPage,
            }),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
