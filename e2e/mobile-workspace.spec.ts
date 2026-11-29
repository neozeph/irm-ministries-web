import { test, expect } from './business-fixture';

for (const width of [320, 390, 768]) test(`compact page headers and navigation at ${width}px`, async ({ page, church, api }) => {
  await church.seedServicePeriod();
  // Layout-only settings/account responses, outside the business-write fixture's scope.
  await page.route('**/rest/v1/church_settings*', route => route.fulfill({ json: { id: true, church_name: 'Fictional Church', pastor: '', address: '', updated_at: '2026-11-29T00:00:00Z' } }));
  await page.route('**/rest/v1/rpc/list_admin_accounts', route => route.fulfill({ json: { rows: api.rows, total: api.rows.length, page: 1, operator: true } }));
  await page.setViewportSize({ width, height: 1000 });
  for (const [route, title] of [['members', 'Members'], ['attendance', 'Attendance'], ['giving', 'Giving Records'], ['groups', 'Groups'], ['reports', 'Reports'], ['settings', 'Settings'], ['users', 'User Management']]) {
    await page.goto(`/admin/${route}`);
    const heading = page.getByRole('heading', { name: title, exact: true, level: 1 });
    await expect(heading).toBeVisible();
    const menu = await page.getByRole('button', { name: 'Open navigation' }).boundingBox();
    const h = await heading.boundingBox();
    expect(Math.abs(h!.y + h!.height / 2 - menu!.y - menu!.height / 2)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width <= 640 && route === 'members') {
      const add = await page.getByRole('button', { name: 'Add member', exact: true }).boundingBox();
      const exportButton = await page.getByRole('button', { name: 'Export', exact: true }).boundingBox();
      expect(add!.width).toBe(44); expect(exportButton!.width).toBe(44);
      expect(add!.y).toBe(menu!.y); expect(exportButton!.y).toBe(menu!.y);
      await page.screenshot({ path: `test-results/mobile-header-${width}.png`, fullPage: true });
    }
  }
  await page.screenshot({ path: `test-results/users-concise-${width}.png`, fullPage: true });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Workspace navigation' });
  const logo = await drawer.getByRole('img', { name: 'IRM Ministries' }).boundingBox();
  const name = await drawer.getByText('IRM Cupang', { exact: true }).boundingBox();
  const close = await drawer.getByRole('button', { name: 'Close navigation' }).boundingBox();
  for (const box of [name, close]) expect(Math.abs(box!.y + box!.height / 2 - logo!.y - logo!.height / 2)).toBeLessThan(2);
  await page.screenshot({ path: `test-results/mobile-sidebar-${width}.png`, fullPage: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused();
  const help = page.getByRole('region', { name: 'Account help' });
  await expect(help.getByRole('link', { name: 'Password recovery' })).toBeVisible();
  await help.getByText('How administrator access works', { exact: true }).click();
  await expect(help.getByText('Invite administrator.', { exact: true })).toBeVisible();
  await help.screenshot({ path: `test-results/account-help-${width}.png` });
});

for (const width of [320, 390]) test(`dashboard metrics form square pairs at ${width}px`, async ({ page, church }) => {
  await church.seedServicePeriod();
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/admin');
  await expect(page.locator('.dashboard-stat')).toHaveCount(4);
  const boxes = await page.locator('.dashboard-stat').evaluateAll(elements => elements.map(el => {
    const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, fits: el.scrollHeight <= el.clientHeight + 1 };
  }));
  for (const box of boxes) { expect(Math.abs(box.width - box.height)).toBeLessThan(2); expect(box.fits).toBe(true); }
  expect(boxes[0].y).toBe(boxes[1].y); expect(boxes[2].y).toBe(boxes[3].y);
  await page.screenshot({ path: `test-results/mobile-dashboard-${width}.png`, fullPage: true });
});
