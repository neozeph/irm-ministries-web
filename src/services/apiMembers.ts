import { requireAdminAccess as requireAccess } from "./adminAccess";
import { getSupabase } from "./supabase";
import { mobileDigits } from "../utils/mobileNumber";
import type { Database } from "../types/database.generated";
import {
  approvedCategory,
  normalizeName,
  validateMember,
} from "../features/members/memberValidation";
import { memberStatuses, type Member } from "../features/members/types";
import type { MemberRepository } from "../features/members/data/repository.types";
type MemberRow = Pick<
  Database["public"]["Tables"]["members"]["Row"],
  | "id"
  | "full_name"
  | "category_code"
  | "status"
  | "added_on"
  | "updated_at"
  | "contact_number"
  | "address"
>;
const columns =
  "id,full_name,category_code,status,added_on,updated_at,contact_number,address";
function mapMember(row: MemberRow): Member {
  if (!memberStatuses.includes(row.status as Member["status"]))
    throw new Error("Unsupported member status.");
  return {
    id: row.id,
    name: row.full_name,
    category: approvedCategory(row.category_code),
    status: row.status as Member["status"],
    ...(row.contact_number != null
      ? { contactNumber: row.contact_number }
      : {}),
    ...(row.address != null ? { address: row.address } : {}),
    addedOn: row.added_on,
    updatedAt: row.updated_at,
  };
}

function rowOrFail(result: { data: MemberRow | null; error: unknown }): Member {
  if (result.error || !result.data)
    throw new Error(
      "The record changed or access was denied. Reload before retrying.",
    );
  return mapMember(result.data);
}
export const supabaseMembersRepository: MemberRepository = {
  async page(filters) {
    const result = await getSupabase().rpc("list_member_page", {
      p_search: filters.search,
      p_group: filters.group,
      p_status: filters.status,
      p_page: filters.page,
      p_size: filters.size,
    });
    if (result.error || !result.data)
      throw new Error("Members could not be loaded.");
    const data = result.data as unknown as {
      rows: MemberRow[];
      total: number;
      page: number;
    };
    return { ...data, rows: data.rows.map(mapMember) };
  },
  async remove(id, revision) {
    if (!revision)
      throw new Error("Missing record revision. Reload before deleting.");
    await requireAccess();
    const { error } = await getSupabase().rpc("delete_member", {
      p_member_id: id,
      p_expected_updated_at: revision,
    });
    if (error)
      throw new Error(
        "Deletion could not be confirmed. Reload before retrying.",
      );
  },
  async get(id) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id,
      )
    )
      return null;
    await requireAccess();
    const result = await getSupabase()
      .from("members")
      .select(columns)
      .eq("id", id)
      .maybeSingle();
    if (result.error) throw new Error("Member details could not be loaded.");
    return result.data ? mapMember(result.data) : null;
  },
  async list() {
    await requireAccess();
    const members: Member[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await getSupabase()
        .from("members")
        .select(columns)
        .order("full_name")
        .order("id")
        .range(offset, offset + 499);
      if (result.error) throw new Error("Members could not be loaded.");
      const rows = result.data ?? [];
      members.push(...rows.map(mapMember));
      if (rows.length < 500) return members;
    }
  },
  async save(draft, id, revision) {
    if (Object.keys(validateMember(draft)).length)
      throw new Error("Invalid member details.");
    if (id && !revision)
      throw new Error("Missing record revision. Reload before retrying.");
    await requireAccess();
    const payload = {
      full_name: normalizeName(draft.name),
      category_code: approvedCategory(draft.category),
      added_on: draft.addedOn,
      ...(draft.contactNumber !== undefined
        ? { contact_number: mobileDigits(draft.contactNumber) || null }
        : {}),
      ...(draft.address !== undefined
        ? { address: draft.address.trim() || null }
        : {}),
      ...(draft.status !== undefined ? { status: draft.status } : {}),
    };
    const request = id
      ? getSupabase()
          .from("members")
          .update(payload)
          .eq("id", id)
          .eq("updated_at", revision!)
      : getSupabase().from("members").insert(payload);
    return rowOrFail(await request.select(columns).single());
  },
  async setStatus(id, status, revision) {
    if (!revision)
      throw new Error("Missing record revision. Reload before retrying.");
    await requireAccess();
    return rowOrFail(
      await getSupabase()
        .from("members")
        .update({ status })
        .eq("id", id)
        .eq("updated_at", revision)
        .select(columns)
        .single(),
    );
  },
};
