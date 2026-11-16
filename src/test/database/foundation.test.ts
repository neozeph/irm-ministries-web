// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const admin = "11111111-1111-4111-8111-111111111111";
const outsider = "22222222-2222-4222-8222-222222222222";
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
 create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 grant usage on schema auth to authenticated,anon;grant execute on all functions in schema auth to authenticated,anon;`);
  await db.exec(
    readFileSync(
      "supabase/migrations/20261110000100_member_foundation.sql",
      "utf8",
    ),
  );
  await db.exec(
    `insert into auth.users values ('${admin}',now()),('${outsider}',now());`,
  );
  const bootstrap = readFileSync(
    "supabase/operations/provision_first_admin.sql",
    "utf8",
  )
    .replace("REPLACE_WITH_AUTH_USER_UUID", admin)
    .replace("REPLACE_WITH_APPROVED_DISPLAY_NAME", "Test Operator");
  await db.exec(bootstrap);
}, 30000);
afterEach(async () => {
  await db.exec("reset role");
});
afterAll(async () => {
  await db?.close();
});
async function asUser(id: string, aal = "aal2") {
  await db.exec(
    `reset role;select set_config('request.jwt.claim.sub','${id}',false);select set_config('request.jwt.claims','{"aal":"${aal}"}',false);set role authenticated;`,
  );
}
it("seeds only the five approved categories and denies anonymous member access", async () => {
  expect(
    (await db.query("select * from public.member_categories")).rows,
  ).toHaveLength(5);
  await db.exec("set role anon");
  await expect(db.query("select * from public.members")).rejects.toThrow();
  await db.exec("reset role");
});
it("denies missing profiles and aal1, allows approved aal2 with atomic audit", async () => {
  await asUser(outsider);
  await expect(
    db.exec(
      "insert into public.members(full_name,category_code)values('Test Person','YWAP')",
    ),
  ).rejects.toThrow();
  await asUser(admin, "aal1");
  await expect(
    db.exec(
      "insert into public.members(full_name,category_code)values('Test Person','YWAP')",
    ),
  ).rejects.toThrow();
  await asUser(admin);
  await db.exec(
    "insert into public.members(full_name,category_code)values('Test Person','YWAP')",
  );
  expect((await db.query("select * from public.members")).rows).toHaveLength(1);
  await expect(db.query("select * from public.audit_logs")).rejects.toThrow();
  await expect(
    db.exec("update public.profiles set is_active=true"),
  ).rejects.toThrow();
  await db.exec("reset role");
  expect(
    (
      await db.query(
        "select * from public.audit_logs where action='member.created'",
      )
    ).rows,
  ).toHaveLength(1);
  await asUser(outsider);
  expect((await db.query("select * from public.members")).rows).toHaveLength(0);
  await asUser(admin, "aal1");
  expect((await db.query("select * from public.members")).rows).toHaveLength(0);
  await db.exec("reset role");
});
it("enforces name/category/date constraints and preserves member identity on archival", async () => {
  await asUser(admin);
  for (const sql of [
    "insert into public.members(full_name,category_code)values(' ','YWAP')",
    "insert into public.members(full_name,category_code)values('Test Person','INVENTED')",
    "insert into public.members(full_name,category_code,added_on)values('Test Person','YWAP',current_date+100)",
  ])
    await expect(db.exec(sql)).rejects.toThrow();
  await db.exec("update public.members set status='archived'");
  expect(
    (await db.query<{ status: string }>("select status from public.members"))
      .rows[0].status,
  ).toBe("archived");
  await expect(db.exec("delete from public.members")).rejects.toThrow();
  await db.exec("reset role");
});
it("blocks append-only audit tampering and rolls back member change if auditing fails", async () => {
  await db.exec(`create function public.test_audit_failure() returns trigger language plpgsql as $$begin raise exception 'audit unavailable';end$$;
 create trigger test_fail before insert on public.audit_logs for each row execute function public.test_audit_failure();`);
  await asUser(admin);
  await expect(
    db.exec("update public.members set status='active'"),
  ).rejects.toThrow("audit unavailable");
  expect(
    (await db.query<{ status: string }>("select status from public.members"))
      .rows[0].status,
  ).toBe("archived");
  await db.exec("reset role;drop trigger test_fail on public.audit_logs");
  await expect(db.exec("delete from public.audit_logs")).rejects.toThrow();
});
it("deactivation denies an existing token and own-status lookup exposes no other profile", async () => {
  await db.exec(
    "select set_config('app.audit_reason','Test deactivation',false);update public.profiles set is_active=false",
  );
  await asUser(admin);
  expect((await db.query("select * from public.members")).rows).toHaveLength(0);
  await expect(
    db.exec(
      "insert into public.members(full_name,category_code)values('Test Person','YWAP')",
    ),
  ).rejects.toThrow();
  const status = await db.query<{ is_active: boolean }>(
    "select * from public.get_admin_access()",
  );
  expect(status.rows).toHaveLength(1);
  expect(status.rows[0].is_active).toBe(false);
  await asUser(outsider);
  expect(
    (await db.query("select * from public.get_admin_access()")).rows,
  ).toHaveLength(0);
  await db.exec("reset role");
});
