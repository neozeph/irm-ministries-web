import {test,expect} from './fixtures';
for(const width of [390,1440]) test('034 monthly PDF includes all ranking pages at '+width+'px',async({page,api})=>{
 expect(api.commands).toEqual([]);await page.setViewportSize({width,height:1000});
 const pages:number[]=[];
 await page.route('**/rest/v1/rpc/church_report_page',route=>{
  const body=route.request().postDataJSON();pages.push(body.p_page);
  const attendees=Array.from({length:21},(_,i)=>({id:String(i),name:'Fictional Member '+String(i+1).padStart(2,'0'),group:'YWAP',count:2}));
  return route.fulfill({json:{month:body.p_month,church:{id:true,church_name:'Fictional Church',pastor:'Fictional Pastor',address:'Fictional Address',updated_at:'2026-12-01T00:00:00Z'},totalGiving:150.3,averageAttendance:21,newMembers:21,servicesHeld:2,weeklyGiving:[{label:'Week 1',value:100.1},{label:'Week 2',value:50.2}],byType:[{label:'Tithe',value:150.3}],byMethod:[{label:'Cash',value:150.3}],services:[{id:'s1',date:'2026-12-01',time:'08:00',count:21},{id:'s2',date:'2026-12-08',time:'08:00',count:21}],topAttendees:attendees.slice((body.p_page-1)*10,body.p_page*10),attendeeTotal:21,attendeePage:body.p_page}});
 });
 await page.goto('/admin/reports');await expect(page.getByRole('button',{name:width<1024?'Export':'Export Report',exact:true})).toBeEnabled();
 if(width<1024) await page.getByRole('button',{name:'Export',exact:true}).click();
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export Report',exact:true}).click();
 const pdf=await download;await pdf.saveAs('test-results/monthly-report-'+width+'.pdf');
 expect(pages).toEqual([1,1,2,3]);expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
});
for(const width of [390,1440]) test('034 failed erase displays one visible toast at '+width+'px',async({page,api})=>{
 expect(api.commands).toEqual([]);await page.setViewportSize({width,height:1000});
 await page.route('**/rest/v1/church_settings?*',route=>route.fulfill({json:{id:true,church_name:'Fictional Church',pastor:'Fictional Pastor',address:'Fictional Address',updated_at:'2026-12-01T00:00:00Z'}}));
 await page.route('**/rest/v1/rpc/erase_church_records',route=>route.fulfill({status:400,json:{code:'21000',message:'DELETE requires a WHERE clause'}}));
 await page.goto('/admin/settings');await page.getByRole('button',{name:'Erase All Records',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Erase church records?',exact:true});
 await dialog.getByLabel(/Type ERASE CHURCH RECORDS/).fill('ERASE CHURCH RECORDS');
 await dialog.getByRole('button',{name:'Erase records',exact:true}).click();
 await expect(dialog).toHaveCount(0);
 const toast=page.locator('.app-toast').filter({hasText:'Operation could not be confirmed.'});
 await expect(toast).toHaveCount(1);await expect(toast).toBeVisible();
 await expect.poll(async()=>Math.round((await toast.boundingBox())?.y ?? -1)).toBeGreaterThanOrEqual(8);
 await expect(page.locator('.page-head + p.field-error')).toHaveCount(0);
 await page.screenshot({path:'test-results/settings-erase-toast-'+width+'.png',fullPage:true});
});
