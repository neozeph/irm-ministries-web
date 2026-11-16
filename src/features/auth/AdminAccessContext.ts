import { createContext, useContext } from "react";
export const AdminAccessContext = createContext<{
  userId: string;
  refresh: () => void;
} | null>(null);
export function useAdminAccess() {
  return useContext(AdminAccessContext);
}
