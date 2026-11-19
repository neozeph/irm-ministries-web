import { getSupabase } from "./supabase";
import {
  amountMinor,
  validateGiving,
  GivingSaveError,
  type GivingRepository,
  type GivingPageData,
  type GivingOption,
  type GivingRecord,
} from "../features/giving/types";
function fail(error: unknown) {
  if (error)
    throw new Error(
      "Giving request could not be confirmed. Refresh before retrying.",
    );
}
function failSave(error: unknown) {
  if (!error) return;
  const code = (error as { code?: unknown }).code;
  throw new GivingSaveError(code === "PT409" ? "conflict" :
    typeof code === "string" && ["42501", "PGRST301", "PGRST302", "PGRST303"].includes(code) ? "denied" :
    code === "22023" ? "invalid" : "unconfirmed");
}
export const supabaseGivingRepository: GivingRepository = {
  async list(filters) {
    const result = await getSupabase().rpc("list_giving", {
      p_search: filters.search,
      p_from: filters.from || undefined,
      p_to: filters.to || undefined,
      p_page: filters.page,
      p_size: filters.size,
    });
    fail(result.error);
    const data = result.data as unknown as {
      rows: {
        id: string;
        updated_at: string;
        giving_date: string;
        service_id: string | null;
        member_id: string | null;
        giving_type: GivingRecord["type"];
        giving_method?: GivingRecord["method"];
        amount: number;
        giver_name: string;
      }[];
      total: number;
      page: number;
      summary: {
        total: number;
        tithe: number;
        offering: number;
        loveGift: number;
      };
    };
    if (!data || !Array.isArray(data.rows) || !data.summary)
      throw new Error("Giving data unavailable.");
    return {
      total: data.total,
      page: data.page,
      summary: Object.fromEntries(
        Object.entries(data.summary).map(([k, v]) => [
          k,
          Math.round(Number(v) * 100),
        ]),
      ) as GivingPageData["summary"],
      rows: data.rows.map((row) => ({
        id: row.id,
        updatedAt: row.updated_at,
        date: row.giving_date,
        serviceId: row.service_id ?? "",
        memberId: row.member_id ?? "",
        type: row.giving_type,
        method: row.giving_method ?? "",
        amount: Number(row.amount).toFixed(2),
        giverName: row.giver_name,
      })),
    };
  },
  async save(draft, id, revision) {
    if (Object.keys(validateGiving(draft)).length)
      throw new GivingSaveError("invalid");
    let result;
    try { result = await getSupabase().rpc("save_giving_v2", {
      p_id: id,
      p_expected_updated_at: revision ?? undefined,
      p_service_id: draft.serviceId || undefined,
      p_giving_date: draft.date,
      p_member_id: draft.memberId || undefined,
      p_giving_type: draft.type,
      p_giving_method: draft.method || undefined,
      p_amount: amountMinor(draft.amount)! / 100,
    }); } catch { throw new GivingSaveError("unconfirmed"); }
    failSave(result.error);
  },
  async remove(id, revision) {
    const result = await getSupabase().rpc("delete_giving", {
      p_id: id,
      p_expected_updated_at: revision,
    });
    fail(result.error);
  },
  async options(kind, search) {
    const result = await getSupabase().rpc("giving_options", {
      p_kind: kind,
      p_search: search,
    });
    fail(result.error);
    if (!Array.isArray(result.data)) throw new Error("Options unavailable");
    return result.data as unknown as GivingOption[];
  },
};
