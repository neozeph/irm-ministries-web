// @vitest-environment node
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const requests:Record<string,unknown>[]=[];
let active=true,pageSize=500,total=1001,failAt=-1;
let started:()=>void,release:()=>void,hold:Promise<void>|undefined;
beforeEach(()=>{
 vi.resetModules();requests.length=0;active=true;pageSize=500;total=1001;failAt=-1;hold=undefined;
 vi.stubEnv('VITE_SUPABASE_URL','http://127.0.0.1:54329');vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY','fictional-key');
 vi.stubGlobal('fetch',async(input:RequestInfo|URL,init?:RequestInit)=>{
  const url=input instanceof Request?input.url:String(input);if(!url.endsWith('/rpc/export_church_rows'))throw Error('Unexpected request');
  const body=JSON.parse(String(init?.body??'{}'));requests.push(body);
  if(hold){started();await hold;}
  if(body.p_offset===failAt)return new Response(JSON.stringify({message:'private diagnostic'}),{status:403});
  const count=Math.max(0,Math.min(pageSize,total-body.p_offset));
  return new Response(JSON.stringify(Array.from({length:count},(_,i)=>({Name:'Fictional '+(body.p_offset+i+1),Group:'YWAP','Contact Number':null,Address:null,Status:'active','Date Added':'2020-01-01'}))),{status:200,headers:{'Content-Type':'application/json'}});
 });
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('009 exports every page with unchanged filters and column ordering',async()=>{
 const {loadExport}=await import('./apiExports');
 const result=await loadExport('members',{search:'Fictional',group:'YWAP',status:'active',from:'2020-01-01',to:'2020-11-30'});
 expect(result?.headers).toEqual(['Name','Group','Contact Number','Address','Status','Date Added']);
 expect(result?.rows).toHaveLength(1001);expect(result?.rows[500]).toEqual(['Fictional 501','YWAP','','','active','2020-01-01']);
 expect(result?.rows[1000][0]).toBe('Fictional 1001');
 expect(requests.map(request=>request.p_offset)).toEqual([0,500,1000]);
 for(const request of requests)expect(request).toMatchObject({p_kind:'members',p_search:'Fictional',p_group:'YWAP',p_status:'active',p_from:'2020-01-01',p_to:'2020-11-30',p_size:500});
});
it('009 makes no request when cancelled before loading',async()=>{
 const {loadExport}=await import('./apiExports');active=false;
 expect(await loadExport('members',{},()=>active)).toBeUndefined();expect(requests).toEqual([]);
});
it.each([500,3])('009 discards a held %s-row response after cancellation without reading another page',async count=>{
 total=count===500?1001:3;let notify!:()=>void;const requested=new Promise<void>(resolve=>{notify=resolve;});started=notify;hold=new Promise<void>(resolve=>{release=resolve;});
 const {loadExport}=await import('./apiExports');const result=loadExport('members',{},()=>active);
 await requested;active=false;release();expect(await result).toBeUndefined();expect(requests.map(request=>request.p_offset)).toEqual([0]);
});
it('009 rejects a later-page failure without returning a partial export',async()=>{
 failAt=500;const {loadExport}=await import('./apiExports');
 await expect(loadExport('members',{})).rejects.toThrow('Export unavailable');expect(requests.map(request=>request.p_offset)).toEqual([0,500]);
});
