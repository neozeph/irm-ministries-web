import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { test as base, expect } from './fixtures';

const admin = '11111111-1111-4111-8111-111111111111';
type Row = Record<string, unknown>;
const rpcArguments: Record<string, string[]> = {
  user_management_access: [], get_admin_access: [], get_my_admin_profile: [], church_dashboard: [], member_group_summary: [],
  list_member_page: ['p_search','p_group','p_status','p_page','p_size'],
  list_service_page: ['p_page','p_size'],
  list_service_period_page: ['p_from','p_to','p_page','p_size'],
  list_service_roster: ['p_service_id','p_search','p_group','p_page','p_size'],
  list_giving: ['p_search','p_from','p_to','p_page','p_size'],
  giving_options: ['p_kind','p_search'],
  save_giving_v2: ['p_id','p_expected_updated_at','p_service_id','p_giving_date','p_member_id','p_giving_type','p_amount','p_giving_method'],
  delete_giving: ['p_id','p_expected_updated_at'],
  church_report_page: ['p_month','p_page','p_size'],
  export_church_rows: ['p_kind','p_from','p_to','p_search','p_group','p_status','p_service_id','p_offset','p_size'],
  delete_service: ['p_service_id'],
  delete_member: ['p_member_id','p_expected_updated_at'],
};

