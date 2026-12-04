import type { Page } from '@playwright/test';

// Each test runs in a new browser context: a fresh profile with an empty IndexedDB.
export { expect, test } from '@playwright/test';

export const WEEKLY_REPORT = 'builtin%3Aweekly-report';
export const PROJECT_STATUS = 'builtin%3Aproject-status';

export async function openApp(page: Page, path = '') {
  await page.goto(`./#/${path}`);
}

/** The visible copy of a control (Compose has a desktop toolbar and a mobile action bar). */
export function visibleButton(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true }).locator('visible=true');
}
