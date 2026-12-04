import { Download, Share, X } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { installPromptStore, isIos, isStandalone } from '@/lib/install';

export const INSTALL_DISMISSED_KEY = 'mailsmith.installHintDismissed';

/**
 * Suggests installing the app: an Install button where the browser supports it,
 * Share → "Add to Home Screen" steps on iOS (where installing also protects the
 * data from Safari's 7-day storage eviction). Hidden once installed or dismissed.
 */
export function InstallBanner() {
  const { t } = useTranslation();
  const prompt = useSyncExternalStore(installPromptStore.subscribe, installPromptStore.getSnapshot);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(INSTALL_DISMISSED_KEY) === '1',
  );
  const [ios] = useState(() => isIos() && !isStandalone());

  if (dismissed || (!prompt && !ios)) return null;

  const dismiss = () => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    setDismissed(true);
  };

  return (
    <aside
      aria-label={t('install.label')}
      className="mb-6 flex items-start gap-3 rounded-lg border bg-muted/50 p-3 text-sm"
    >
      {prompt ? (
        <Download aria-hidden className="mt-0.5 size-5 shrink-0" />
      ) : (
        <Share aria-hidden className="mt-0.5 size-5 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="font-medium">{t('install.title')}</p>
        <p className="text-muted-foreground">
          {prompt ? t('install.text') : t('install.iosSteps')}
        </p>
        {prompt && (
          <Button size="sm" className="self-start" onClick={() => void installPromptStore.prompt()}>
            <Download aria-hidden />
            {t('install.button')}
          </Button>
        )}
      </div>
      <Button variant="ghost" size="icon" aria-label={t('install.dismiss')} onClick={dismiss}>
        <X aria-hidden />
      </Button>
    </aside>
  );
}
