import { test, expect } from './business-fixture';

for (const width of [390, 1440]) test(`compact service, roster and member rows at ${width}px`, async ({ page, church }) => {
  await church.seedServicePeriod();
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/admin/attendance');
  const services = page.getByRole('table', { name: 'Services', exact: true });
  await expect(services).toBeVisible();
  expect((await services.locator('tbody tr').first().boundingBox())!.height).toBeLessThanOrEqual(64);
  expect((await services.locator('tbody tr').first().boundingBox())!.height).toBeGreaterThanOrEqual(52);
  await page.screenshot({ path: `test-results/compact-services-${width}.png`, fullPage: true });
  await page.getByRole('link', { name: /Open service/ }).first().click();
  await expect(page.locator('.attendance-item').first()).toBeVisible();
  expect((await page.locator('.attendance-item').first().boundingBox())!.height).toBeLessThanOrEqual(60);
  expect(await page.locator('.attendance-grid').evaluate(el => getComputedStyle(el).rowGap)).toBe('8px');
  expect((await page.locator('.attendance-item .checkbox-control').first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `test-results/compact-roster-${width}.png`, fullPage: true });
  await page.goto('/admin/members');
  await expect(page.getByRole('table').first()).toBeVisible();
  expect((await page.getByRole('table').first().locator('tbody tr').first().boundingBox())!.height).toBeLessThanOrEqual(64);
  expect((await page.getByRole('button', { name: /Actions for/ }).first().boundingBox())!.height).toBeGreaterThanOrEqual(width <= 640 ? 44 : 36);
  await page.screenshot({ path: `test-results/compact-members-${width}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
