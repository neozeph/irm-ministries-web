import {test,expect} from './business-fixture';
import type {Page} from '@playwright/test';
const name='Fictional Cache Member';
async function navigate(page:Page,label:string){const toggle=page.getByRole('button',{name:'Open navigation',exact:true});if(await toggle.isVisible())await toggle.click();await page.getByRole('link',{name:label,exact:true}).click();}
async function createMember(page:Page){
 await page.goto('/admin/members');await page.getByRole('button',{name:'Add member',exact:true}).click();const form=page.getByRole('dialog',{name:'Add member',exact:true});
 await form.getByLabel('Full name',{exact:true}).fill(name);await form.getByLabel('Group',{exact:true}).selectOption('YWAP');await form.getByRole('button',{name:'Save member',exact:true}).click();await expect(form).toHaveCount(0);
}
function memberStat(page:Page){return page.locator('.dashboard-stat').filter({has:page.getByText('Members',{exact:true})});}
function newMembers(page:Page){return page.locator('.report-metrics .stat-card').filter({has:page.getByText('New Members',{exact:true})}).locator('dd');}
async function dashboardProfile(page:Page){await page.getByRole('link',{name:new RegExp('^'+name)}).click();return page.getByRole('dialog',{name:'Member details',exact:true});}
for(const width of [390,1440])test('Spec 012 archive and restore refresh active dashboard totals at '+width+'px',async({page,church})=>{
 await page.setViewportSize({width,height:1000});await createMember(page);await navigate(page,'Dashboard');
 await expect(memberStat(page).locator('dd')).toHaveText('1');await expect(memberStat(page)).toContainText('1 Active');
 let profile=await dashboardProfile(page);await profile.getByRole('button',{name:'Archive member',exact:true}).click();await expect(profile.getByRole('button',{name:'Restore member',exact:true})).toBeVisible();
 expect((await church.rows('members'))[0].status).toBe('archived');await page.keyboard.press('Escape');await expect(memberStat(page)).toContainText('0 Active');
 profile=await dashboardProfile(page);await profile.getByRole('button',{name:'Restore member',exact:true}).click();await expect(profile.getByRole('button',{name:'Archive member',exact:true})).toBeVisible();
 expect((await church.rows('members'))[0].status).toBe('active');await page.keyboard.press('Escape');await expect(memberStat(page)).toContainText('1 Active');
});
for(const width of [390,1440])test('Spec 012 deletion refreshes cached dashboard report and giver options at '+width+'px',async({page,church})=>{
 await page.setViewportSize({width,height:1000});let optionReads=0;page.on('request',request=>{if(request.url().endsWith('/rpc/giving_options'))optionReads++;});
 await createMember(page);await navigate(page,'Dashboard');await expect(memberStat(page).locator('dd')).toHaveText('1');
 await navigate(page,'Reports');await expect(newMembers(page)).toHaveText('1');
 await navigate(page,'Giving');await page.getByRole('button',{name:'Record giving',exact:true}).click();
 await expect(page.getByRole('option',{name,exact:true})).toHaveCount(1);await page.getByRole('button',{name:'Cancel',exact:true}).click();expect(optionReads).toBe(1);
 await navigate(page,'Members');const trigger=page.getByRole('button',{name:'Actions for '+name,exact:true});await trigger.scrollIntoViewIfNeeded();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await trigger.click();await page.getByRole('menuitem',{name:'Delete',exact:true}).click();
 const confirmation=page.getByRole('dialog',{name:'Delete member?',exact:true});await confirmation.getByRole('button',{name:'Delete member',exact:true}).click();await expect(confirmation).toHaveCount(0);expect(await church.rows('members')).toEqual([]);
 await navigate(page,'Giving');await page.getByRole('button',{name:'Record giving',exact:true}).click();await expect.poll(()=>optionReads).toBe(2);await expect(page.getByText('Loading options...',{exact:true})).toHaveCount(0);await expect(page.getByRole('option',{name,exact:true})).toHaveCount(0);await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await navigate(page,'Dashboard');await expect(memberStat(page).locator('dd')).toHaveText('0');await expect(memberStat(page)).toContainText('0 Active');
 await navigate(page,'Reports');await expect(newMembers(page)).toHaveText('0');
});