export const test = base.extend<{ church: {
  rows: (table: 'members' | 'services' | 'service_attendance' | 'giving_records' | 'audit_logs') => Promise<Row[]>;
  seedServicePeriod: () => Promise<void>;
  seedDashboardVisitors: () => Promise<void>;
  changeMember: (id: string, name: string) => Promise<void>;
  revoke: () => Promise<void>;
} }>({
  church: async ({ context, page, api }, use) => {
    const db = new PGlite();
    const unexpected: string[] = [];
    try {
      await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
        create schema auth;create table auth.users(id uuid primary key);
        create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
        create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;
        grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
      for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort())
        await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'));
      await db.exec(`insert into auth.users values('${admin}');select set_config('app.audit_reason','Fictional core browser test',false);
        insert into public.profiles(auth_user_id,display_name,is_active)values('${admin}','Fictional Test Administrator',true);
        select set_config('request.jwt.claim.sub','${admin}',false);set role authenticated;`);
      api.operator = false;
      // Keep the calendar repeatable while letting notification timers advance normally.
      await page.clock.install({time:new Date('2020-11-19T08:00:00Z')});

      await context.route('http://127.0.0.1:54329/rest/v1/**', async route => {
        const request = route.request(), url = new URL(request.url()), name = url.pathname.split('/').at(-1)!;
        const method = request.method();
        const body: Row = ['POST','PATCH'].includes(method) ? request.postDataJSON() : {};
        const reply = (data: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
        const query = async (sql: string, args: unknown[] = []) => (await db.query<Row>(sql, args)).rows.map(row =>
          Object.fromEntries(Object.entries(row).map(([key,value]) => [key,value instanceof Date
            ? ['added_on','service_date','giving_date'].includes(key) ? value.toISOString().slice(0,10) : value.toISOString()
            : value])));
        const singular = (rows: Row[]) => request.headers().accept?.includes('application/vnd.pgrst.object+json')
          ? rows.length === 1 ? reply(rows[0]) : reply({ code:'PGRST116',message:'Expected exactly one row' },406)
          : reply(rows);
        const checkFields = (allowed: string[]) => {
          if (!body || Array.isArray(body) || Object.keys(body).some(key => !allowed.includes(key)))
            throw new Error('Unsupported request fields');
        };
        try {
          if (!url.pathname.includes('/rpc/')) {
            const projections: Record<string,string> = {
              members: 'id,full_name,category_code,status,added_on,updated_at,contact_number,address',
              services: 'id,service_date,service_time,created_at',
              service_attendance: 'id,service_id,member_id,is_present,updated_at,created_at',
            };
            if (url.searchParams.get('select') !== projections[name]) throw new Error('Unsupported table projection');
            const allowed = method === 'GET' ? ['select','id','order','offset','limit']
              : name === 'members' ? ['select','id','updated_at']
              : name === 'service_attendance' ? ['select','on_conflict'] : ['select'];
            if ([...url.searchParams.keys()].some(key => !allowed.includes(key))) throw new Error('Unsupported table query');
            if (method !== 'GET') {
              const preferences = (request.headers().prefer ?? '').split(',').map(value => value.trim());
              if (!preferences.includes('return=representation')) throw new Error('Returning mutation required');
              if (name === 'service_attendance' && !preferences.includes('resolution=merge-duplicates'))
                throw new Error('Attendance must update existing records');
            }
          }
          if (url.pathname.includes('/rpc/') && Object.hasOwn(rpcArguments,name) && method === 'POST') {
            const allowed = rpcArguments[name];checkFields(allowed);
            const keys = allowed.filter(key => body[key] !== undefined);
            const sql = `select to_jsonb(public.${name}(${keys.map((key,i)=>key+' => $'+(i+1)).join(',')})) as data`;
            const result = await query(sql, keys.map(key => body[key]));
            // get_admin_access is a set-returning function; other RPCs return scalar/composite JSON.
            if (name === 'get_admin_access') return reply(result.map(row => row.data));
            return reply(result[0]?.data ?? null);
          }
          if (name === 'members') {
            if (method === 'GET') {
              const id = url.searchParams.get('id')?.replace(/^eq\./,'');
              return singular(await query('select * from public.members where ($1::uuid is null or id=$1) order by full_name,id offset $2 limit $3',
                [id ?? null,Number(url.searchParams.get('offset') ?? 0),Number(url.searchParams.get('limit') ?? 500)]));
            }
            const allowed = ['full_name','category_code','added_on','contact_number','address','status'];checkFields(allowed);
            const keys = allowed.filter(key => body[key] !== undefined);
            if (method === 'POST') return singular(await query(`insert into public.members(${keys.join(',')}) values(${keys.map((_,i)=>'$'+(i+1)).join(',')}) returning *`, keys.map(key => body[key])));
            if (method === 'PATCH') {
              const id = url.searchParams.get('id'), revision = url.searchParams.get('updated_at');
              if (!id?.startsWith('eq.') || !revision?.startsWith('eq.')) throw new Error('Revision-scoped member update required');
              return singular(await query(`update public.members set ${keys.map((key,i)=>key+'=$'+(i+1)).join(',')} where id=$${keys.length+1} and updated_at=$${keys.length+2} returning *`,
                [...keys.map(key => body[key]),id.slice(3),revision.slice(3)]));
            }
          }
          if (name === 'services') {
            if (method === 'GET') return singular(await query('select * from public.services where id=$1', [url.searchParams.get('id')?.replace(/^eq\./,'')]));
            if (method === 'POST') {
              checkFields(['service_date','service_time']);
              return singular(await query('insert into public.services(service_date,service_time)values($1,$2)returning *',[body.service_date,body.service_time]));
            }
          }
          if (name === 'service_attendance' && method === 'POST') {
            checkFields(['service_id','member_id','is_present']);
            if (url.searchParams.get('on_conflict') !== 'service_id,member_id') throw new Error('Attendance identity required');
            return singular(await query(`insert into public.service_attendance(service_id,member_id,is_present)values($1,$2,$3)
              on conflict(service_id,member_id)do update set is_present=excluded.is_present returning *`,[body.service_id,body.member_id,body.is_present]));
          }
          unexpected.push(method+' '+url.pathname);return reply({message:'Unsupported fictional transport'},400);
        } catch (failure) {
          const error = failure as { code?: string; message?: string };
          if (!error.code) unexpected.push(error.message ?? 'Unknown transport error');
          return reply({code:error.code ?? 'HARNESS',message:error.message},error.code==='PT409'||error.code==='23505'?409:error.code==='42501'?403:400);
        }
      });

      await use({
        // Test inspection only. SET LOCAL restores the application role on commit,
        // and the transaction keeps concurrent HTTP queries outside this owner scope.
        rows: async table => db.transaction(async tx => {
          await tx.exec('set local role none');
          return (await tx.query<{data:Row}>(`select to_jsonb(t)as data from public.${table} t order by id`)).rows.map(row=>row.data);
        }),
        seedDashboardVisitors: async () => {
          await db.exec(`insert into public.members(full_name,category_code,status,added_on)
            select 'Fictional Visitor '||n,'YWAP','visitor',date_trunc('month',now() at time zone 'Asia/Manila')::date from generate_series(1,1200)n;
            insert into public.members(full_name,category_code,status,added_on)values
            ('Fictional Visitor Today','YWAP','visitor',(now() at time zone 'Asia/Manila')::date),
            ('Fictional Prior Visitor','YWAP','visitor',date_trunc('month',now() at time zone 'Asia/Manila')::date-1),
            ('Fictional Active Today','YWAP','active',(now() at time zone 'Asia/Manila')::date),
            ('Fictional Archived Today','YWAP','archived',(now() at time zone 'Asia/Manila')::date);`);
        },
        seedServicePeriod: async () => {
          await db.exec(`insert into public.members(full_name,category_code,added_on)
            select 'Fictional Member '||n,'YWAP','2020-01-01' from generate_series(1,1200)n;
            insert into public.services(service_date,service_time)
            select '2020-11-01'::date+n,'08:00' from generate_series(0,11)n;
            insert into public.services(service_date,service_time) values('2020-10-31','08:00'),('2020-12-01','08:00');
            insert into public.service_attendance(service_id,member_id,is_present)
            select s.id,m.id,true from public.services s cross join(select id from public.members order by full_name,id limit 1000)m;`);
        },
        changeMember: async (id,name) => { await db.query('update public.members set full_name=$1 where id=$2',[name,id]); },
        revoke: async () => {
          await db.transaction(async tx => {
            await tx.exec("set local role none;select set_config('app.audit_reason','Fictional approval revoked',true);update public.profiles set is_active=false;");
          });
          api.active=false;
        },
      });
      expect(unexpected,'Unsupported requests must not become fake successes').toEqual([]);
      expect(api.commands).toEqual([]);
    } finally {
      await page.close();
      await context.unroute('http://127.0.0.1:54329/rest/v1/**');
      await db.close();
    }
  },
});

export { expect };
