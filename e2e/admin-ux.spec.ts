import { test, expect } from './fixtures';

for (const width of [360, 390, 768, 1440]) {
  test(`016 password and account layout at ${width}px`, async ({ page, api }) => {
    expect(api.commands).toEqual([]);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/admin/login');
    const password = page.getByLabel('Password', { exact: true });
    await password.fill('FictionalOnly123!');
    await page.getByRole('button', { name: 'Show password', exact: true }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(password).toHaveValue('FictionalOnly123!');
    await page.getByRole('button', { name: 'Hide password', exact: true }).click();
    await expect(password).toHaveAttribute('type', 'password');
    const submit = await page.getByRole('button', { name: 'Sign in', exact: true }).boundingBox();
    const recovery = await page.getByRole('link', { name: 'Forgot your password?' }).boundingBox();
    expect(recovery!.y - submit!.y - submit!.height).toBeGreaterThanOrEqual(24);
    await page.screenshot({ path: `test-results/admin-login-${width}.png`, fullPage: true });
    await page.goto('/admin/users');
    const manage = page.getByRole('button', { name: 'Deactivate', exact: true });
    await expect(manage).toBeVisible();
    const row = await manage.locator("xpath=ancestor::tr").boundingBox();
    expect(row!.height).toBeLessThanOrEqual(64);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const action = await manage.boundingBox();
    const table = await page.getByRole('table', { name: 'Administrator accounts', exact: true }).boundingBox();
    expect(action!.x + action!.width).toBeGreaterThan(table!.x + table!.width * .85);
    await expect(page.getByRole('button', { name: 'Deactivate', exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/admin-users-${width}.png`, fullPage: true });
  });
}

for (const [change, records, tone, hint] of [
  [12, 100, 'positive', '12 more than previous service'],
  [-8, 100, 'negative', '8 fewer than previous service'],
  [0, 100, 'neutral', 'Same as previous service'],
  [null, 0, 'neutral', 'No attendance recorded for this service'],
] as const) {
  test(`016 attendance comparison ${change}/${records}`, async ({ page, context, api }) => {
    expect(api.commands).toEqual([]);
    await page.setViewportSize({ width: 390, height: 1000 });
    await context.route('**/rest/v1/rpc/church_dashboard', route => route.fulfill({ json: {
      date: '2026-11-24', church: { church_name: 'Fictional Church' },
      members: 100, activeMembers: 90, monthlyVisitors: 5,
      weekAttendance: records ? 100 : null,
      latestSunday: { id: 'test', date: '2026-11-22', time: '08:00', count: 100, records },
      attendanceChange: change, monthGiving: 1200, lastMonthGiving: 3000,
      recentMembers: [], attendanceTrend: [], givingTrend: [],
    }}));
    await page.goto('/admin');
    if (change !== null) await expect(page.getByText(hint, { exact: true })).toHaveClass(`metric-trend metric-trend--${tone}`);
    else await expect(page.locator('.dashboard-stat').filter({ has: page.getByText('Sunday Attendance', { exact: true }) }).locator('.metric-trend')).toHaveCount(0);
    await expect(page.locator('.dashboard-stats .stat-icon')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Sunday Attendance', exact: true })).toHaveAttribute('href', '/admin/attendance');
    await page.screenshot({ path: `test-results/admin-dashboard-${tone}-${records}.png`, fullPage: true });
  });
}
