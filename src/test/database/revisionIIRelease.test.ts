// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
const db = new PGlite();
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const admin = id(1), member = id(2), service = id(3), receipt = id(4), unapproved = id(5), inactive = id(6);
type Row = Record<string, unknown>;
type Backup = {
    format: string;
    version: number;
    exportedAt: string;
    church: Row;
    groups: Row[];
    members: Row[];
    services: Row[];
    attendance: Row[];
    giving: Row[];
};
let base: Backup;
let sequence = 100;
async function preview(b: unknown) { return (await db.query<{
    p: Record<string, {
        new: number;
        conflicts: number;
    }>;
}>('select public.preview_church_restore($1::jsonb)p', [JSON.stringify(b)])).rows[0].p; }
async function restore(b: unknown, profile = false, revision?: string) { return db.query('select public.restore_church_backup($1::jsonb,$2,$3,$4)', [JSON.stringify(b), 'RESTORE CHURCH BACKUP', profile, revision ?? null]); }
async function state() { await db.exec("reset role"); try {
    return (await db.query<{
        s: unknown;
    }>(`select jsonb_build_object('members',(select jsonb_agg(to_jsonb(m)order by id)from public.members m),'services',(select jsonb_agg(to_jsonb(s)order by id)from public.services s),'attendance',(select jsonb_agg(to_jsonb(a)order by id)from public.service_attendance a),'giving',(select jsonb_agg(to_jsonb(g)order by id)from public.giving_records g),'audit',(select count(*)from public.audit_logs))s`)).rows[0].s;
}
finally {
    await db.exec('set role authenticated');
} }
function candidate(amount: unknown = 12.34) { const b = structuredClone(base); b.giving = [{ ...b.giving[0], id: id(sequence++), member_id: null, service_id: null, amount }]; return b; }
beforeAll(async () => {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
    for (const f of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort())
        await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
    await db.exec(`insert into auth.users values('${admin}'),('${unapproved}'),('${inactive}');select set_config('app.audit_reason','Disposable release test',false);insert into public.profiles(auth_user_id,display_name,is_active)values('${admin}','Test Admin',true),('${inactive}','Inactive Admin',false);select set_config('request.jwt.claim.sub','${admin}',false);insert into public.members(id,full_name,category_code,added_on,contact_number)values('${member}','Test Member','YWAP','2026-01-01','09123456789');insert into public.services(id,service_date,service_time)values('${service}','2026-01-05','08:00');insert into public.service_attendance(id,service_id,member_id,is_present)values('${id(7)}','${service}','${member}',true);insert into public.giving_records(id,giving_date,member_id,giving_type,amount)values('${receipt}','2026-01-05','${member}','Tithe',100);set role authenticated;`);
    base = (await db.query<{
        b: Backup;
    }>('select public.download_church_backup()b')).rows[0].b;
}, 30000);
beforeEach(async () => { await db.exec(`reset role;select set_config('request.jwt.claim.sub','${admin}',false);set role authenticated;`); });
afterAll(async () => { await db.close(); });
it.each(['00:00:00', '08:00:00', '13:30:00', '23:59:00'])('accepts canonical exported service time %s', async time => {
    expect(base.services[0].service_time).toBe('08:00:00');
    const b = candidate();
    b.services[0].service_time = time;
    await expect(preview(b)).resolves.toHaveProperty('services');
});
it.each(['8:00 AM', '8:00', '08:00', '24:00:00', '13:30:30', '25:00:00', '08:60:00', '08:00:00.0', '08:00:00Z', ' 08:00:00', '08:00:00 ', '08:00:00\n', '', null, 800])('rejects raw noncanonical service time %s before writes', async time => {
    const b = candidate();
    b.services[0].service_time = time;
    const before = await state();
    await expect(restore(b)).rejects.toThrow(/services\[1\]\.service_time/);
    expect(await state()).toEqual(before);
});
it.each([12.34, 12.3, 12])('restores exact valid original amount %s', async (amount) => { const b = candidate(amount); await restore(b); expect((await db.query<{
    amount: string;
}>('select amount::text amount from public.giving_records where id=$1', [b.giving[0].id])).rows[0].amount).toBe(amount.toFixed(2)); });
it.each([12.345, 0.001, -1, 0, null, '12.34', 'NaN', 'Infinity', 1e10, 1e100])('rejects original invalid amount %s without partial writes', async (amount) => { const b = candidate(amount), valid = { ...b.giving[0], id: id(sequence++), amount: 12.34 }; b.giving.unshift(valid); const before = await state(); await expect(restore(b)).rejects.toThrow(/giving\[2\]\.amount/); expect(await state()).toEqual(before); });
it('rejects missing amount and excess fractional trailing zeros at the raw RPC boundary', async () => { const b = candidate(); delete b.giving[0].amount; await expect(preview(b)).rejects.toThrow(/amount/); const text = JSON.stringify(candidate(12.34)).replace('"amount":12.34', '"amount":12.340'); await expect(db.query('select public.preview_church_restore($1::jsonb)', [text])).rejects.toThrow(/amount/); });
it.each(['format', 'version', 'exportedAt', 'church', 'groups', 'members', 'services', 'attendance', 'giving'])('rejects missing required section %s on a direct restore RPC', async (key) => { const b = candidate() as unknown as Record<string, unknown>; delete b[key]; const before = await state(); await expect(restore(b)).rejects.toThrow(/Invalid backup/); expect(await state()).toEqual(before); });
it.each([['format', null], ['format', true], ['version', null], ['version', '1'], ['version', 2], ['exportedAt', 'bad-date'], ['exportedAt', '2026-02-30T12:00:00Z'], ['exportedAt', '2026-01-01'], ['exportedAt', '2026-01-01T24:00:00Z'], ['exportedAt', 'infinity'], ['members', {}], ['giving', [false]]])('rejects malformed %s=%s', async (key, value) => { const b = candidate() as unknown as Record<string, unknown>; b[String(key)] = value; await expect(preview(b)).rejects.toThrow(/Invalid backup/); });
it('validates types, canonical duplicate pairs and complete relationships before insertion', async () => { const b = candidate(); b.attendance[0].is_present = 'true'; await expect(preview(b)).rejects.toThrow(/is_present/); const d = candidate(); d.services = [...d.services, { ...d.services[0], id: id(sequence++), service_time: '08:00:00' }]; await expect(preview(d)).rejects.toThrow(/Duplicate|duplicate/); const broken = candidate(); broken.giving[0].member_id = id(999); await expect(preview(broken)).rejects.toThrow(/relationship/); });
it.each(['anon', 'unapproved', 'inactive'])('denies every privileged operation to %s', async (caller) => { await db.exec(`reset role;select set_config('request.jwt.claim.sub','${caller === 'inactive' ? inactive : unapproved}',false);set role ${caller === 'anon' ? 'anon' : 'authenticated'};`); const json = JSON.stringify(base); for (const [sql, args] of [['select public.download_church_backup()', []], ['select public.preview_church_restore($1::jsonb)', [json]], ['select public.restore_church_backup($1::jsonb,$2)', [json, 'RESTORE CHURCH BACKUP']], ['select public.erase_church_records($1)', ['ERASE CHURCH RECORDS']]] as const)
    await expect(db.query(sql, [...args])).rejects.toThrow(); });
