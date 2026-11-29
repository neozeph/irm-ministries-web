import {readFile} from 'node:fs/promises';
import type {Page} from '@playwright/test';
import {test,expect} from './business-fixture';
const endpoint='http://127.0.0.1:54329/rest/v1/rpc/export_church_rows';
async function startExport(page:Page,format:'CSV'|'PDF') {
 await page.getByRole('button',{name:'Export',exact:true}).click();
 await page.getByRole('menuitem',{name:'Export as '+format,exact:true}).click();
}
for(const width of [390,1440])test('Spec 009 complete multi-page member CSV remains intact at '+width+'px',async({page,church})=>{
 await page.setViewportSize({width,height:1000});await church.seedDashboardVisitors();
 const offsets:number[]=[];page.on('request',request=>{if(request.url()===endpoint)offsets.push(request.postDataJSON().p_offset);});
 await page.goto('/admin/members');await expect(page.getByRole('table',{name:'Members',exact:true})).toBeVisible();
 const downloaded=page.waitForEvent('download');await startExport(page,'CSV');const download=await downloaded;
 const text=await readFile((await download.path())!,'utf8');
 expect(download.suggestedFilename()).toMatch(/^irm-members-.*\.csv$/);
 expect(text.replace(/^\uFEFF/,'').split('\r\n').filter(Boolean)).toHaveLength(1205);
 expect(text).toContain('"Name","Group","Contact Number","Address","Status","Date Added"');
 expect(text).toContain('"Fictional Active Today"');expect(text).toContain('"Fictional Visitor 999"');expect(text).toContain('"Fictional Visitor Today"');
 expect(offsets).toEqual([0,500,1000]);
});
for(const format of ['CSV','PDF'] as const)test('Spec 009 sign-out stops later '+format+' pages and file work',async({page,church})=>{
 await church.seedDashboardVisitors();const offsets:number[]=[],downloads:string[]=[],fonts:string[]=[];
 page.on('request',request=>{if(request.url()===endpoint)offsets.push(request.postDataJSON().p_offset);if(request.resourceType()==='fetch'&&request.url().endsWith('/fonts/google-sans-flex-medium-pdf.ttf'))fonts.push(request.url());});
 page.on('download',download=>downloads.push(download.suggestedFilename()));
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route(endpoint,async route=>{await gate;await route.fallback();});
 try {
  await page.goto('/admin/members');await expect(page.getByRole('table',{name:'Members',exact:true})).toBeVisible();
  const first=page.waitForRequest(endpoint);await startExport(page,format);await first;
  await page.getByRole('button',{name:'Sign out',exact:true}).click();await expect(page).toHaveURL(/\/admin\/login$/);
  const late=page.waitForResponse(endpoint);release();await (await late).finished();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  expect(offsets).toEqual([0]);expect(downloads).toEqual([]);expect(fonts).toEqual([]);
  await expect(page.getByRole('heading',{name:'Welcome back.',exact:true})).toBeVisible();
 }finally{release();}
});
test('Spec 009 later-page export failure reports an error and downloads no partial CSV',async({page,church})=>{
 await church.seedDashboardVisitors();const offsets:number[]=[],downloads:string[]=[];
 page.on('download',download=>downloads.push(download.suggestedFilename()));
 await page.route(endpoint,async route=>{const offset=route.request().postDataJSON().p_offset;offsets.push(offset);
  if(offset===500)return route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({message:'Fictional later-page denial'})});
  return route.fallback();
 });
 await page.goto('/admin/members');await expect(page.getByRole('table',{name:'Members',exact:true})).toBeVisible();
 await startExport(page,'CSV');await expect(page.getByRole('status').filter({hasText:'Export could not be completed. Check your connection and administrator access.'})).toBeVisible();
 expect(offsets).toEqual([0,500]);expect(downloads).toEqual([]);
});
