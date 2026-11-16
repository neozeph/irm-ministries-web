import { beforeEach, expect, it, vi } from "vitest";
import { supabaseMembersRepository } from "./apiMembers";
import { getSupabase } from "./supabase";
vi.mock("./supabase", () => {
  const client = { from: vi.fn(), rpc: vi.fn() };
  return { getSupabase: () => client };
});
const row = {
  id: "11111111-1111-4111-8111-111111111111",
  full_name: "Test Member",
  category_code: "YWAP",
  status: "active",
  added_on: "2026-01-01",
  updated_at: "2026-01-01T00:00:00Z",
};
const chain = {
  select: vi.fn(),
  order: vi.fn(),
  range: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  single: vi.fn(),
};
beforeEach(() => {
  vi.mocked(getSupabase().rpc).mockResolvedValue({
    data: [{ is_active: true }],
    error: null,
  } as never);
  for (const method of ["select", "order", "insert", "update", "eq"] as const)
    chain[method].mockReturnValue(chain);
  chain.range.mockResolvedValue({ data: [row], error: null });
  chain.single.mockResolvedValue({ data: row, error: null });
  vi.mocked(getSupabase().from).mockReturnValue(chain as never);
});
it("maps database rows without falling back to fixture data", async () => {
  expect(await supabaseMembersRepository.list()).toEqual([
    {
      id: row.id,
      name: "Test Member",
      category: "YWAP",
      status: "active",
      addedOn: "2026-01-01",
      updatedAt: row.updated_at,
    },
  ]);
});
it("validates before network requests and creates only approved fields", async () => {
  await expect(
    supabaseMembersRepository.save({
      name: " ",
      category: "YWAP",
      addedOn: "2026-01-01",
    }),
  ).rejects.toThrow();
  expect(getSupabase().from).not.toHaveBeenCalled();
  await supabaseMembersRepository.save({
    name: " Test   Member ",
    category: "YWAP",
    addedOn: "2026-01-01",
  });
  expect(chain.insert).toHaveBeenCalledWith({
    full_name: "Test Member",
    category_code: "YWAP",
    added_on: "2026-01-01",
  });
});
it("denies inactive profiles and reports stale revisions", async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValueOnce({
    data: [{ is_active: false }],
    error: null,
  } as never);
  await expect(supabaseMembersRepository.list()).rejects.toThrow(/access/i);
  chain.single.mockResolvedValueOnce({
    data: null,
    error: { code: "PGRST116" },
  });
  await expect(
    supabaseMembersRepository.setStatus(row.id, "archived", row.updated_at),
  ).rejects.toThrow(/changed|access/i);
  expect(chain.eq).toHaveBeenCalledWith("updated_at", row.updated_at);
});

it("updates the selected row with its revision and does not submit identity fields", async () => {
  await supabaseMembersRepository.save(
    { name: "Test Renamed", category: "Kidz", addedOn: "2026-01-01" },
    row.id,
    row.updated_at,
  );
  expect(chain.update).toHaveBeenCalledWith({
    full_name: "Test Renamed",
    category_code: "Kidz",
    added_on: "2026-01-01",
  });
  expect(chain.eq).toHaveBeenCalledWith("id", row.id);
  expect(chain.eq).toHaveBeenCalledWith("updated_at", row.updated_at);
});
it("never substitutes fixtures when the database read fails", async () => {
  chain.range.mockResolvedValueOnce({
    data: null,
    error: { message: "internal failure" },
  });
  await expect(supabaseMembersRepository.list()).rejects.toThrow(
    "Members could not be loaded.",
  );
});
it("saves contact/address and each supported status without changing identity", async () => {
  for (const status of ["active", "inactive", "archived", "visitor"] as const) {
    await supabaseMembersRepository.save(
      {
        name: "Test Member",
        category: "YWAP",
        addedOn: "2026-01-01",
        contactNumber: " 09123456789 ",
        address: " Test Street ",
        status,
      },
      row.id,
      row.updated_at,
    );
    expect(chain.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contact_number: "09123456789",
        address: "Test Street",
        status,
      }),
    );
  }
});
it("deletes only through the restricted revision-aware RPC after checking active access", async () => {
  await expect(supabaseMembersRepository.remove!(row.id)).rejects.toThrow(
    /revision/,
  );
  expect(getSupabase().rpc).not.toHaveBeenCalled();
  await supabaseMembersRepository.remove!(row.id, row.updated_at);
  expect(getSupabase().rpc).toHaveBeenLastCalledWith("delete_member", {
    p_member_id: row.id,
    p_expected_updated_at: row.updated_at,
  });
  expect(getSupabase().from).not.toHaveBeenCalled();
});
