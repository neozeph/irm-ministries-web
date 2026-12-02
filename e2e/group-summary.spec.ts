import {test,expect} from './business-fixture';
import type {Page} from '@playwright/test';
async function navigate(page:Page,name:string){
 const toggle=page.getByRole('button',{name:'Open navigation',exact:true});if(await toggle.isVisible())await toggle.click();
 await page.getByRole('link',{name,exact:true}).click();
}
async function action(page:Page,name:string,label:string){
 await page.getByRole('button',{name:'Actions for '+name,exact:true}).click();await page.getByRole('menuitem',{name:label,exact:true}).click();
}
for(const width of [390,1440])test('Spec 008 groups use one bounded real SQL summary at '+width+'px',async({page,church})=>{
 await page.setViewportSize({width,height:1000});await church.seedDashboardVisitors();
 const reads:string[]=[],bodies:Promise<Buffer>[]=[];
 page.on('request',request=>{const path=new URL(request.url()).pathname;if(path.startsWith('/rest/v1/')&&!['get_admin_access','get_my_admin_profile','user_management_access'].includes(path.split('/').at(-1)!))reads.push(path);});
 page.on('response',response=>{if(response.url().endsWith('/member_group_summary'))bodies.push(response.body());});
 await page.goto('/admin/groups');
 const group=page.getByRole('region',{name:'YWAP',exact:true});
 await expect(group.locator('.group-count')).toHaveText('1204');await expect(group).toContainText('1 active members');
 await expect(group.locator('.member-avatar:visible')).toHaveCount(width===390?2:4);
 await expect(group.getByText(width===390?'+1202':'+1200',{exact:true})).toBeVisible();
 await expect(page.getByRole('region',{name:'Kidz',exact:true})).toContainText('No members assigned');
 expect(reads).toEqual(['/rest/v1/rpc/member_group_summary']);
 const data=await Promise.all(bodies);expect(data).toHaveLength(1);expect(data[0].length).toBeLessThan(2000);
 expect(data[0].toString()).not.toMatch(/contact_number|address|added_on|updated_at/);
 await group.screenshot({path:'test-results/group-summary-'+width+'.png'});
 await group.getByRole('link',{name:'View members',exact:true}).click();
 await expect(page).toHaveURL(/\/admin\/members\?group=YWAP$/);
 await expect(page.getByRole('table',{name:'Members',exact:true})).toContainText('Fictional Active Today');
});

test('Spec 008 empty groups and failed reads retry without invented counts',async({page,church})=>{
 await page.goto('/admin/groups');await expect(page.locator('.group-count')).toHaveCount(5);
 for(const count of await page.locator('.group-count').all())await expect(count).toHaveText('0');
 await church.seedDashboardVisitors();const endpoint='http://127.0.0.1:54329/rest/v1/rpc/member_group_summary';
 await page.route(endpoint,route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({message:'Fictional groups failed'})}));
 await page.reload();await expect(page.getByText('Membership groups could not be loaded. Check your access or connection.',{exact:true})).toBeVisible();
 await expect(page.locator('.group-count')).toHaveCount(0);
 await page.unroute(endpoint);await page.getByRole('button',{name:'Retry',exact:true}).click();
 await expect(page.getByRole('region',{name:'YWAP',exact:true}).locator('.group-count')).toHaveText('1204');
});

test('Spec 008 ignores a late groups response after logout',async({page,church})=>{
 await church.seedDashboardVisitors();const endpoint='http://127.0.0.1:54329/rest/v1/rpc/member_group_summary';
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route(endpoint,async route=>{await gate;await route.fallback();});
 try{
  const request=page.waitForRequest(endpoint);await page.goto('/admin/groups');await request;
  await expect(page.getByRole('status').filter({hasText:'Loading membership groups'})).toBeVisible();
  await page.getByRole('button',{name:'Sign out',exact:true}).click();await expect(page).toHaveURL(/\/admin\/login$/);
  const response=page.waitForResponse(endpoint);release();await (await response).finished();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await expect(page.locator('.group-count')).toHaveCount(0);await expect(page.getByRole('heading',{name:'Welcome back.',exact:true})).toBeVisible();
 }finally{release();}
});

test('Spec 008 confirmed member changes refresh already cached group summaries',async({page,church})=>{
 await page.goto('/admin/groups');const yw=page.getByRole('region',{name:'YWAP',exact:true}),kidz=page.getByRole('region',{name:'Kidz',exact:true});
 await expect(yw.locator('.group-count')).toHaveText('0');
 await navigate(page,'Members');await page.getByRole('button',{name:'Add member',exact:true}).click();
 let form=page.getByRole('dialog',{name:'Add member',exact:true});await form.getByLabel('Full name',{exact:true}).fill('Fictional Group Member');await form.getByLabel('Group',{exact:true}).selectOption('YWAP');
 await form.getByRole('button',{name:'Save member',exact:true}).click();await expect(form).toHaveCount(0);
 await navigate(page,'Groups');await expect(yw.locator('.group-count')).toHaveText('1');await expect(yw).toContainText('1 active members');
 await navigate(page,'Members');await action(page,'Fictional Group Member','Edit');form=page.getByRole('dialog',{name:'Edit member',exact:true});await form.getByLabel('Group',{exact:true}).selectOption('Kidz');await form.getByRole('button',{name:'Save member',exact:true}).click();await expect(form).toHaveCount(0);
 await navigate(page,'Groups');await expect(yw.locator('.group-count')).toHaveText('0');await expect(kidz.locator('.group-count')).toHaveText('1');
 await navigate(page,'Members');await action(page,'Fictional Group Member','View');const profile=page.getByRole('dialog',{name:'Member details',exact:true});
 await profile.getByRole('button',{name:'Archive member',exact:true}).click();await expect(profile.getByRole('button',{name:'Restore member',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');await navigate(page,'Groups');await expect(kidz).toContainText('0 active members');await expect(kidz.locator('.group-count')).toHaveText('1');
 await navigate(page,'Members');await page.getByLabel('Membership status',{exact:true}).selectOption('archived');await action(page,'Fictional Group Member','View');
 await profile.getByRole('button',{name:'Restore member',exact:true}).click();await expect(profile.getByRole('button',{name:'Archive member',exact:true})).toBeVisible();await page.keyboard.press('Escape');
 await navigate(page,'Groups');await expect(kidz).toContainText('1 active members');
 await navigate(page,'Members');await page.getByLabel('Membership status',{exact:true}).selectOption('active');await action(page,'Fictional Group Member','Delete');const confirmation=page.getByRole('dialog',{name:'Delete member?',exact:true});
 await confirmation.getByRole('button',{name:'Delete member',exact:true}).click();await expect(confirmation).toHaveCount(0);
 await navigate(page,'Groups');await expect(kidz.locator('.group-count')).toHaveText('0');expect(await church.rows('members')).toEqual([]);
});
