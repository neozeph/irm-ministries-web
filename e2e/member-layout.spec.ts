import { test, expect } from './business-fixture';

for (const width of [320, 390]) test(`mobile member table and profile at ${width}px`, async ({ page, church }) => {
  await church.seedServicePeriod();
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/admin/members');
  const table = page.getByRole('table', { name: 'Members', exact: true });
  await expect(table).toBeVisible();
  expect(await table.getByRole('columnheader').allTextContents()).toEqual(['Member', 'Group', 'Actions']);
  const row = await table.locator('tbody tr').first().boundingBox();
  expect(row!.height).toBeGreaterThanOrEqual(52);
  expect(row!.height).toBeLessThanOrEqual(76);
  expect(await table.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: `test-results/member-table-comfortable-${width}.png`, fullPage: true });
  await page.getByRole('button', { name: /Actions for/ }).first().click();
  await page.getByRole('menuitem', { name: 'View', exact: true }).click();
  const profile = page.getByRole('region', { name: 'Member profile' });
  await expect(profile).toBeVisible();
  const avatar = await profile.locator('.member-avatar').boundingBox();
  const name = await profile.getByRole('heading').boundingBox();
  expect(Math.abs(avatar!.y + avatar!.height / 2 - name!.y - name!.height / 2)).toBeLessThan(2);
  const group = await profile.locator('.group-tag').boundingBox();
  const status = await profile.locator('.demo-status').boundingBox();
  expect(status!.x).toBeGreaterThan(group!.x + group!.width);
  expect(Math.abs(status!.y + status!.height / 2 - group!.y - group!.height / 2)).toBeLessThan(2);
  await expect(profile.getByText('Contact Number', { exact: true })).toBeVisible();
  await expect(profile.getByText('Address', { exact: true })).toBeVisible();
  await page.screenshot({ path: `test-results/member-profile-mobile-${width}.png`, fullPage: true });
});

test('group borders follow their own dark palette and sidebar branding does not overlap', async ({ page, church }) => {
  await church.seedServicePeriod();
  await page.goto('/admin/groups');
  const expected: Record<string, string> = { Kababaihan: 'rgb(140, 37, 37)', Kalalakihan: 'rgb(35, 79, 135)', YMO: 'rgb(118, 85, 9)', YWAP: 'rgb(35, 93, 55)', Kidz: 'rgb(102, 55, 138)' };
  for (const [group, color] of Object.entries(expected)) {
    const count = page.getByRole('region', { name: group, exact: true }).locator('.group-count');
    await expect(count).toBeVisible();
    expect(await count.evaluate(el => getComputedStyle(el).borderTopColor)).toBe(color);
    expect(await count.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  const name = page.locator('.shell-sidebar .sidebar-brand-title');
  const nameBox = await name.boundingBox();
  const collapse = await page.getByRole('button', { name: 'Collapse sidebar' }).boundingBox();
  expect(nameBox!.x + nameBox!.width + 4).toBeLessThanOrEqual(collapse!.x);
  expect(await name.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/group-borders-sidebar.png', fullPage: true });
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(name).toBeVisible();
});
