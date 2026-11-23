import { writeFileSync } from 'node:fs';
import { test, expect } from './fixtures';
import { installAdminReadFixture } from './admin-read-fixture';

test('admin reads stay bounded with fictional larger datasets', async ({ page, api }) => {
  const fixtureRequests: string[] = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (/^\/src\/(test|mocks)\//.test(path) || /\/members\.store\./.test(path)) fixtureRequests.push(path);
  });
  expect(api.commands).toEqual([]);
  api.operator = false;
  const metrics = await installAdminReadFixture(page);
  const results: Record<string, unknown> = {};
  for (const route of ['dashboard', 'reports', 'members', 'giving']) {
    metrics.requests.length = 0; metrics.seriesPeak = 0;
    const start = Date.now();
    await page.goto(route === 'dashboard' ? '/admin' : `/admin/${route}`);
    if (route === 'dashboard') {
      await expect(page.getByRole('heading', { name: 'Fictional Benchmark Church' })).toBeVisible();
      await expect(page.locator('.dashboard-stat').filter({has:page.getByText('Visitors',{exact:true})}).locator('dd')).toHaveText('1200');
    }
    else if (route === 'reports') await expect(page.getByRole('heading', { name: 'Faithful Attendees' })).toBeVisible();
    else await expect(page.getByRole('row', { name: /Fictional Member 0001/ })).toBeVisible();
    const readyMs = Date.now() - start;
    const initialRequests = structuredClone(metrics.requests);
    const rows = await page.locator('tbody tr').count();
    if (route === 'members') {
      await expect(page.getByRole('table', { name: 'Members', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Actions for Fictional Member 0001', exact: true })).toBeVisible();
      await page.getByLabel('Search members').pressSequentially('Fictional', { delay: 25 });
      const actualInput = await page.getByLabel('Search members').inputValue();
      await expect.poll(() => metrics.requests.at(-1)?.search).toBe(actualInput);
      await expect(page.getByLabel('Search members')).toBeFocused();
      results.memberSearchInput = actualInput;
    }
    results[route] = { readyMs, rows, initialRequests, requests: structuredClone(metrics.requests), seriesPeak: metrics.seriesPeak };
    if (route === 'reports') await page.getByRole('region',{name:'Faithful Attendees',exact:true}).screenshot({path:'test-results/admin-report-pagination.png'});
    if (route === 'members') await page.screenshot({path:'test-results/admin-member-search.png'});
  }
  writeFileSync('test-results/admin-read-metrics.json', JSON.stringify({ fixture: { members: 5000, visitors: 1200, receipts: 1800, attendance: 2000, responseLatencyMs: 100 }, results }, null, 2));
  const dashboard = results.dashboard as { initialRequests: { method: string; path: string }[] };
  const visitors = dashboard.initialRequests.filter(r => r.path.endsWith('/members'));
  expect.soft(visitors).toHaveLength(0);
  expect.soft(dashboard.initialRequests).toHaveLength(1);
  expect.soft(dashboard.initialRequests[0].path).toMatch(/\/church_dashboard$/);
  expect.soft((results.reports as { seriesPeak: number }).seriesPeak).toBe(0);
  const reportRequests=(results.reports as { initialRequests: {path:string;bytes:number}[] }).initialRequests;
  expect.soft(reportRequests).toHaveLength(1);
  expect.soft(reportRequests[0].path).toMatch(/\/church_report_page$/);
  expect.soft(reportRequests.reduce((n,r)=>n+r.bytes,0)).toBeLessThan(8000);
  expect.soft((results.members as { requests: unknown[] }).requests).toHaveLength(2);
  expect.soft((results.reports as { rows: number }).rows).toBeLessThanOrEqual(10);
  expect.soft(results.memberSearchInput).toBe('Fictional');
  expect(api.commands).toEqual([]);
  expect(fixtureRequests).toEqual([]);
});
