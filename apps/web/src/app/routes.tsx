import type { RouteObject } from 'react-router';
import { BrandPage } from '@/features/brand/BrandPage';
import { EditorPage } from '@/features/editor/EditorPage';
import { LibraryPage } from '@/features/library/LibraryPage';
import { ThemesPage } from '@/features/themes/ThemesPage';
import { AppLayout } from './AppLayout';
import { NotFoundPage } from './NotFoundPage';

/** Shared by the hash router (app) and memory routers (tests). */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <LibraryPage /> },
      {
        path: 'compose/:templateId?',
        // Lazy: keeps the render pipeline (Handlebars, marked, juice, DOMPurify) out of the main bundle.
        lazy: async () => ({
          Component: (await import('@/features/compose/ComposePage')).ComposePage,
        }),
      },
      { path: 'editor/:templateId?', element: <EditorPage /> },
      { path: 'brand', element: <BrandPage /> },
      { path: 'themes', element: <ThemesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
