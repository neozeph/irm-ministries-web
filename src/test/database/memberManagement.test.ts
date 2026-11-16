// @vitest-environment node
import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
it("preserves members, validates fields/statuses, and restricts atomic revision-aware deletion", async () => {
  const db = new PGlite();
  const id = "11111111-1111-4111-8111-111111111111";
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`,
    );
    for (const name of [
      "20261110000100_member_foundation",
      "20261110000200_password_only_admin",
    ])
      await db.exec(readFileSync(`supabase/migrations/${name}.sql`, "utf8"));
    await db.exec(
      `insert into auth.users values('${id}');select set_config('app.audit_reason','Test approval',false);insert into public.profiles(auth_user_id,display_name,is_active)values('${id}','Test Admin',true);insert into public.members(id,full_name,category_code) values('${id}','Existing Member','YWAP');`,
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261111000100_member_management.sql",
        "utf8",
      ),
    );
    expect(
      (await db.query<{ full_name: string }>("select * from public.members"))
        .rows[0].full_name,
    ).toBe("Existing Member");
    await db.exec(
      `select set_config('request.jwt.claim.sub','${id}',false);set role authenticated;`,
    );
    for (const status of ["active", "inactive", "archived", "visitor"])
      await db.exec(
        `update public.members set status='${status}',contact_number='+63 912 345 6789',address='Test Street'`,
      );
    await expect(
      db.exec("update public.members set status='invented'"),
    ).rejects.toThrow();
    await expect(
      db.exec("update public.members set address=repeat('x',501)"),
    ).rejects.toThrow();
    await expect(
      db.exec("update public.members set contact_number='not-a-number'"),
    ).rejects.toThrow();
    const revision = (
      await db.query<{ revision: string }>(
        "select updated_at::text as revision from public.members",
      )
    ).rows[0].revision;
    await expect(
      db.exec(`select public.delete_member('${id}','2000-01-01')`),
    ).rejects.toThrow(/changed/);
    await expect(db.exec("delete from public.members")).rejects.toThrow();
    await db.exec(
      "reset role;create function public.fail_audit()returns trigger language plpgsql as $$begin raise exception 'audit unavailable';end$$;create trigger fail_audit before insert on public.audit_logs for each row execute function public.fail_audit();set role authenticated;",
    );
    await expect(
      db.exec(`select public.delete_member('${id}','${revision}')`),
    ).rejects.toThrow(/audit unavailable/);
    expect((await db.query("select id from public.members")).rows).toHaveLength(
      1,
    );
    await db.exec(
      "reset role;drop trigger fail_audit on public.audit_logs;update public.profiles set is_active=false;set role authenticated;",
    );
    await expect(
      db.exec(`select public.delete_member('${id}','${revision}')`),
    ).rejects.toThrow(/access/);
    await db.exec(
      "reset role;update public.profiles set is_active=true;set role anon;",
    );
    await expect(
      db.exec(`select public.delete_member('${id}','${revision}')`),
    ).rejects.toThrow();
    await db.exec("reset role;set role authenticated;");
    await db.exec(`select public.delete_member('${id}','${revision}')`);
    expect((await db.query("select id from public.members")).rows).toHaveLength(
      0,
    );
    await db.exec("reset role");
    expect(
      (
        await db.query(
          "select * from public.audit_logs where action='member.deleted'",
        )
      ).rows,
    ).toHaveLength(1);
    expect(
      (await db.query("select * from public.profiles where is_active")).rows,
    ).toHaveLength(1);
    expect((await db.query("select * from auth.users")).rows).toHaveLength(1);
  } finally {
    await db.close();
  }
}, 30000);
