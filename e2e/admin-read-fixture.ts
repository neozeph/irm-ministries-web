import type { Page, Route } from '@playwright/test';

// Fictional rows using the existing PostgREST/RPC contracts. Nothing leaves the browser fixture.
export async function installAdminReadFixture(page: Page) {
  const uuid = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const members = Array.from({ length: 5000 }, (_, i) => ({ id: uuid(i + 1), full_name: `Fictional Member ${String(i + 1).padStart(4, '0')}`, category_code: 'YWAP', status: i < 1200 ? 'visitor' : 'active', added_on: '2026-11-08', contact_number: null, address: null, created_at: '2026-11-08T00:00:00Z', updated_at: '2026-11-08T00:00:00Z' }));
  const services = Array.from({ length: 8 }, (_, i) => ({ id: uuid(10000 + i), date: i === 7 ? '2026-11-15' : `2026-11-0${i + 1}`, time: '08:00', count: i === 0 || i === 7 ? 1000 : 0, records: 1000 }));
  const giving = Array.from({ length: 1800 }, (_, i) => ({ id: uuid(20000 + i), giving_date: '2026-11-08', amount: 100, member_id: members[i].id, giving_type: 'Offering', giving_method: 'Cash', service_id: null, updated_at: '2026-11-08T00:00:00Z', giver_name: members[i].full_name }));
  const attendance = Array.from({ length: 2000 }, (_, i) => ({ id: uuid(30000 + i), member_id: members[i % 1000].id, service_id: services[i < 1000 ? 0 : 7].id, members: { full_name: members[i % 1000].full_name, category_code: 'YWAP' }, services: { service_date: services[i < 1000 ? 0 : 7].date } }));
  const church = { id: true, church_name: 'Fictional Benchmark Church', pastor: 'Fictional Test Pastor', address: 'Fictional test location', updated_at: '2026-11-08T00:00:00Z' };
  const metrics = { requests: [] as { path: string; method: string; bytes: number; search?: string }[], seriesActive: 0, seriesPeak: 0 };
  let failRoster = false;
  let failReport = false;
  let rosterGate: Promise<void> | undefined;
  const memberView = (m: typeof members[number]) => ({ id:m.id,name:m.full_name,category:m.category_code,status:m.status,addedOn:m.added_on,updatedAt:m.updated_at });
  const serviceRow = (s: typeof services[number]) => ({ id:s.id,service_date:s.date,service_time:s.time+':00',created_at:'2026-11-08T00:00:00Z' });
  const records = attendance.map(a => ({ id:a.id,service_id:a.service_id,member_id:a.member_id,is_present:true,created_at:'2026-11-08T00:00:00Z',updated_at:'2026-11-08T00:00:00Z' }));
  const filteredMembers = (search = '', group = '') => members.filter(m => m.full_name.toLowerCase().includes(search.trim().toLowerCase()) && (!group || m.category_code===group));
  await page.clock.setFixedTime(new Date('2026-11-19T08:00:00Z'));
  await page.route('**/rest/v1/**', async (route: Route) => {
    const url = new URL(route.request().url()), path = url.pathname, rpc = path.split('/').at(-1)!;
    let data: unknown, headers: Record<string, string> = {};
    const body = route.request().method() === 'POST' ? route.request().postDataJSON() : {};
    const offset = Number(url.searchParams.get('offset') ?? 0), size = Number(url.searchParams.get('limit') ?? 500);
    const series = path.endsWith('/giving_records') || path.endsWith('/service_attendance');
    if (rpc === 'church_dashboard') data = { date: '2026-11-19', church, members: 5000, activeMembers: 3800, monthlyVisitors:1200, weekAttendance: 1000, latestSunday: services[7], attendanceChange: 0, monthGiving: 180000, lastMonthGiving: 0, recentMembers: members.slice(0, 10).map(m => ({ id: m.id, name: m.full_name, group: 'YWAP', status: m.status, date: m.added_on })), attendanceTrend: services, givingTrend: [{ label: 'Nov 2026', value: 180000 }] };
    else if (rpc === 'church_report' || rpc === 'church_report_page') {
      if(failReport) return route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({message:'Fictional report failure'})});
      const pageNumber=Math.min(body.p_page??1,100);
      data = { month: body.p_month, church, totalGiving: 180000, averageAttendance: 250, newMembers: 5000, servicesHeld: 8, byType: [{ label: 'Offering', value: 180000 }], byMethod: [{ label: 'Cash', value: 180000 }], services,
        topAttendees:rpc==='church_report'?[]:members.slice((pageNumber-1)*10,pageNumber*10).map(m=>({id:m.id,name:m.full_name,group:m.category_code,count:2})),
        weeklyGiving:[{label:'1 Nov 2026',value:0},{label:'2–8 Nov 2026',value:180000},{label:'9–15 Nov 2026',value:0},{label:'16–22 Nov 2026',value:0},{label:'23–29 Nov 2026',value:0},{label:'30 Nov 2026',value:0}],attendeeTotal:1000,attendeePage:pageNumber };
    }
    else if (rpc === 'list_service_roster') {
      await rosterGate;
      if (failRoster) return route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({message:'Fictional roster failure'})});
      const rows=filteredMembers(body.p_search,body.p_group);
      const pageNumber=Math.min(body.p_page,Math.max(1,Math.ceil(rows.length/body.p_size)));
      const current=rows.slice((pageNumber-1)*body.p_size,pageNumber*body.p_size);
      data={members:current.map(memberView),records:records.filter(r=>r.service_id===body.p_service_id&&current.some(m=>m.id===r.member_id)).map(r=>({id:r.id,serviceId:r.service_id,memberId:r.member_id,isPresent:r.is_present,updatedAt:r.updated_at})),total:rows.length,page:pageNumber,memberTotal:members.length,presentTotal:records.filter(r=>r.service_id===body.p_service_id&&r.is_present).length};
    }
    else if (rpc === 'export_church_rows' && body.p_kind==='attendance') {
      const current=filteredMembers(body.p_search,body.p_group).slice(body.p_offset,body.p_offset+body.p_size);
      const service=services.find(s=>s.id===body.p_service_id)!;
      data=current.map(m=>({Member:m.full_name,Group:m.category_code,Status:records.some(r=>r.member_id===m.id&&r.service_id===service.id&&r.is_present)?'Present':'Absent','Service Date':service.date,'Service Time':service.time}));
    }
    else if (rpc === 'list_member_page') {
      const rows = members.filter(m => m.full_name.toLowerCase().includes(String(body.p_search).toLowerCase()));
      data = { rows: rows.slice((body.p_page - 1) * body.p_size, body.p_page * body.p_size), total: rows.length, page: body.p_page };
    } else if (rpc === 'list_giving') data = { rows: giving.slice(0, body.p_size), total: 1800, page: 1, summary: { total: 180000, tithe: 0, offering: 180000, loveGift: 0 } };
    else if (rpc === 'giving_options') data = members.filter(m=>m.full_name.toLowerCase().includes(String(body.p_search??'').toLowerCase())).slice(0,20).map(m=>({id:m.id,label:m.full_name}));
    else if (path.endsWith('/members')) {
      data = members.slice(offset, offset + size);
      if (route.request().method() === 'HEAD') { headers['content-range'] = '*/1200'; headers['access-control-expose-headers'] = 'Content-Range'; data = undefined; }
    } else if (path.endsWith('/services')) data = serviceRow(services.find(s=>s.id===url.searchParams.get('id')?.slice(3))!);
    else if (path.endsWith('/giving_records')) data = giving.slice(offset, offset + size).map(g => ({ id: g.id, giving_date: g.giving_date, amount: g.amount }));
    else if (path.endsWith('/service_attendance')) {
      if (route.request().method()==='POST') {
        const draft=route.request().postDataJSON();
        let record=records.find(r=>r.service_id===draft.service_id&&r.member_id===draft.member_id);
        if(!record){record={...draft,id:uuid(40000+records.length),created_at:'2026-11-19T08:00:00Z',updated_at:'2026-11-19T08:00:00Z'};records.push(record!);}
        record!.is_present=draft.is_present;data=record;
      } else {
        const serviceId=url.searchParams.get('service_id')?.slice(3);
        data=serviceId?records.filter(r=>r.service_id===serviceId).slice(offset,offset+size):attendance.slice(offset,offset+size);
      }
    }
    else return route.fallback();
    if (series) metrics.seriesPeak = Math.max(metrics.seriesPeak, ++metrics.seriesActive);
    // Intentional simulated API latency, not a UI wait. Assertions use actual completion state.
    await new Promise(resolve => setTimeout(resolve, 100));
    const response = data === undefined ? '' : JSON.stringify(data);
    await route.fulfill({ status: 200, contentType: 'application/json', headers, body: response });
    metrics.requests.push({ path, method: route.request().method(), bytes: Buffer.byteLength(response), search: body.p_search });
    if (series) metrics.seriesActive--;
  });
  return Object.assign(metrics,{
    setRosterFailure:(value:boolean)=>{failRoster=value;},
    setReportFailure:(value:boolean)=>{failReport=value;},
    holdRoster:(gate:Promise<void>)=>{rosterGate=gate;},
  });
}
