import { worshipSchedule } from "../../../content/publicContent";
export function loadSettings() {
  return {
    location: "Cupang, Pandi, Bulacan",
    schedule: worshipSchedule,
    security:
      "Supabase Auth is connected. Active administrator approval is required. Login uses email and password without mandatory MFA.",
  };
}
