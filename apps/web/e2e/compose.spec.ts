import { expect, openApp, test, visibleButton } from './fixtures';

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
});

test('compose → copy puts rich HTML and plain text on the clipboard', async ({
  page,
  isMobile,
}) => {
  await openApp(page);
  await page.getByRole('link', { name: 'Use Weekly client report' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Weekly client report' })).toBeVisible();

  await page.getByLabel('Client name').fill('ACME & Sons');
  await page.getByLabel('Project').fill('Website');
  await page.getByLabel('Week', { exact: true }).fill('49');
  await page.getByLabel('Done this week').fill('Homepage\nContact form');
  await expect(page.getByTestId('compose-subject')).toHaveText('Weekly report 49 – Website');

  await visibleButton(page, 'Copy').click();
  await expect(page.getByRole('status')).toContainText('Email copied.');

  const clipboard = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const read = async (type: string) => (await item!.getType(type)).text();
    return { html: await read('text/html'), text: await read('text/plain') };
  });
  expect(clipboard.html).toContain('ACME &amp; Sons');
  expect(clipboard.html).toMatch(/<li[^>]*>Homepage<\/li>/);
  expect(clipboard.html).not.toMatch(/<script|<style/i);
  if (isMobile) {
    // Touch devices copy a selection of the rendered email: the browser writes the text.
    expect(clipboard.text).toMatch(
      /^Hello ACME & Sons,\s+Done this week\s+- Homepage\s+- Contact form/,
    );
  } else {
    expect(clipboard.text).toBe(
      'Hello ACME & Sons,\n\nDone this week\n\n- Homepage\n- Contact form',
    );
  }
});

test('values survive a reload (drafts)', async ({ page }) => {
  await openApp(page, 'compose/builtin%3Aweekly-report');
  await page.getByLabel('Client name').fill('Globex');
  await page.waitForTimeout(600); // autosave debounce
  await page.reload();
  await expect(page.getByLabel('Client name')).toHaveValue('Globex');
});

test('the primary action stays reachable on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout only');
  await openApp(page, 'compose/builtin%3Aweekly-report');
  const copy = visibleButton(page, 'Copy');
  await expect(copy).toBeInViewport();
  const box = await copy.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});
