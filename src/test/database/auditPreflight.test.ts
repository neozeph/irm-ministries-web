// @vitest-environment node
import { afterAll, beforeAll, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

const db = new PGlite();
const preflight = readFileSync('supabase/operations/revision_ii_audit_preflight.sql', 'utf8');
const historical = [
    ['profile.created', 'profile'], ['profile.updated', 'profile'],
    ['member.created', 'member'], ['member.updated', 'member'], ['member.deleted', 'member'],
    ['giving.created', 'giving'], ['giving.updated', 'giving'], ['giving.deleted', 'giving'],
];
const auditRows = async () => (await db.query('select * from public.audit_logs order by id')).rows;
const runPreflight = async () => (await db.exec(preflight)).flatMap(result => result.rows);

beforeAll(async () => {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
        create schema auth;create table auth.users(id uuid primary key);
        create function auth.uid()returns uuid language sql as $$select null::uuid$$;
        create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;`);
    for (const file of readdirSync('supabase/migrations').filter(file => file.endsWith('.sql') && file < '20261111000500').sort()) {
        await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'));
    }
    for (const [action, entity] of historical) {
        await db.query(`insert into public.audit_logs(actor_kind,operator_reference,action,entity_type,entity_id,reason,change_details)
            values('operator','Disposable preflight fixture',$1,$2,gen_random_uuid(),'Historical fixture','{}')`, [action, entity]);
    }
}, 30000);
afterAll(async () => { await db.close(); });

it('allows every historical event and preserves audit history when migration 005 adds constraints', async () => {
    const before = await auditRows();
    expect(await runPreflight()).toEqual([]);
    expect(await auditRows()).toEqual(before);
    await db.exec(readFileSync('supabase/migrations/20261111000500_reporting_settings.sql', 'utf8'));
    expect(await auditRows()).toEqual(before);
    const definitions = (await db.query<{definition: string}>(`select pg_get_constraintdef(oid) definition
        from pg_constraint where conrelid='public.audit_logs'::regclass
        and conname in ('audit_logs_action_check','audit_logs_entity_type_check')`)).rows.map(row => row.definition).join(' ');
    const literals = (sql: string) => [...new Set([...sql.matchAll(/'([^']+)'/g)].map(match => match[1]))].sort();
    expect(literals(preflight)).toEqual(literals(definitions));
    for (const [action, entity] of [...historical, ['settings.updated', 'settings'], ['data.restored', 'data'], ['data.erased', 'data'], ['data.backup', 'data']]) {
        expect(definitions).toContain(`'${action}'`);
        expect(definitions).toContain(`'${entity}'`);
        expect(preflight).toContain(`'${action}'`);
        expect(preflight).toContain(`'${entity}'`);
    }
});

it('reports unknown historical values without changing any audit row in a drifted disposable database', async () => {
    // Simulate external schema drift locally; never disable hosted constraints.
    await db.exec('alter table public.audit_logs drop constraint audit_logs_action_check;alter table public.audit_logs drop constraint audit_logs_entity_type_check;');
    const id = '00000000-0000-4000-8000-000000000099';
    await db.query(`insert into public.audit_logs(id,actor_kind,operator_reference,action,entity_type,entity_id,reason,change_details)
        values($1,'operator','Disposable drift fixture','legacy.imported','legacy',gen_random_uuid(),'Drift fixture','{}')`, [id]);
    const before = await auditRows();
    expect(await runPreflight()).toEqual([{id, action: 'legacy.imported', entity_type: 'legacy', unsupported_action: true, unsupported_entity_type: true}]);
    expect(await auditRows()).toEqual(before);
});
