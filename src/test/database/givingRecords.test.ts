// @vitest-environment node
import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
it("protects giving CRUD, dates, revisions, exact summaries, audit and existing data", async () => {
  const db = new PGlite();
  const admin = "11111111-1111-4111-8111-111111111111",
    member = "22222222-2222-4222-8222-222222222222",
    service = "33333333-3333-4333-8333-333333333333",
    receipt = "44444444-4444-4444-8444-444444444444";
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid()returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt()returns jsonb language sql as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;`,
    );
    for (const file of readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort())
      await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
    await db.exec(
      `insert into auth.users values('${admin}');select set_config('app.audit_reason','Test approval',false);insert into public.profiles(auth_user_id,display_name,is_active)values('${admin}','Admin',true);insert into public.members(id,full_name,category_code,contact_number) values('${member}','Test Member','YWAP','0912-345-6789');insert into public.services(id,service_date,service_time)values('${service}','2026-11-11','08:00');set role anon;`,
    );
    await expect(
      db.exec("select * from public.giving_records"),
    ).rejects.toThrow();
    await expect(db.exec("select public.list_giving()")).rejects.toThrow();
    await db.exec(
      `reset role;select set_config('request.jwt.claim.sub','${admin}',false);set role authenticated;`,
    );
    const save = `select public.save_giving_v2('${receipt}',null,'${service}','2026-11-11','${member}','Tithe',123.45,'Cash')`;
    await db.exec(save);
    await db.exec(save);
    const result = (
      await db.query<{
        data: {
          total: number;
          summary: { total: number };
          rows: { updated_at: string }[];
        };
      }>("select public.list_giving() data")
    ).rows[0].data;
    expect(result.total).toBe(1);
    expect(result.summary.total).toBe(123.45);
    const memberPage = (
      await db.query<{
        data: { total: number; page: number; rows: unknown[] };
      }>("select public.list_member_page('Test','','',99,10) data")
    ).rows[0].data;
    expect(memberPage).toMatchObject({ total: 1, page: 1 });
    expect(memberPage.rows).toHaveLength(1);
    const servicePage = (
      await db.query<{
        data: {
          total: number;
          memberTotal: number;
          rows: { present_count: number }[];
        };
      }>("select public.list_service_page() data")
    ).rows[0].data;
    expect(servicePage.total).toBe(1);
    expect(servicePage.memberTotal).toBe(1);
    expect(servicePage.rows[0].present_count).toBe(0);
    expect(
      (
        await db.query<{ data: { total: number } }>(
          "select public.list_giving('Anonymous') data",
        )
      ).rows[0].data.total,
    ).toBe(0);
    await expect(
      db.exec(
        `select public.save_giving_v2(gen_random_uuid(),null,'${service}','2026-11-12',null,'Offering',1,'Cash')`,
      ),
    ).rejects.toThrow(/date/);
    await expect(
      db.exec(
        `select public.save_giving_v2(gen_random_uuid(),null,null,'2026-11-12',null,'Offering',1.001,'Cash')`,
      ),
    ).rejects.toThrow(/amount/);
    await expect(
      db.exec(
        `select public.save_giving_v2('${receipt}','2020-01-01',null,'2026-11-12',null,'Offering',2,'Cash')`,
      ),
    ).rejects.toThrow(/changed/);
    await db.exec(
      `select public.save_giving_v2('${receipt}','${result.rows[0].updated_at}',null,'2026-11-12',null,'Love Gift',50,'Cash')`,
    );
    const updated = (
      await db.query<{ data: { rows: { updated_at: string }[] } }>(
        "select public.list_giving('Anonymous') data",
      )
    ).rows[0].data;
    await expect(
      db.exec(
        `select public.delete_giving('${receipt}','${result.rows[0].updated_at}')`,
      ),
    ).rejects.toThrow(/changed/);
    await db.exec(
      `select public.delete_giving('${receipt}','${updated.rows[0].updated_at}')`,
    );
    await db.exec("reset role");
    expect(
      (
        await db.query(
          "select action from public.audit_logs where entity_type='giving' order by occurred_at",
        )
      ).rows,
    ).toEqual([
      { action: "giving.created" },
      { action: "giving.updated" },
      { action: "giving.deleted" },
    ]);
    expect(
      (await db.query("select contact_number from public.members")).rows,
    ).toEqual([{ contact_number: "09123456789" }]);
    expect(
      (await db.query("select count(*)::int n from public.profiles")).rows[0],
    ).toEqual({ n: 1 });
    await db.exec(
      "update public.profiles set is_active=false;set role authenticated;",
    );
    await expect(db.exec("select public.list_giving()")).rejects.toThrow(
      /administrator/,
    );
    await expect(db.exec(save)).rejects.toThrow(/administrator/);
  } finally {
    await db.close();
  }
}, 30000);
