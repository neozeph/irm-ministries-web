// @vitest-environment node
import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
it("preserves members/accounts and enforces service attendance RLS, uniqueness and isolation", async () => {
  const db = new PGlite();
  const admin = "11111111-1111-4111-8111-111111111111",
    member = "22222222-2222-4222-8222-222222222222",
    other = "33333333-3333-4333-8333-333333333333";
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`,
    );
    for (const migration of [
      "20261110000100_member_foundation",
      "20261110000200_password_only_admin",
      "20261111000100_member_management",
      "20261111000200_service_attendance",
      "20261111000300_giving_records",
      "20261129002500_delete_service",
    ])
      await db.exec(
        readFileSync(`supabase/migrations/${migration}.sql`, "utf8"),
      );
    await db.exec(
      `insert into auth.users values('${admin}'),('${other}');select set_config('app.audit_reason','Test approval',false);insert into public.profiles(auth_user_id,display_name,is_active) values('${admin}','Test Admin',true);insert into public.members(id,full_name,category_code)values('${member}','Test Member','YWAP');set role anon;`,
    );
    await expect(db.exec("select * from public.services")).rejects.toThrow();
    await expect(db.exec("select public.delete_service('" + admin + "')")).rejects.toThrow();
    await expect(
      db.exec("select * from public.service_attendance"),
    ).rejects.toThrow();
    await db.exec(
      `reset role;select set_config('request.jwt.claim.sub','${other}',false);set role authenticated;`,
    );
    await expect(
      db.exec(
        "insert into public.services(service_date,service_time)values('2026-11-11','08:00')",
      ),
    ).rejects.toThrow();
    await db.exec(
      `reset role;select set_config('request.jwt.claim.sub','${admin}',false);set role authenticated;insert into public.services(id,service_date,service_time)values('${admin}','2026-11-11','08:00'),('${other}','2026-11-12','08:00');`,
    );
    await expect(
      db.exec(
        "insert into public.services(service_date,service_time)values('2026-11-11','08:00')",
      ),
    ).rejects.toThrow();
    expect(
      (
        await db.query(
          "select m.id,coalesce(a.is_present,false) as present from public.members m left join public.service_attendance a on a.member_id=m.id and a.service_id='" +
            admin +
            "'",
        )
      ).rows,
    ).toEqual([{ id: member, present: false }]);
    await db.exec(
      `insert into public.service_attendance(service_id,member_id,is_present)values('${admin}','${member}',true);`,
    );
    await expect(
      db.exec(
        `insert into public.service_attendance(service_id,member_id)values('${admin}','${member}')`,
      ),
    ).rejects.toThrow();
    const before = (
      await db.query<{ id: string; created_at: Date }>(
        "select id,created_at from public.service_attendance",
      )
    ).rows[0];
    await db.exec(
      `insert into public.service_attendance(service_id,member_id,is_present)values('${admin}','${member}',false) on conflict(service_id,member_id) do update set is_present=excluded.is_present;`,
    );
    expect(
      (await db.query("select id,created_at from public.service_attendance"))
        .rows[0],
    ).toEqual(before);
    expect(
      (await db.query("select is_present from public.service_attendance"))
        .rows[0],
    ).toEqual({ is_present: false });
    expect(
      (
        await db.query(
          `select * from public.service_attendance where service_id='${other}'`,
        )
      ).rows,
    ).toHaveLength(0);
    await expect(
      db.exec(`update public.service_attendance set service_id='${other}'`),
    ).rejects.toThrow(/identity/);
    await expect(
      db.exec("delete from public.service_attendance"),
    ).rejects.toThrow();
    await db.exec("reset role;insert into public.giving_records(id,service_id,giving_date,giving_type,amount) values('44444444-4444-4444-8444-444444444444','" + admin + "','2026-11-11','Offering',100);set role authenticated");
    await expect(db.exec("select public.delete_service('" + admin + "')")).rejects.toThrow(/giving records/);
    expect((await db.query("select * from public.service_attendance")).rows).toHaveLength(1);
    await db.exec("reset role;delete from public.giving_records;set role authenticated");
    await db.exec("select public.delete_service('" + admin + "')");
    expect((await db.query("select id from public.services")).rows).toEqual([{ id: other }]);
    expect((await db.query("select * from public.service_attendance")).rows).toHaveLength(0);
    expect((await db.query("select id from public.members")).rows).toEqual([{ id: member }]);
    await expect(db.exec("select public.delete_service('" + admin + "')")).rejects.toThrow(/unavailable/);
    await db.exec("reset role");
    expect((await db.query("select action from public.audit_logs where action='service.deleted'")).rows).toEqual([{action:'service.deleted'}]);
    await db.exec(
      `reset role;update public.profiles set is_active=false;set role authenticated;`,
    );
    await expect(db.exec("select public.delete_service('" + other + "')")).rejects.toThrow(/Administrator access/);

    expect((await db.query("select * from public.services")).rows).toHaveLength(
      0,
    );
    expect(
      (await db.query("select * from public.service_attendance")).rows,
    ).toHaveLength(0);
    await expect(
      db.exec(
        `insert into public.service_attendance(service_id,member_id)values('${other}','${member}')`,
      ),
    ).rejects.toThrow();
    await db.exec("reset role");
    expect((await db.query("select * from public.members")).rows).toHaveLength(
      1,
    );
    expect((await db.query("select * from public.profiles")).rows).toHaveLength(
      1,
    );
    expect((await db.query("select * from auth.users")).rows).toHaveLength(2);
  } finally {
    await db.close();
  }
}, 30000);
