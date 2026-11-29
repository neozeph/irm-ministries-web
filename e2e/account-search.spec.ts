import {test,expect,account} from './fixtures';
const endpoint='http://127.0.0.1:54329/rest/v1/rpc/list_admin_accounts';
for(const width of [390,1440])test('Spec 010 account typing makes one committed search request at '+width+'px',async({page,api})=>{
 api.operator=false;api.rows=Array.from({length:24},(_,i)=>({...account('Alex','active'),id:'30000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),username:'Fictional '+(i<12?'Alex ':'Blair ')+String(i%12+1).padStart(2,'0')}));
 await page.setViewportSize({width,height:1000});const reads:Record<string,unknown>[]=[];
 page.on('request',request=>{if(request.url()===endpoint)reads.push(request.postDataJSON());});
 await page.goto('/admin/users');await expect(page.getByRole('row',{name:/Fictional Alex 01/})).toBeVisible();
 await page.getByRole('button',{name:'Next page',exact:true}).click();await expect(page.getByText('Page 2 of 3',{exact:true})).toBeVisible();
 const input=page.getByLabel('Search administrators',{exact:true});await input.pressSequentially('Fictional Alex',{delay:15});
 await expect(input).toHaveValue('Fictional Alex');await expect(input).toBeFocused();
 await expect.poll(()=>reads.at(-1)?.p_search).toBe('Fictional Alex');await expect(page.getByText('Page 1 of 2',{exact:true})).toBeVisible();
 expect(reads).toEqual([{p_search:'',p_status:'',p_page:1,p_size:10},{p_search:'',p_status:'',p_page:2,p_size:10},{p_search:'Fictional Alex',p_status:'',p_page:1,p_size:10}]);
 await expect(page.getByRole('button',{name:'Invite administrator',exact:true})).toBeDisabled();
 await page.getByLabel('Account status',{exact:true}).selectOption('inactive');
 await expect(page.getByText('No matching administrator accounts.',{exact:true})).toBeVisible();
 expect(reads.at(-1)).toEqual({p_search:'Fictional Alex',p_status:'group:inactive',p_page:1,p_size:10});
 await input.fill('');await expect.poll(()=>reads.at(-1)?.p_search).toBe('');
 expect(reads.at(-1)).toEqual({p_search:'',p_status:'group:inactive',p_page:1,p_size:10});expect(api.commands).toEqual([]);
});

test('Spec 010 late previous search cannot replace newer account results',async({page,api})=>{
 const reads:string[]=[];let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route(endpoint,async route=>{const term=route.request().postDataJSON().p_search;reads.push(term);if(term==='Alex')await gate;return route.fallback();});
 try{
  await page.goto('/admin/users');await expect(page.getByText('Fictional Alex',{exact:true})).toBeVisible();
  const input=page.getByLabel('Search administrators',{exact:true});await input.fill('Alex');await expect.poll(()=>reads.includes('Alex')).toBe(true);
  await input.fill('Blair');await expect(page.getByText('Fictional Blair',{exact:true})).toBeVisible();
  const late=page.waitForResponse(response=>response.url()===endpoint&&response.request().postDataJSON().p_search==='Alex');release();await (await late).finished();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await expect(page.getByText('Fictional Blair',{exact:true})).toBeVisible();await expect(page.getByText('Fictional Alex',{exact:true})).toHaveCount(0);await expect(input).toBeFocused();expect(api.commands).toEqual([]);
 }finally{release();}
});

test('Spec 010 logout cancels an uncommitted search timer',async({page,api})=>{
 const reads:string[]=[];page.on('request',request=>{if(request.url()===endpoint)reads.push(request.postDataJSON().p_search);});
 await page.goto('/admin/users');await expect(page.getByText('Fictional Alex',{exact:true})).toBeVisible();
 await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
 await page.getByLabel('Search administrators',{exact:true}).fill('Pending search');
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await expect(page).toHaveURL(/\/admin\/login$/);
 await page.clock.runFor(300);await page.clock.resume();
 expect(reads).toEqual(['']);expect(api.commands).toEqual([]);await expect(page.getByRole('heading',{name:'Welcome back.',exact:true})).toBeVisible();
});
