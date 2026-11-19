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
  await page.clock.setFixedTime(new Date('2026-11-19T08:00:00Z'));
  await page.route('**/rest/v1/**', async (route: Route) => {
    const url = new URL(route.request().url()), path = url.pathname, rpc = path.split('/').at(-1)!;
    let data: unknown, headers: Record<string, string> = {};
    const body = route.request().method() === 'POST' ? route.request().postDataJSON() : {};
    const offset = Number(url.searchParams.get('offset') ?? 0), size = Number(url.searchParams.get('limit') ?? 500);
    const series = path.endsWith('/giving_records') || path.endsWith('/service_attendance');
    if (rpc === 'church_dashboard') data = { date: '2026-11-19', church, members: 5000, activeMembers: 3800, weekAttendance: 1000, latestSunday: services[7], attendanceChange: 0, monthGiving: 180000, lastMonthGiving: 0, recentMembers: members.slice(0, 10).map(m => ({ id: m.id, name: m.full_name, group: 'YWAP', status: m.status, date: m.added_on })), attendanceTrend: services, givingTrend: [{ label: 'Nov 2026', value: 180000 }] };
    else if (rpc === 'church_report') data = { month: body.p_month, church, totalGiving: 180000, averageAttendance: 250, newMembers: 5000, servicesHeld: 8, byType: [{ label: 'Offering', value: 180000 }], byMethod: [{ label: 'Cash', value: 180000 }], services, topAttendees: [], weeklyGiving: [] };
    else if (rpc === 'list_member_page') {
      const rows = members.filter(m => m.full_name.toLowerCase().includes(String(body.p_search).toLowerCase()));
      data = { rows: rows.slice((body.p_page - 1) * body.p_size, body.p_page * body.p_size), total: rows.length, page: body.p_page };
    } else if (rpc === 'list_giving') data = { rows: giving.slice(0, body.p_size), total: 1800, page: 1, summary: { total: 180000, tithe: 0, offering: 180000, loveGift: 0 } };
    else if (rpc === 'giving_options') data = members.filter(m=>m.full_name.toLowerCase().includes(String(body.p_search??'').toLowerCase())).slice(0,20).map(m=>({id:m.id,label:m.full_name}));
    else if (path.endsWith('/members')) {
      data = members.slice(0, 1200).slice(offset, offset + size).map(m => ({ id: m.id, status: m.status, added_on: m.added_on }));
      if (route.request().method() === 'HEAD') { headers['content-range'] = '*/1200'; headers['access-control-expose-headers'] = 'Content-Range'; data = undefined; }
    } else if (path.endsWith('/giving_records')) data = giving.slice(offset, offset + size).map(g => ({ id: g.id, giving_date: g.giving_date, amount: g.amount }));
    else if (path.endsWith('/service_attendance')) data = attendance.slice(offset, offset + size);
    else return route.fallback();
    if (series) metrics.seriesPeak = Math.max(metrics.seriesPeak, ++metrics.seriesActive);
    // Intentional simulated API latency, not a UI wait. Assertions use actual completion state.
    await new Promise(resolve => setTimeout(resolve, 100));
    const response = data === undefined ? '' : JSON.stringify(data);
    await route.fulfill({ status: 200, contentType: 'application/json', headers, body: response });
    metrics.requests.push({ path, method: route.request().method(), bytes: Buffer.byteLength(response), search: body.p_search });
    if (series) metrics.seriesActive--;
  });
  return metrics;
}
