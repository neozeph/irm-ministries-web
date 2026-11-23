import {test,expect} from './business-fixture';

for(const width of [390,1440])test('Spec 006 service period pages stay bounded and reset at '+width+'px',async({page,church})=>{
  await page.setViewportSize({width,height:1000});
  await church.seedServicePeriod();
  const requests:{url:string;body:Record<string,unknown>}[]=[];
  const responses:Promise<number>[]=[];
  page.on('request',request=>{
    if(request.url().includes('/rest/v1/'))requests.push({url:request.url(),body:request.method()==='POST'?request.postDataJSON():{}});
  });
  page.on('response',response=>{
    if(response.url().endsWith('/rpc/list_service_period_page'))responses.push(response.body().then(body=>body.length));
  });
  await page.goto('/admin/attendance');
  await expect(page.getByRole('table',{name:'Services',exact:true})).toBeVisible();
  await page.getByLabel('Year',{exact:true}).fill('2020');
  await page.getByLabel('Month',{exact:true}).selectOption('11');
  await expect(page.getByText('1–10 of 12',{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/Open service/})).toHaveCount(10);
  await expect(page.getByRole('table',{name:'Services',exact:true})).toContainText('1000 / 1200');
  await expect(page.getByRole('link',{name:'Open service 2020-11-12 08:00',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Next page',exact:true}).click();
  await expect(page.getByText('11–12 of 12',{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/Open service/})).toHaveCount(2);
  await expect(page.getByRole('link',{name:'Open service 2020-11-01 08:00',exact:true})).toBeVisible();
  await page.getByLabel('Month',{exact:true}).selectOption('12');
  await expect(page.getByRole('link',{name:'Open service 2020-12-01 08:00',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/Open service/})).toHaveCount(1);
  await page.getByLabel('Month',{exact:true}).selectOption('02');
  await expect(page.getByText('No services in this period',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Reset service filters',exact:true}).click();
  await expect(page.getByText('1–10 of 14',{exact:true})).toBeVisible();
  const november=requests.filter(request=>request.url.endsWith('/rpc/list_service_period_page')&&request.body.p_from==='2020-11-01');
  expect(november.map(request=>request.body)).toEqual([
    {p_from:'2020-11-01',p_to:'2020-11-30',p_page:1,p_size:10},
    {p_from:'2020-11-01',p_to:'2020-11-30',p_page:2,p_size:10},
  ]);
  expect(requests.filter(request=>/\/(members|services|service_attendance)(\?|$)/.test(request.url))).toEqual([]);
  const sizes=await Promise.all(responses);expect(sizes.length).toBeGreaterThanOrEqual(4);
  expect(Math.max(...sizes)).toBeLessThan(4000);
});

test('Spec 006 failed period read shows retry without invented zero totals',async({page,church})=>{
  await church.seedServicePeriod();await page.goto('/admin/attendance');
  await expect(page.getByRole('table',{name:'Services',exact:true})).toBeVisible();
  const endpoint='http://127.0.0.1:54329/rest/v1/rpc/list_service_period_page';
  await page.route(endpoint,route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({message:'Fictional read failure'})}));
  await page.getByLabel('Year',{exact:true}).fill('2020');
  await expect(page.getByText('Services could not be loaded. Check your connection and retry.',{exact:true})).toBeVisible();
  await expect(page.getByText('No services in this period',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('table',{name:'Services',exact:true})).toHaveCount(0);
  await page.unroute(endpoint);await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(page.getByText('1–10 of 14',{exact:true})).toBeVisible();
});
