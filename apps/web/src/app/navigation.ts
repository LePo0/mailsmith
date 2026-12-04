import { FilePen, LayoutTemplate, Library, Palette, Send } from 'lucide-react';

/** Main sections, shared by the desktop sidebar and the mobile bottom bar. */
export const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.library', icon: Library, end: true },
  { to: '/compose', labelKey: 'nav.compose', icon: Send, end: false },
  { to: '/editor', labelKey: 'nav.editor', icon: FilePen, end: false },
  { to: '/brand', labelKey: 'nav.brand', icon: Palette, end: false },
  { to: '/themes', labelKey: 'nav.themes', icon: LayoutTemplate, end: false },
] as const;
