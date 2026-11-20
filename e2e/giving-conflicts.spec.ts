import { test, expect } from './fixtures';
import { installAdminReadFixture } from './admin-read-fixture';

for(const width of [390,1440]) test(`a stale Giving draft is retained and explicitly reloads latest values at ${width}px`,async({page,api})=>{
 await page.setViewportSize({width,height:900});
 await installAdminReadFixture(page);let amount=100,reads=0,saves=0;
 const row=()=>({id:'10000000-0000-4000-8000-000000020000',giving_date:'2026-11-16',service_id:null,member_id:null,giving_type:'Offering',giving_method:'Cash',amount,updated_at:amount===100?'2026-11-16T00:00:00Z':'2026-11-16T01:00:00Z',giver_name:'Anonymous'});
 await page.route('**/rest/v1/rpc/list_giving',route=>{reads++;return route.fulfill({json:{rows:[row()],total:1,page:1,summary:{total:amount,tithe:0,offering:amount,loveGift:0}}});});
 await page.route('**/rest/v1/rpc/save_giving_v2',route=>{
  saves++;expect(route.request().postDataJSON()).toMatchObject({p_expected_updated_at:'2026-11-16T00:00:00Z',p_amount:130,p_giving_date:'2026-11-16'});
  expect(route.request().postDataJSON().p_service_id).toBeUndefined();
  return route.fulfill({status:409,json:{code:'PT409',message:'Private raw conflict detail',details:'private detail',hint:'private hint'}});
 });
 await page.goto('/admin/giving');await page.getByRole('button',{name:/Edit Anonymous giving/}).click();
 amount=125;await page.getByLabel('Amount (₱)').fill('130');await page.getByRole('button',{name:'Save giving',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('This receipt changed or is no longer available');
 await expect(page.getByLabel('Amount (₱)')).toHaveValue('130');await expect(page.getByRole('button',{name:'Save giving',exact:true})).toBeDisabled();
 await expect(page.getByText(/Private raw|private detail|private hint/)).toHaveCount(0);expect(saves).toBe(1);
 await page.getByRole('dialog').screenshot({path:`test-results/giving-conflict-draft-${width}.png`});
 await page.getByRole('button',{name:'Close draft and refresh',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByTestId('giving-total')).toContainText('125.00');expect(reads).toBeGreaterThanOrEqual(2);
 await page.getByRole('button',{name:/Edit Anonymous giving/}).click();await expect(page.getByLabel('Amount (₱)')).toHaveValue('125.00');
 await expect(page.getByRole('button',{name:'Save giving',exact:true})).toBeEnabled();expect(saves).toBe(1);expect(api.commands).toEqual([]);
});

test('an interrupted Giving save keeps an uncertain outcome and never retries automatically',async({page,api})=>{
 await installAdminReadFixture(page);let saves=0;
 await page.route('**/rest/v1/rpc/save_giving_v2',route=>{saves++;return route.abort('failed');});
 await page.goto('/admin/giving');await page.getByRole('button',{name:/Edit Fictional Member 0001 giving/}).click();
 await page.getByLabel('Amount (₱)').fill('130');await page.getByRole('button',{name:'Save giving',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Save could not be confirmed');
 await expect(page.getByLabel('Amount (₱)')).toHaveValue('130');
 await expect(page.getByRole('button',{name:'Close draft and refresh'})).toHaveCount(0);
 expect(saves).toBe(1);expect(api.commands).toEqual([]);
});

for(const [code,message] of [['42501','Your administrator access could not be verified'],['22023','Invalid giving details'],['P0001','Save could not be confirmed'],['23505','Save could not be confirmed']] as const)
test(`Giving save handles ${code} safely without losing a draft`,async({page,api})=>{
 await installAdminReadFixture(page);let saves=0;
 await page.route('**/rest/v1/rpc/save_giving_v2',route=>{saves++;return route.fulfill({status:code==='42501'?403:400,json:{code,message:'Private provider detail'}});});
 await page.goto('/admin/giving');await page.getByRole('button',{name:/Edit Fictional Member 0001 giving/}).click();
 await page.getByLabel('Amount (₱)').fill('130');await page.getByRole('button',{name:'Save giving',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText(message);await expect(page.getByLabel('Amount (₱)')).toHaveValue('130');
 await expect(page.getByText('Private provider detail')).toHaveCount(0);await expect(page.getByRole('button',{name:'Close draft and refresh'})).toHaveCount(0);
 expect(saves).toBe(1);expect(api.commands).toEqual([]);
});
