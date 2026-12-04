import { useTranslation } from 'react-i18next';
import { changeLanguage, LANGUAGES } from '@/i18n';
import { cn } from '@/lib/utils';

/** Two-button EN / FR toggle. Touch targets are 44px on mobile. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className={cn('inline-flex rounded-md border p-0.5', className)}
    >
      {LANGUAGES.map((language) => {
        const active = i18n.resolvedLanguage === language;
        return (
          <button
            key={language}
            type="button"
            lang={language}
            aria-pressed={active}
            title={t(`language.${language}`)}
            onClick={() => void changeLanguage(language)}
            className={cn(
              'h-11 min-w-11 rounded-sm px-2 text-xs font-semibold uppercase transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:h-8 md:min-w-9',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent',
            )}
          >
            {language}
          </button>
        );
      })}
    </div>
  );
}
