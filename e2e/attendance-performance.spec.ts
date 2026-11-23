import { readFile } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import { test, expect } from './fixtures';
import { installAdminReadFixture } from './admin-read-fixture';
const serviceId='10000000-0000-4000-8000-000000010007';

for(const width of [390,1440]) test(`Spec 002 bounds roster reads, keeps totals and focus, saves, and exports all matching pages at ${width}px`, async ({page,api})=>{
  expect(api.commands).toEqual([]);
  await page.setViewportSize({width,height:900});
  const metrics=await installAdminReadFixture(page);
  const start=Date.now();
  await page.goto(`/admin/attendance/${serviceId}`);
  await expect(page.getByRole('checkbox')).toHaveCount(20);
  await expect(page.getByText('1000 present / 5000 members',{exact:true})).toBeVisible();
  const initial=structuredClone(metrics.requests);
  writeFileSync(`test-results/attendance-read-metrics-${width}.json`,JSON.stringify({fixture:{members:5000,attendance:2000,responseLatencyMs:100},readyMs:Date.now()-start,requests:initial,responseBytes:initial.reduce((n,r)=>n+r.bytes,0)},null,2));
  expect(initial.filter(r=>r.path.endsWith('/list_service_roster'))).toHaveLength(1);
  expect(initial.some(r=>r.path.endsWith('/members')||r.path.endsWith('/service_attendance'))).toBe(false);
  expect(initial.reduce((n,r)=>n+r.bytes,0)).toBeLessThan(18000);
  await page.getByRole('button',{name:'Next page',exact:true}).click();
  await expect(page.getByRole('checkbox',{name:'Present: Fictional Member 0021',exact:true})).toBeVisible();
  const search=page.getByRole('searchbox',{name:'Search members'});
  await search.pressSequentially('Fictional Member 1025',{delay:15});
  const target=page.getByRole('checkbox',{name:'Present: Fictional Member 1025',exact:true});
  await expect(target).toBeVisible();await expect(search).toBeFocused();
  await page.getByRole('button',{name:'Reset filters',exact:true}).click();
  await expect(page.getByRole('checkbox',{name:'Present: Fictional Member 0001',exact:true})).toBeVisible();
  await search.fill('Fictional Member 1025');await expect(target).toBeVisible();
  await expect(target).not.toBeChecked();await target.click();await expect(target).toBeChecked();
  await expect(page.getByText('1001 present / 5000 members',{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText('1001 present / 5000 members',{exact:true})).toBeVisible();
  await page.getByLabel('Group',{exact:true}).selectOption('Kidz');
  await expect(page.getByRole('heading',{name:'No matching members',exact:true})).toBeVisible();
  await expect(page.getByText('1001 present / 5000 members',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Reset filters',exact:true}).click();
  await expect(page.getByRole('checkbox')).toHaveCount(20);
  await page.getByRole('button',{name:'Export',exact:true}).click();
  const download=page.waitForEvent('download');
  await page.getByRole('menuitem',{name:/CSV/}).click();
  const content=await readFile((await (await download).path())!,'utf8');
  expect(content.split('\r\n').filter(Boolean)).toHaveLength(5001);
  expect(content).toContain('Fictional Member 5000');
  // A narrow export exercises the same server filter without generating thousands of PDF rows.
  await search.fill('Fictional Member 1025');
  await expect(target).toBeChecked();
  const pdfDownload=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export',exact:true}).click();
  await page.getByRole('menuitem',{name:/PDF/}).click();
  const pdf=await pdfDownload;
  expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
  expect((await readFile((await pdf.path())!)).subarray(0,5).toString()).toBe('%PDF-');
});

test('Spec 002 ignores a late roster response after sign out',async({page,api})=>{
  expect(api.commands).toEqual([]);
  const metrics=await installAdminReadFixture(page);
  let release!:()=>void;metrics.holdRoster(new Promise<void>(resolve=>{release=resolve;}));
  try {
    const requested=page.waitForRequest(request=>request.url().includes('/list_service_roster'));
    await page.goto(`/admin/attendance/${serviceId}`);
    await requested;
    await expect(page.getByRole('status').filter({hasText:'Loading service attendance'})).toBeVisible();
    await page.getByRole('button',{name:'Sign out',exact:true}).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    const late=page.waitForResponse(response=>response.url().includes('/list_service_roster'));
    release();await (await late).finished();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await expect(page.getByRole('heading',{name:'Welcome back.',exact:true})).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  } finally {release();}
});

test('Spec 002 keeps unconfirmed attendance hidden and supports retry',async({page,api})=>{
  expect(api.commands).toEqual([]);
  const metrics=await installAdminReadFixture(page);metrics.setRosterFailure(true);
  await page.goto(`/admin/attendance/${serviceId}`);
  await expect(page.getByText(/Attendance could not be loaded/)).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  metrics.setRosterFailure(false);await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(page.getByRole('checkbox')).toHaveCount(20);
});
