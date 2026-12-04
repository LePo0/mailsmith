import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NAV_ITEMS } from './navigation';

/**
 * Mobile first: top bar + fixed bottom navigation.
 * From `md:` up: left sidebar with the same sections.
 */
export function AppLayout() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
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
      <main className="flex-1 px-4 pt-6 pb-28 md:px-8 md:pb-8">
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
