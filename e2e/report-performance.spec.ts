import {test,expect} from './fixtures';
import {installAdminReadFixture} from './admin-read-fixture';

test('Spec 003 requests ranked pages and resets pagination on period change without losing keyboard focus',async({page,api})=>{
  expect(api.commands).toEqual([]);
  const metrics=await installAdminReadFixture(page);
  await page.goto('/admin/reports');
  const table=page.getByRole('region',{name:'Faithful attendees table',exact:true});
  await expect(table.getByRole('row')).toHaveCount(11);
  await expect(table.getByRole('rowheader',{name:'Fictional Member 0001',exact:true})).toBeVisible();
  const pagination=page.getByRole('navigation',{name:'Faithful attendees pagination',exact:true});
  const next=pagination.getByRole('button',{name:'Next page',exact:true});
  await next.focus();await page.keyboard.press('Enter');
  await expect(table.getByRole('rowheader',{name:'Fictional Member 0011',exact:true})).toBeVisible();
  await expect(next).toBeFocused();
  await expect(pagination).toContainText('Page 2 of 100');
  expect(metrics.requests.filter(r=>r.path.endsWith('/church_report_page'))).toHaveLength(2);
  await page.getByLabel('Month',{exact:true}).selectOption('10');
  await expect(table.getByRole('rowheader',{name:'Fictional Member 0001',exact:true})).toBeVisible();
  await expect(pagination).toContainText('Page 1 of 100');
  await page.getByLabel('Month',{exact:true}).selectOption('11');
  await expect(table.getByRole('rowheader',{name:'Fictional Member 0001',exact:true})).toBeVisible();
  await expect(pagination).toContainText('Page 1 of 100');
  expect(metrics.requests.some(r=>r.path.endsWith('/giving_records')||r.path.endsWith('/service_attendance'))).toBe(false);
});

test('Spec 003 shows report failures and retries without fabricated zero summaries',async({page,api})=>{
  expect(api.commands).toEqual([]);
  const metrics=await installAdminReadFixture(page);metrics.setReportFailure(true);
  await page.goto('/admin/reports');
  await expect(page.getByRole('alert')).toContainText('Report unavailable');
  await expect(page.getByText('Total Giving',{exact:true})).toHaveCount(0);
  metrics.setReportFailure(false);await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Faithful Attendees',exact:true})).toBeVisible();
});
