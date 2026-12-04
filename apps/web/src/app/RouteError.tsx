import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';

/**
 * Shown inside the layout when a page fails (render error, or a lazy page that
 * cannot load, e.g. offline after an update). Navigation stays usable.
 */
export function RouteError() {
  const { t } = useTranslation();
  const error = useRouteError();
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error);
  return (
    <div role="alert" className="flex flex-col gap-4">
      <PageHeader title={t('error.title')} description={t('error.description')} />
      <p className="flex items-start gap-2 rounded-md border bg-muted/50 p-3 font-mono text-sm break-words">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
        {detail}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.location.reload()}>{t('error.reload')}</Button>
        <Button asChild variant="outline">
          <Link to="/">{t('compose.backToLibrary')}</Link>
        </Button>
      </div>
    </div>
  );
}
