import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { test, expect } from './business-fixture';

async function createMember(page: Page, name: string) {
  await page.goto('/admin/members');
  await page.getByRole('button',{name:'Add member',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Add member',exact:true});
  await form.getByLabel('Full name',{exact:true}).fill(name);
  await form.getByLabel('Group',{exact:true}).selectOption('YWAP');
  await form.getByRole('button',{name:'Save member',exact:true}).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('table',{name:'Members',exact:true})).toContainText(name);
}
async function memberAction(page: Page, name: string, action: 'View'|'Edit'|'Delete') {
  const trigger=page.getByRole('button',{name:'Actions for '+name,exact:true});
  await trigger.scrollIntoViewIfNeeded();
  // A phone user scrolls the table before opening its menu. Drain those scroll
  // events so the menu's intentional close-on-scroll handler sees only later scrolling.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await trigger.click();
  await page.getByRole('menuitem',{name:action,exact:true}).click();
}
async function navigate(page: Page, name: string) {
  const toggle=page.getByRole('button',{name:'Open navigation',exact:true});
  if(await toggle.isVisible())await toggle.click();
  await page.getByRole('link',{name,exact:true}).click();
}
async function createService(page: Page, date: string) {
  await page.getByRole('button',{name:'Create Service',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Create Service',exact:true});
  await form.getByLabel('Date',{exact:true}).fill(date);
  await form.getByLabel('Time',{exact:true}).fill('08:00');
  await form.getByRole('button',{name:'Create Service',exact:true}).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Open service '+date+' 08:00',exact:true})).toBeVisible();
}
async function receipt(page: Page, date: string, amount: string, giver?: string) {
  await page.getByRole('button',{name:'Record giving',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Record giving',exact:true});
  await form.getByLabel('Date',{exact:true}).fill(date);
  await form.getByLabel('Giver',{exact:true}).selectOption(giver?{label:giver}:'');
  await form.getByLabel('Type',{exact:true}).selectOption(giver?'Offering':'Tithe');
  await form.getByLabel('Giving Method',{exact:true}).selectOption(giver?'Cash':'GCash');
  await form.getByLabel('Amount (₱)',{exact:true}).fill(amount);
  await form.getByRole('button',{name:'Record giving',exact:true}).click();
  await expect(form).toHaveCount(0);
}
async function csv(page: Page) {
  const trigger=page.getByRole('button',{name:'Export',exact:true});
  await trigger.click();
  const download=page.waitForEvent('download');
  await page.getByRole('menuitem',{name:'Export as CSV',exact:true}).click();
  const content=await readFile((await (await download).path())!,'utf8');
  await expect(trigger).toBeFocused();
  return content;
}
function reportMetric(page: Page, label: string) {
  return page.locator('.report-metrics .stat-card').filter({has:page.getByText(label,{exact:true})}).locator('dd');
}

for(const width of [390,1440]) {
  test(`Spec 005 members validate, persist, edit, archive, restore and confirm deletion at ${width}px`,async({page,church})=>{
    await page.setViewportSize({width,height:1000});
    await page.goto('/admin/members');
    await page.getByRole('button',{name:'Add member',exact:true}).click();
    const form=page.getByRole('dialog',{name:'Add member',exact:true});
    await form.getByRole('button',{name:'Save member',exact:true}).click();
    await expect(form.getByText('Enter a name between 2 and 100 characters.',{exact:true})).toBeVisible();
    expect(await church.rows('members')).toEqual([]);
    await form.getByLabel('Full name',{exact:true}).fill('  Fictional   Ana Santos  ');
    await form.getByLabel('Group',{exact:true}).selectOption('YWAP');
    await form.getByLabel('Contact Number',{exact:true}).fill('09123456789');
    await form.getByRole('button',{name:'Save member',exact:true}).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByRole('table',{name:'Members',exact:true})).toContainText('Fictional Ana Santos');
    expect(await church.rows('members')).toMatchObject([{full_name:'Fictional Ana Santos',category_code:'YWAP',contact_number:'09123456789',status:'active'}]);
    const exported=await csv(page);expect(exported).toContain('Fictional Ana Santos');expect(exported).toContain('09123456789');
    await memberAction(page,'Fictional Ana Santos','Edit');
    const edit=page.getByRole('dialog',{name:'Edit member',exact:true});
    await edit.getByLabel('Full name',{exact:true}).fill('Fictional Ana Updated');
    await edit.getByLabel('Group',{exact:true}).selectOption('Kidz');
    await edit.getByRole('button',{name:'Save member',exact:true}).click();
    await expect(edit).toHaveCount(0);await page.reload();
    await expect(page.getByRole('table',{name:'Members',exact:true})).toContainText('Fictional Ana Updated');
    await memberAction(page,'Fictional Ana Updated','View');
    const profile=page.getByRole('dialog',{name:'Member details',exact:true});
    await profile.getByRole('button',{name:'Archive member',exact:true}).click();
    await expect(profile.getByRole('button',{name:'Restore member',exact:true})).toBeVisible();
    expect((await church.rows('members'))[0].status).toBe('archived');
    await profile.getByRole('button',{name:'Close dialog',exact:true}).click();
    await page.getByLabel('Membership status',{exact:true}).selectOption('archived');
    await memberAction(page,'Fictional Ana Updated','View');
    await profile.getByRole('button',{name:'Restore member',exact:true}).click();
    await expect(profile.getByRole('button',{name:'Archive member',exact:true})).toBeVisible();
    expect((await church.rows('members'))[0].status).toBe('active');
    await profile.getByRole('button',{name:'Close dialog',exact:true}).click();
    await page.getByLabel('Membership status',{exact:true}).selectOption('active');
    await memberAction(page,'Fictional Ana Updated','Delete');
    const confirmation=page.getByRole('dialog',{name:'Delete member?',exact:true});
    await confirmation.getByRole('button',{name:'Cancel',exact:true}).click();
    expect(await church.rows('members')).toHaveLength(1);
    await memberAction(page,'Fictional Ana Updated','Delete');
    await confirmation.getByRole('button',{name:'Delete member',exact:true}).click();
    await expect(page.getByRole('heading',{name:'No members match',exact:true})).toBeVisible();
    expect(await church.rows('members')).toEqual([]);
    expect((await church.rows('audit_logs')).filter(row=>row.action==='member.deleted')).toHaveLength(1);
  });

  test(`Spec 005 services reject duplicates and attendance persists independently at ${width}px`,async({page,church})=>{
    await page.setViewportSize({width,height:1000});
    await createMember(page,'Fictional Attendee');
    await navigate(page,'Attendance');await createService(page,'2020-11-08');
    await page.getByRole('button',{name:'Create Service',exact:true}).click();
    const duplicate=page.getByRole('dialog',{name:'Create Service',exact:true});
    await duplicate.getByLabel('Date',{exact:true}).fill('2020-11-08');await duplicate.getByLabel('Time',{exact:true}).fill('08:00');
    await duplicate.getByRole('button',{name:'Create Service',exact:true}).click();
    await expect(duplicate).toContainText('A service with this date and time already exists.');
    expect(await church.rows('services')).toHaveLength(1);
    await duplicate.getByRole('button',{name:'Cancel',exact:true}).click();
    await createService(page,'2020-11-15');
    await page.getByRole('link',{name:'Open service 2020-11-08 08:00',exact:true}).click();
    const present=page.getByRole('checkbox',{name:'Present: Fictional Attendee',exact:true});
    await expect(present).not.toBeChecked();await present.click();await expect(present).toBeChecked();
    await page.reload();await expect(present).toBeChecked();
    await present.click();await expect(present).not.toBeChecked();
    expect(await church.rows('service_attendance')).toMatchObject([{is_present:false}]);
    await present.click();await expect(present).toBeChecked();
    const exported=await csv(page);expect(exported).toContain('"Fictional Attendee","YWAP","Present","2020-11-08","08:00"');
    await page.getByRole('link',{name:'Back to Services',exact:true}).click();
    await page.getByRole('link',{name:'Open service 2020-11-15 08:00',exact:true}).click();
    await expect(present).not.toBeChecked();await present.click();await expect(present).toBeChecked();
    const rows=await church.rows('service_attendance');expect(rows).toHaveLength(2);
    expect(new Set(rows.map(row=>row.service_id)).size).toBe(2);expect(rows.every(row=>row.is_present===true)).toBe(true);
  });

  test(`Spec 005 Giving writes reconcile with reports and real exports at ${width}px`,async({page,church})=>{
    await page.setViewportSize({width,height:1000});
    await createMember(page,'Fictional Giver');
    await navigate(page,'Attendance');await createService(page,'2020-11-01');
    await page.getByRole('link',{name:'Open service 2020-11-01 08:00',exact:true}).click();
    const present=page.getByRole('checkbox',{name:'Present: Fictional Giver',exact:true});
    await expect(present).not.toBeChecked();await present.click();await expect(present).toBeChecked();
    await navigate(page,'Giving');await receipt(page,'2020-11-01','100.10','Fictional Giver');
    await receipt(page,'2020-11-08','50.20');
    await expect(page.getByTestId('giving-total')).toContainText('150.30');
    expect((await church.rows('giving_records')).map(row=>Number(row.amount)).sort((a,b)=>a-b)).toEqual([50.2,100.1]);
    const exported=await csv(page);
    expect(exported.replace(/^\uFEFF/,'')).toBe('"Date","Giver","Type","Method","Amount (PHP)"\r\n"2020-11-08","Anonymous","Tithe","GCash","50.2"\r\n"2020-11-01","Fictional Giver","Offering","Cash","100.1"\r\n');
    await navigate(page,'Reports');await expect(reportMetric(page,'Total Giving')).toContainText('150.30');
    await expect(reportMetric(page,'Average Attendance')).toHaveText('1');await expect(reportMetric(page,'Services Held')).toHaveText('1');
    await expect(page.getByRole('region',{name:'Faithful attendees table',exact:true})).toContainText('Fictional Giver');
    if(width<640)await page.getByRole('button',{name:'Export',exact:true}).click();
    const pdfDownload=page.waitForEvent('download');
    await page.getByRole('button',{name:'Export Report',exact:true}).click();
    const pdf=await pdfDownload;expect(pdf.suggestedFilename()).toBe('irm-monthly-report-2020-11.pdf');
    expect((await readFile((await pdf.path())!)).subarray(0,5).toString()).toBe('%PDF-');
    await navigate(page,'Giving');
    await page.getByRole('button',{name:'Edit Fictional Giver giving on 2020-11-01',exact:true}).click();
    const edit=page.getByRole('dialog',{name:'Edit giving',exact:true});
    await edit.getByLabel('Amount (₱)',{exact:true}).fill('125.10');
    await edit.getByRole('button',{name:'Save giving',exact:true}).click();await expect(edit).toHaveCount(0);
    await expect(page.getByTestId('giving-total')).toContainText('175.30');
    await navigate(page,'Reports');await expect(reportMetric(page,'Total Giving')).toContainText('175.30');
    await navigate(page,'Giving');
    await page.getByRole('button',{name:'Delete Anonymous giving on 2020-11-08',exact:true}).click();
    const confirmation=page.getByRole('dialog',{name:'Delete giving record?',exact:true});
    await confirmation.getByRole('button',{name:'Cancel',exact:true}).click();expect(await church.rows('giving_records')).toHaveLength(2);
    await page.getByRole('button',{name:'Delete Anonymous giving on 2020-11-08',exact:true}).click();
    await confirmation.getByRole('button',{name:'Delete giving',exact:true}).click();await expect(confirmation).toHaveCount(0);
    await expect(page.getByTestId('giving-total')).toContainText('125.10');
    await navigate(page,'Reports');await expect(reportMetric(page,'Total Giving')).toContainText('125.10');
    await page.reload();await expect(reportMetric(page,'Total Giving')).toContainText('125.10');
    expect(await church.rows('giving_records')).toMatchObject([{giving_type:'Offering',giving_method:'Cash',amount:125.1}]);
  });

  test(`Spec 005 a stale member save preserves its draft and newer database record at ${width}px`,async({page,church})=>{
    await page.setViewportSize({width,height:1000});await createMember(page,'Fictional Stale Member');
    await memberAction(page,'Fictional Stale Member','Edit');
    const edit=page.getByRole('dialog',{name:'Edit member',exact:true});
    await edit.getByLabel('Full name',{exact:true}).fill('Fictional Retained Draft');
    await church.changeMember(String((await church.rows('members'))[0].id),'Fictional Newer Version');
    await edit.getByRole('button',{name:'Save member',exact:true}).click();
    await expect(edit).toContainText('The save could not be confirmed.');
    await expect(edit.getByLabel('Full name',{exact:true})).toHaveValue('Fictional Retained Draft');
    expect(await church.rows('members')).toMatchObject([{full_name:'Fictional Newer Version'}]);
    expect((await church.rows('audit_logs')).filter(row=>row.action==='member.updated')).toHaveLength(1);
    await edit.getByRole('button',{name:'Cancel',exact:true}).click();await page.reload();
    await expect(page.getByRole('table',{name:'Members',exact:true})).toContainText('Fictional Newer Version');
  });
}

test('Spec 005 revoked approval denies a real SQL Giving save and private reload',async({page,church})=>{
  await page.goto('/admin/giving');await page.getByRole('button',{name:'Record giving',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Record giving',exact:true});
  await form.getByLabel('Amount (₱)',{exact:true}).fill('10.25');await form.getByLabel('Giving Method',{exact:true}).selectOption('Cash');
  await church.revoke();await form.getByRole('button',{name:'Record giving',exact:true}).click();
  await expect(form).toContainText('Your administrator access could not be verified.');
  await expect(form.getByLabel('Amount (₱)',{exact:true})).toHaveValue('10.25');
  expect(await church.rows('giving_records')).toEqual([]);
  await page.reload();await expect(page.getByRole('heading',{name:'Access denied',exact:true})).toBeVisible();
  await expect(page.getByTestId('giving-total')).toHaveCount(0);
});
