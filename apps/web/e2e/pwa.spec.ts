import { expect, openApp, test } from './fixtures';

test.describe('PWA', () => {
  test.skip(({ isMobile }) => isMobile, 'same service worker on every viewport');

  test('has an installable manifest', async ({ page, request }) => {
    await openApp(page);
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = (await (await request.get(href!)).json()) as {
      display: string;
      icons: { sizes: string; purpose?: string }[];
    };
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    );
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });

  test('works offline once loaded, lazy pages included', async ({ page, context }) => {
    await openApp(page);
    await expect(page.getByRole('heading', { name: 'Weekly client report' })).toBeVisible();
    // Wait for the service worker to precache everything and control the page.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Weekly client report' })).toBeVisible();
    for (const [path, heading] of [
      ['compose/builtin%3Aweekly-report', 'Weekly client report'],
      ['editor/builtin%3Aweekly-report', 'Weekly client report'],
      ['brand', 'Brand'],
      ['themes', 'Themes'],
    ] as const) {
      await openApp(page, path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    }
  });
});
