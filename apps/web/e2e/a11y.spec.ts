import AxeBuilder from '@axe-core/playwright';
import { expect, openApp, PROJECT_STATUS, test, WEEKLY_REPORT } from './fixtures';

const PAGES = [
  ['library', '', 'Templates'],
  ['compose', `compose/${WEEKLY_REPORT}`, 'Weekly client report'],
  ['editor', `editor/${WEEKLY_REPORT}`, 'Weekly client report'],
  ['repeat compose', `compose/${PROJECT_STATUS}`, 'Project status'],
  ['repeat editor', `editor/${PROJECT_STATUS}`, 'Project status'],
  ['brand', 'brand', 'Brand'],
  ['themes', 'themes', 'Themes'],
] as const;

for (const [name, path, heading] of PAGES) {
  test(`${name} has no WCAG 2.1 A/AA violations`, async ({ page }) => {
    await openApp(page, path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.waitForTimeout(300); // live previews settle
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      // The email preview is user content rendered with the user's brand colors.
      .exclude('iframe[title="Email preview"]')
      .analyze();
    const summary = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target.join(' ')),
    }));
    expect(summary).toEqual([]);
  });
}
