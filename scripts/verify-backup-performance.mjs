import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
// Disposable in-memory PostgreSQL only. No URLs, credentials or production connection.
const db = new PGlite(), results = [];
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`);
    for (const f of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort())
        await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'));
    await db.exec(`insert into auth.users values('${uuid(1)}');select set_config('app.audit_reason','Disposable benchmark',false);insert into public.profiles(auth_user_id,display_name,is_active)values('${uuid(1)}','Benchmark Admin',true);select set_config('request.jwt.claim.sub','${uuid(1)}',false);set role authenticated;`);
    const base = (await db.query('select public.download_church_backup()b')).rows[0].b;
    console.log('Disposable in-memory database; fictional records only.');
    for (const [name, n, s, g] of [['small', 6, 2, 2], ['normal', 150, 26, 100], ['large', 500, 52, 1000]]) {
        const b = structuredClone(base), stamp = '2026-01-01T00:00:00Z';
        b.members = Array.from({ length: n }, (_, i) => ({ id: uuid(100 + i), full_name: 'Benchmark Member ' + String(i).padStart(4, '0'), category_code: 'YWAP', status: 'active', contact_number: null, address: null, added_on: '2026-01-01', created_at: stamp, updated_at: stamp }));
        b.services = Array.from({ length: s }, (_, i) => ({ id: uuid(10000 + i), service_date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), service_time: '08:00:00', created_at: stamp }));
        b.attendance = b.services.flatMap((service, si) => b.members.map((m, mi) => ({ id: uuid(100000 + si * n + mi), service_id: service.id, member_id: m.id, is_present: true, created_at: stamp, updated_at: stamp })));
        b.giving = Array.from({ length: g }, (_, i) => ({ id: uuid(500000 + i), service_id: null, giving_date: '2026-01-01', member_id: null, giving_type: 'Tithe', giving_method: null, amount: 12.34, created_at: stamp, updated_at: stamp }));
        const text = JSON.stringify(b), start = performance.now();
        await db.query('select public.preview_church_restore($1::jsonb)', [text]);
        const previewMs = Math.round(performance.now() - start), restoreStart = performance.now();
        await db.query('select public.restore_church_backup($1::jsonb,$2)', [text, 'RESTORE CHURCH BACKUP']);
        const restoreMs = Math.round(performance.now() - restoreStart), downloadStart = performance.now();
        const downloaded = (await db.query('select public.download_church_backup()b')).rows[0].b;
        const downloadMs = Math.round(performance.now() - downloadStart);
        if (downloaded.attendance.length !== b.attendance.length)
            throw Error('Round-trip row mismatch');
        const result = { name, restoreMs, downloadMs, members: n, services: s, attendance: b.attendance.length, giving: g, bytes: Buffer.byteLength(text), previewMs, heapMB: Math.round(process.memoryUsage().heapUsed / 1048576), rssMB: Math.round(process.memoryUsage().rss / 1048576) };
        results.push(result);
        console.log(JSON.stringify(result));
        await db.query("select public.erase_church_records('ERASE CHURCH RECORDS')");
    }
}
finally {
    await db.close();
}
