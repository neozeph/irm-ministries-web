import { parseBackupDocument } from "./backupValidation";
import type { Json } from "../../types/database.generated";
export interface ChurchBackup {
    format: "irm-church-backup";
    version: 1;
    exportedAt: string;
    church: Record<string, Json>;
    groups: Record<string, Json>[];
    members: Record<string, Json>[];
    services: Record<string, Json>[];
    attendance: Record<string, Json>[];
    giving: Record<string, Json>[];
}
export type RestorePreview = Record<"members" | "services" | "attendance" | "giving", {
    new: number;
    existing: number;
    conflicts: number;
}>;
export function parseBackup(text: string): ChurchBackup { return parseBackupDocument(text); }
