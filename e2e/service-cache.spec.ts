import {test,expect} from './business-fixture';
import type {Page} from '@playwright/test';
async function navigate(page:Page,label:string){const toggle=page.getByRole('button',{name:'Open navigation',exact:true});if(await toggle.isVisible())await toggle.click();await page.getByRole('link',{name:label,exact:true}).click();}
function serviceTotal(page:Page){return page.locator('.report-metrics .stat-card').filter({has:page.getByText('Services Held',{exact:true})}).locator('dd');}
function sunday(page:Page){return page.locator('.dashboard-stat').filter({has:page.getByText('Sunday Attendance',{exact:true})});}
for(const width of [390,1440])test('Spec 013 new service refreshes cached report and Sunday dashboard at '+width+'px',async({page,church})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/admin');await expect(sunday(page).locator('dd')).toHaveText('—');await expect(sunday(page)).toContainText('No completed Sunday services');
 await navigate(page,'Reports');await expect(serviceTotal(page)).toHaveText('0');await navigate(page,'Attendance');await page.getByRole('button',{name:'Create Service',exact:true}).click();
 const form=page.getByRole('dialog',{name:'Create Service',exact:true});await form.getByLabel('Date',{exact:true}).fill('2020-11-08');await form.getByLabel('Time',{exact:true}).fill('08:00');await form.getByRole('button',{name:'Create Service',exact:true}).click();await expect(form).toHaveCount(0);
 expect(await church.rows('services')).toMatchObject([{service_date:'2020-11-08',service_time:'08:00:00'}]);
 await navigate(page,'Reports');await expect(serviceTotal(page)).toHaveText('1');
 await navigate(page,'Dashboard');await expect(sunday(page).locator('dd')).toHaveText('—');await expect(sunday(page)).toContainText('Attendance records are missing for this Sunday');
 await expect(sunday(page)).toContainText('Nov 8, 2020 vs Nov 1, 2020');
});
