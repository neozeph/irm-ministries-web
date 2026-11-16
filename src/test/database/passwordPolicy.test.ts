// @vitest-environment node
import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
it("allows aal1 only for approved active profiles after the owner-requested policy change", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`,
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261110000100_member_foundation.sql",
        "utf8",
      ),
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261110000200_password_only_admin.sql",
        "utf8",
      ),
    );
    await db.exec(
      `insert into auth.users values('11111111-1111-4111-8111-111111111111');select set_config('app.audit_reason','test operator approval',false);insert into public.profiles(auth_user_id,display_name,is_active)values('11111111-1111-4111-8111-111111111111','Test Admin',true);select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);set role authenticated;`,
    );
    await db.exec(
      "insert into public.members(full_name,category_code)values('Test Member','YWAP')",
    );
    expect((await db.query("select * from public.members")).rows).toHaveLength(
      1,
    );
    await db.exec(
      "reset role;update public.profiles set is_active=false;set role authenticated",
    );
    expect((await db.query("select * from public.members")).rows).toHaveLength(
      0,
    );
    await expect(
      db.exec(
        "insert into public.members(full_name,category_code)values('Test Denied','YWAP')",
      ),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 30000);
