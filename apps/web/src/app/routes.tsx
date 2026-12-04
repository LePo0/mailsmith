import type { RouteObject } from 'react-router';
import { BrandPage } from '@/features/brand/BrandPage';
import { ComposePage } from '@/features/compose/ComposePage';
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
      { path: 'compose/:templateId?', element: <ComposePage /> },
      { path: 'editor/:templateId?', element: <EditorPage /> },
      { path: 'brand', element: <BrandPage /> },
      { path: 'themes', element: <ThemesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
