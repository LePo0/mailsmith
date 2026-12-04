import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';
import { InstallBanner } from '@/components/InstallBanner';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NAV_ITEMS } from './navigation';

/**
 * Mobile first: top bar + fixed bottom navigation.
 * From `md:` up: left sidebar with the same sections.
 */
export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // After in-app navigation, move focus to the new page's heading so screen
  // readers announce it (the initial load keeps the browser's default focus).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = main.current?.querySelector<HTMLElement>('h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault(); // Hash routing: do not navigate, just move focus.
          main.current?.focus();
        }}
        className="sr-only z-50 rounded-md bg-background px-4 py-2 shadow focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('nav.skipToContent')}
      </a>
      <header className="flex h-14 items-center justify-between border-b px-4 md:hidden">
        <span className="font-semibold">{t('app.name')}</span>
        <LanguageSwitcher />
      </header>

      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:gap-6 md:border-r md:p-4">
        <div>
          <p className="text-lg font-semibold">{t('app.name')}</p>
          <p className="text-sm text-muted-foreground">{t('app.tagline')}</p>
        </div>
        <nav aria-label={t('nav.label')} className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent',
                  isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
                )
              }
            >
              <Icon className="size-4" aria-hidden />
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>
        <LanguageSwitcher className="mt-auto self-start" />
      </aside>

      {/* Bottom padding keeps content clear of the fixed mobile nav. */}
      <main
        ref={main}
        id="main"
        tabIndex={-1}
        className="flex-1 px-4 pt-6 pb-28 outline-none md:px-8 md:pb-8"
      >
        <InstallBanner />
        <Outlet />
      </main>

      <nav
        aria-label={t('nav.label')}
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium',
                isActive ? 'text-foreground' : 'text-muted-foreground',
              )
            }
          >
            <Icon className="size-5" aria-hidden />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
