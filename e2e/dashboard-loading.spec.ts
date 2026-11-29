import { test, expect } from './fixtures';

test('017 a failed chart download preserves dashboard totals and actions', async ({ page, context, api }) => {
  expect(api.commands).toEqual([]);
  await context.route('**/src/ui/Charts.tsx*', route => route.abort('failed'));
  await context.route('**/rest/v1/rpc/church_dashboard', route => route.fulfill({ json: {
    date: '2026-11-24', church: { church_name: 'Fictional Church' },
    members: 100, activeMembers: 90, monthlyVisitors: 5,
    weekAttendance: null, latestSunday: null, attendanceChange: null,
    monthGiving: 1200, lastMonthGiving: 1000,
    recentMembers: [], attendanceTrend: [], givingTrend: [],
  }}));
  await page.goto('/admin');
  await expect(page.getByText('This chart could not be loaded.', { exact: true })).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Take Attendance', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Member', exact: true })).toBeEnabled();
  await expect(page.locator('.dashboard-stat').first().locator('dd')).toHaveText('100');
});

test('017 dashboard summary remains usable while chart code is delayed', async ({ page, context, api }) => {
  expect(api.commands).toEqual([]);
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await context.route('**/src/ui/Charts.tsx*', async route => {
    await delayed;
    await route.continue();
  });
  await context.route('**/rest/v1/rpc/church_dashboard', route => route.fulfill({ json: {
    date: '2026-11-24', church: { church_name: 'Fictional Church' },
    members: 100, activeMembers: 90, monthlyVisitors: 5,
    weekAttendance: 100, latestSunday: null, attendanceChange: null,
    monthGiving: 1200, lastMonthGiving: 1000,
    attendanceComparison: { date: '2026-11-22', previousDate: '2026-11-15', current: 100, previous: 80, change: 20 },
    givingComparison: { from: '2026-11-01', to: '2026-11-24', previousFrom: '2026-10-01', previousTo: '2026-10-24', current: 1200, previous: 1000, change: 200 },
    recentMembers: [], attendanceTrend: [], givingTrend: [],
  }}));
  try {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('link', { name: 'Members', exact: true }).last()).toBeVisible();
    await expect(page.getByText('20 more than previous Sunday', { exact: true })).toBeVisible();
    await expect(page.getByText('₱200.00 more than the comparison period', { exact: true })).toBeVisible();
    await expect(page.getByText('Loading attendance chart…', { exact: true })).toBeVisible();
    await page.screenshot({ path: 'test-results/dashboard-delayed-charts.png', fullPage: true });
  } finally { release(); }
  await expect(page.getByText('Loading attendance chart…', { exact: true })).toHaveCount(0);
});

for (const [current, previous, change, hint, color] of [
  [800, 1000, -200, '₱200.00 less than the comparison period', 'rgb(161, 47, 47)'],
  [0, 1000, -1000, '₱1,000.00 less than the comparison period', 'rgb(161, 47, 47)'],
  [1000, 1000, 0, 'Same as the comparison period', 'rgb(100, 100, 92)'],
  [null, 1000, null, null, 'rgb(100, 100, 92)'],
  [1000, null, null, null, 'rgb(100, 100, 92)'],
] as const) {
  test(`017 giving comparison ${current}/${previous} at mobile width`, async ({ page, context, api }) => {
    expect(api.commands).toEqual([]);
    await page.setViewportSize({ width: 360, height: 1000 });
    await context.route('**/rest/v1/rpc/church_dashboard', route => route.fulfill({ json: {
      date: '2026-11-24', church: { church_name: 'Fictional Church' },
      members: 100, activeMembers: 90, monthlyVisitors: 5,
      weekAttendance: null, latestSunday: null, attendanceChange: null,
      monthGiving: 9999, lastMonthGiving: 9999,
      attendanceComparison: { date: '2026-11-22', previousDate: '2026-11-15', current: null, previous: 80, change: null },
      givingComparison: { from: '2026-11-01', to: '2026-11-24', previousFrom: '2026-10-01', previousTo: '2026-10-24', current, previous, change },
      recentMembers: [], attendanceTrend: [], givingTrend: [],
    }}));
    await page.goto('/admin');
    if (hint) await expect(page.getByText(hint, { exact: true })).toHaveCSS('color', color);
    const giving = page.locator('.dashboard-stat').filter({ has: page.getByText('Total Giving This Month', { exact: true }) });
    if (current === null) await expect(giving.locator('dd')).toHaveText('—');
    if (!hint) await expect(giving.locator('.metric-trend')).toHaveCount(0);
    await expect(page.locator('.dashboard-stat').filter({ has: page.getByText('Sunday Attendance', { exact: true }) }).locator('.metric-trend')).toHaveCount(0);
    await expect(giving.locator('.metric-period')).toHaveCount(0);
    await expect(giving).not.toContainText('Oct 24, 2026');
    expect(await giving.locator('dd').evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(32);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/dashboard-giving-${current}-${previous}.png`, fullPage: true });
  });
}
