import {test,expect} from './business-fixture';

function visitors(page:import('@playwright/test').Page) {
 return page.locator('.dashboard-stat').filter({has:page.getByText('Visitors',{exact:true})}).locator('dd');
}
for(const width of [390,1440])test('Spec 007 dashboard counts real SQL visitors in one request at '+width+'px',async({page,church})=>{
 await page.setViewportSize({width,height:1000});
 const reads:string[]=[];
 page.on('request',request=>{
  const url=new URL(request.url());
  if(url.pathname.startsWith('/rest/v1/')&&!['get_admin_access','get_my_admin_profile','user_management_access'].includes(url.pathname.split('/').at(-1)!))reads.push(url.pathname);
 });
 await page.goto('/admin');await expect(visitors(page)).toHaveText('0');
 expect(reads).toEqual(['/rest/v1/rpc/church_dashboard']);
 await church.seedDashboardVisitors();reads.length=0;
 await page.reload();await expect(visitors(page)).toHaveText('1201');
 expect(reads).toEqual(['/rest/v1/rpc/church_dashboard']);
 await expect(page.locator('.dashboard-stat').filter({has:page.getByText('Members',{exact:true})}).locator('dd')).toHaveText('1204');
 const attendance=page.locator('.dashboard-stat').filter({has:page.getByText('Sunday Attendance',{exact:true})});
 await expect(attendance.locator('dd')).toHaveText('—');
 await expect(attendance.locator('.metric-trend')).toHaveCount(0);
});

test('Spec 007 failed dashboard request hides metrics and retries the real SQL summary',async({page,church})=>{
 await church.seedDashboardVisitors();
 const endpoint='http://127.0.0.1:54329/rest/v1/rpc/church_dashboard';
 await page.route(endpoint,route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({message:'Fictional summary unavailable'})}));
 await page.goto('/admin');await expect(page.getByRole('alert')).toContainText('Dashboard could not be loaded.');
 await expect(visitors(page)).toHaveCount(0);
 await page.unroute(endpoint);await page.getByRole('button',{name:'Retry',exact:true}).click();
 await expect(visitors(page)).toHaveText('1201');
});
