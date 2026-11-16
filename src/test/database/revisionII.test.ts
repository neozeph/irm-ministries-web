// @vitest-environment node
import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
it("aggregates real periods, preserves unknown methods and supports safe backup/merge/erase without losing admin access", async () => {
  const db = new PGlite(),
    admin = "11111111-1111-4111-8111-111111111111",
    member = "22222222-2222-4222-8222-222222222222",
    service = "33333333-3333-4333-8333-333333333333";
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`,
    );
    for (const file of readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort())
      await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
    await db.exec(
      `insert into auth.users values('${admin}');select set_config('app.audit_reason','Test approval',false);insert into public.profiles(auth_user_id,display_name,is_active)values('${admin}','Test Admin',true);select set_config('request.jwt.claim.sub','${admin}',false);insert into public.members(id,full_name,category_code,added_on)values('${member}','Ana Santos','YWAP','2026-01-01');insert into public.services(id,service_date,service_time)values('${service}','2026-01-05','08:00');insert into public.service_attendance(service_id,member_id,is_present)values('${service}','${member}',true);insert into public.giving_records(id,giving_date,member_id,giving_type,amount)values(gen_random_uuid(),'2026-01-05','${member}','Tithe',100);set role authenticated;`,
    );
    const report = (
      await db.query<{ data: any }>(
        "select public.church_report('2026-01-01')data",
      )
    ).rows[0].data;
    expect(report).toMatchObject({
      servicesHeld: 1,
      averageAttendance: 1,
      newMembers: 1,
      totalGiving: 100,
    });
    expect(report.topAttendees[0].count).toBe(1);
    expect(
      report.byMethod.find((r: any) => r.label === "Not recorded").value,
    ).toBe(100);
    expect(
      (
        await db.query<{ data: any }>(
          "select public.church_report('2025-01-01')data",
        )
      ).rows[0].data.averageAttendance,
    ).toBe(0);
    const exported = (
      await db.query<{ data: any }>(
        "select public.export_church_rows('giving','2026-01-01','2026-01-31','Ana')data",
      )
    ).rows[0].data;
    expect(exported[0]).toMatchObject({
      Giver: "Ana Santos",
      Method: "Not recorded",
      "Amount (PHP)": 100,
    });
    expect(
      (
        await db.query<{ data: any }>(
          "select public.export_church_rows('giving','2026-02-01','2026-02-28')data",
        )
      ).rows[0].data,
    ).toEqual([]);
    const backup = (
      await db.query<{ data: any }>(
        "select public.download_church_backup()data",
      )
    ).rows[0].data;
    expect(backup.version).toBe(1);
    expect(backup).not.toHaveProperty("profiles");
    expect(backup).not.toHaveProperty("auth");
    const json = JSON.stringify(backup);
    expect(
      (
        await db.query<{ data: any }>(
          "select public.preview_church_restore($1::jsonb)data",
          [json],
        )
      ).rows[0].data.members,
    ).toMatchObject({ new: 0, existing: 1, conflicts: 0 });
    await expect(
      db.query("select public.erase_church_records($1)", ["erase"]),
    ).rejects.toThrow(/confirmation/);
    await db.query("select public.erase_church_records($1)", [
      "ERASE CHURCH RECORDS",
    ]);
    expect(
      (await db.query("select count(*)::int n from public.members")).rows[0],
    ).toEqual({ n: 0 });
    await db.query("select public.restore_church_backup($1::jsonb,$2)", [
      json,
      "RESTORE CHURCH BACKUP",
    ]);
    await db.query("select public.restore_church_backup($1::jsonb,$2)", [
      json,
      "RESTORE CHURCH BACKUP",
    ]);
    expect(
      (await db.query("select count(*)::int n from public.members")).rows[0],
    ).toEqual({ n: 1 });
    const conflict = structuredClone(backup);
    conflict.members[0].full_name = "Conflicting Name";
    await expect(
      db.query("select public.restore_church_backup($1::jsonb,$2)", [
        JSON.stringify(conflict),
        "RESTORE CHURCH BACKUP",
      ]),
    ).rejects.toThrow(/conflicts/);
    const broken = structuredClone(backup);
    broken.attendance[0].member_id = admin;
    await expect(
      db.query("select public.preview_church_restore($1::jsonb)", [
        JSON.stringify(broken),
      ]),
    ).rejects.toThrow(/relationship/);
    await db.exec("reset role");
    expect(
      (await db.query("select count(*)::int n from auth.users")).rows[0],
    ).toEqual({ n: 1 });
    expect(
      (
        await db.query(
          "select count(*)::int n from public.profiles where is_active",
        )
      ).rows[0],
    ).toEqual({ n: 1 });
    expect(
      (
        await db.query(
          "select count(*)::int n from public.audit_logs where action='data.erased'",
        )
      ).rows[0],
    ).toEqual({ n: 1 });
    await db.exec("set role anon");
    await expect(db.exec("select public.church_dashboard()")).rejects.toThrow();
    await expect(
      db.exec("select public.download_church_backup()"),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 30000);
