import { getSupabase } from "./supabase";
import type { ChurchProfile } from "../features/reports/analyticsTypes";
import type { ChurchBackup, RestorePreview } from "../features/settings/backup";
import type { Json } from "../types/database.generated";
import { BackupValidationError } from "../features/settings/backupValidation";
export interface SettingsRepository {
  load(): Promise<ChurchProfile>;
  save(profile: ChurchProfile): Promise<void>;
  backup(): Promise<ChurchBackup>;
  preview(backup: ChurchBackup): Promise<RestorePreview>;
  restore(
    backup: ChurchBackup,
    confirmation: string,
    profile: boolean,
    revision: string,
  ): Promise<void>;
  erase(confirmation: string): Promise<void>;
}
function check(error: unknown) {
  const failure = error as { code?: string; message?: string } | null;
  if (failure?.code === "22023" && /^Invalid backup field [a-zA-Z]+(?:\[\d+\])?(?:\.[a-z_]+)?$/.test(failure.message ?? ""))
    throw new BackupValidationError(failure.message!.slice("Invalid backup field ".length));
  if (error)
    throw new Error(
      "Operation could not be confirmed. Refresh before retrying.",
    );
}
export const settingsRepository: SettingsRepository = {
  async load() {
    const r = await getSupabase()
      .from("church_settings")
      .select("id,church_name,pastor,address,updated_at")
      .single();
    check(r.error);
    if (!r.data) throw new Error("Profile unavailable");
    return r.data;
  },
  async save(p) {
    const r = await getSupabase().rpc("save_church_settings", {
      p_name: p.church_name,
      p_pastor: p.pastor,
      p_address: p.address,
      p_revision: p.updated_at,
    });
    check(r.error);
  },
  async backup() {
    const r = await getSupabase().rpc("download_church_backup");
    check(r.error);
    return r.data as unknown as ChurchBackup;
  },
  async preview(backup) {
    const r = await getSupabase().rpc("preview_church_restore", {
      p_payload: backup as unknown as Json,
    });
    check(r.error);
    return r.data as unknown as RestorePreview;
  },
  async restore(backup, confirmation, profile, revision) {
    const r = await getSupabase().rpc("restore_church_backup", {
      p_payload: backup as unknown as Json,
      p_confirmation: confirmation,
      p_restore_profile: profile,
      p_profile_revision: revision,
    });
    check(r.error);
  },
  async erase(confirmation) {
    const r = await getSupabase().rpc("erase_church_records", {
      p_confirmation: confirmation,
    });
    check(r.error);
  },
};
