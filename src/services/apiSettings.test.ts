import { beforeEach, expect, it, vi } from "vitest";
import { settingsRepository } from "./apiSettings";
import { BackupValidationError } from "../features/settings/backupValidation";
import type { ChurchBackup } from "../features/settings/backup";
const rpc = vi.fn();
vi.mock("./supabase", () => ({ getSupabase: () => ({ rpc }) }));
beforeEach(() => rpc.mockReset());
it("shows safe backend validation locations without exposing record contents", async () => {
  rpc.mockResolvedValue({ error: { code: "22023", message: "Invalid backup field giving[2].amount" } });
  await expect(settingsRepository.preview({} as ChurchBackup)).rejects.toThrow(BackupValidationError);
  await expect(settingsRepository.preview({} as ChurchBackup)).rejects.toThrow("giving[2].amount");
});
it("conceals arbitrary server messages even when they use the validation SQLSTATE", async () => {
  rpc.mockResolvedValue({ error: { code: "22023", message: "Invalid backup field private personal details" } });
  await expect(settingsRepository.preview({} as ChurchBackup)).rejects.toThrow("Operation could not be confirmed");
});
