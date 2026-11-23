import {expect,it,vi,beforeEach} from 'vitest';
import {analyticsRepository} from './apiAnalytics';
const rpc=vi.hoisted(()=>vi.fn());
vi.mock('./supabase',()=>({getSupabase:()=>({rpc})}));
beforeEach(()=>rpc.mockReset());
it('007 reads visitor totals and preserves all six giving months in one summary',async()=>{
 const givingTrend=Array.from({length:6},(_,i)=>({label:String(i),value:0}));
 const data={date:'2027-01-01',latestSunday:null,givingTrend,members:7,monthlyVisitors:2};
 rpc.mockResolvedValue({data,error:null});
 expect(await analyticsRepository.dashboard()).toEqual(data);
 expect(rpc).toHaveBeenCalledExactlyOnceWith('church_dashboard');
});
it.each([undefined,null,-1,1.5,'2',NaN,Number.MAX_SAFE_INTEGER+1])('007 refuses missing/invalid visitor count %s',async monthlyVisitors=>{
 rpc.mockResolvedValue({data:{date:'2026-11-12',latestSunday:null,monthlyVisitors},error:null});
 await expect(analyticsRepository.dashboard()).rejects.toThrow(/Dashboard/);
});
it('007 accepts a confirmed zero and preserves summary failures',async()=>{
 rpc.mockResolvedValueOnce({data:{date:'2026-11-12',latestSunday:null,monthlyVisitors:0},error:null});
 expect((await analyticsRepository.dashboard()).monthlyVisitors).toBe(0);
 rpc.mockResolvedValueOnce({data:null,error:{message:'private diagnostic'}});
 await expect(analyticsRepository.dashboard()).rejects.toThrow('Dashboard could not be loaded.');
});