it('preserves conflict detection and rolls back a stale optional profile after new inserts', async () => { const conflict = candidate(); conflict.members[0].full_name = 'Changed Member'; const before = await state(); await expect(restore(conflict)).rejects.toThrow(/conflict/); expect(await state()).toEqual(before); await expect(restore(candidate(), true, '2000-01-01T00:00:00Z')).rejects.toThrow(/profile changed/); expect(await state()).toEqual(before); });
it('preserves old-tab Giving writes and known methods while v2 requires a real method', async () => { const r = id(sequence++); await db.query("select public.save_giving($1,null,null,'2026-03-01',null,'Tithe',12.34)", [r]); expect((await db.query('select giving_method from public.giving_records where id=$1', [r])).rows[0]).toEqual({ giving_method: null }); let revision = (await db.query<{
    revision: string;
}>('select updated_at::text revision from public.giving_records where id=$1', [r])).rows[0].revision; await db.query("select public.save_giving_v2($1,$2,null,'2026-03-01',null,'Tithe',12.34,'GCash')", [r, revision]); revision = (await db.query<{
    revision: string;
}>('select updated_at::text revision from public.giving_records where id=$1', [r])).rows[0].revision; await db.query("select public.save_giving($1,$2,null,'2026-03-01',null,'Offering',15)", [r, revision]); expect((await db.query('select giving_method from public.giving_records where id=$1', [r])).rows[0]).toEqual({ giving_method: 'GCash' }); await expect(db.query("select public.save_giving_v2($1,null,null,'2026-03-01',null,'Tithe',1)", [id(sequence++)])).rejects.toThrow(/method/); const report = (await db.query<{
    r: {
        byMethod: {
            label: string;
            value: number;
        }[];
    };
}>("select public.church_report('2026-03-01')r")).rows[0].r; expect(report.byMethod.find(m => m.label === 'GCash')?.value).toBe(15); });
it('rolls back restore and erase when final protected audit insertion fails', async () => { await db.exec(`reset role;create function private.test_audit_failure()returns trigger language plpgsql as $$begin if new.action in ('data.restored','data.erased')then raise exception 'Injected audit failure';end if;return new;end;$$;create trigger test_audit_failure before insert on public.audit_logs for each row execute function private.test_audit_failure();set role authenticated;`); try {
    const before = await state();
    await expect(restore(candidate())).rejects.toThrow(/Injected audit failure/);
    expect(await state()).toEqual(before);
    await expect(db.query("select public.erase_church_records('ERASE CHURCH RECORDS')")).rejects.toThrow(/Injected audit failure/);
    expect(await state()).toEqual(before);
}
finally {
    await db.exec('reset role;drop trigger test_audit_failure on public.audit_logs;drop function private.test_audit_failure();set role authenticated;');
} });
it('erase preserves protected records and restored administrators retain dashboard and backup access', async () => {
    const protectedState = async () => (await db.query(
        `select (select jsonb_agg(to_jsonb(u)order by id)from auth.users u)users,
         (select jsonb_agg(to_jsonb(p)order by id)from public.profiles p)profiles,
         (select jsonb_agg(to_jsonb(s))from public.church_settings s)settings,
         (select jsonb_agg(to_jsonb(g)order by code)from public.member_categories g)groups`
    )).rows[0];
    const snapshot = (await db.query<{b: Backup}>('select public.download_church_backup()b')).rows[0].b;
    await db.exec('reset role');
    const before = await protectedState(), audits = (await db.query('select id from public.audit_logs')).rows;
    await db.exec('set role authenticated');
    await expect(db.query("select public.erase_church_records('erase')")).rejects.toThrow();
    await db.query("select public.erase_church_records('ERASE CHURCH RECORDS')");
    await db.exec('reset role');
    expect(await protectedState()).toEqual(before);
    expect((await db.query('select id from public.audit_logs')).rows).toEqual(expect.arrayContaining(audits));
    for (const table of ['members', 'services', 'service_attendance', 'giving_records']) {
        expect((await db.query<{n: number}>(`select count(*)::int n from public.${table}`)).rows[0].n).toBe(0);
    }
    await expect(db.exec('delete from public.audit_logs')).rejects.toThrow(/append-only/);
    await db.exec('set role authenticated');
    await restore(snapshot);
    const dashboard = (await db.query<{d: {members: number; activeMembers: number; attendanceTrend: {id: string; count: number}[]}}>(
        'select public.church_dashboard()d'
    )).rows[0].d;
    expect(dashboard.members).toBe(snapshot.members.length);
    expect(dashboard.activeMembers).toBe(snapshot.members.filter(row => row.status === 'active').length);
    expect(dashboard.attendanceTrend).toEqual(expect.arrayContaining([
        expect.objectContaining({id: service, count: 1})
    ]));
    const recovered = (await db.query<{b: Backup}>('select public.download_church_backup()b')).rows[0].b;
    for (const section of ['church', 'groups', 'members', 'services', 'attendance', 'giving'] as const) {
        expect(recovered[section]).toEqual(snapshot[section]);
    }
    await db.exec('reset role');
    expect(await protectedState()).toEqual(before);
    expect((await db.query('select id from public.audit_logs')).rows).toEqual(expect.arrayContaining(audits));
    const actions = (await db.query<{action: string}>("select action from public.audit_logs where action in ('data.erased','data.restored','data.backup')")).rows.map(row => row.action);
    expect(actions).toEqual(expect.arrayContaining(['data.erased', 'data.restored', 'data.backup']));
    await db.exec("select set_config('request.jwt.claim.sub','',false);set role anon;");
    await expect(db.query('select public.church_dashboard()')).rejects.toThrow();
    await expect(db.query('select public.download_church_backup()')).rejects.toThrow();
});

it('uses explicit record predicates for the hosted erase safety guard', async () => {
 const definition=(await db.query<{definition:string}>("select pg_get_functiondef('public.erase_church_records(text)'::regprocedure) as definition")).rows[0].definition;
 const deletes=definition.match(/delete from public\.[a-z_]+[^;]*;/gi) ?? [];
 expect(deletes).toHaveLength(4);
 for(const statement of deletes) expect(statement).toMatch(/where\s+id\s+is\s+not\s+null/i);
});
