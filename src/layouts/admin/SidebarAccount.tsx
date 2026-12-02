import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { getSupabase } from "../../services/supabase";
import { clearPrivateCache } from "../../services/queryClient";
import { setLogoutStatus } from "../../services/localLogout";
export function SidebarAccount({ collapsed }: { collapsed: boolean }) {
  const client = useQueryClient(),
    navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const profile = useQuery({
    queryKey: ["admin-profile-display"],
    queryFn: async () => {
      const result = await getSupabase().rpc("get_my_admin_profile");
      if (result.error || !result.data) throw new Error("Profile unavailable");
      return result.data;
    },
    retry: false,
  });
  const roleQuery = useQuery({
    queryKey: ["admin-account-role"],
    queryFn: async () => {
      const result = await getSupabase().rpc("user_management_access");
      if (result.error || typeof result.data !== "boolean") throw new Error("Role unavailable");
      return result.data;
    },
    retry: false,
  });
  const role = roleQuery.isPending ? "Checking role…" : roleQuery.isError ? "Role unavailable" : roleQuery.data ? "System Operator" : "Administrator";
  const name = profile.data || "Administrator";
  return (
    <div className="sidebar-account">
      <button
        className="sidebar-action"
        title="Sign out"
        disabled={busy}
        onClick={async () => {
          if (busy) return;
          setBusy(true);
          setLogoutStatus('pending');
          clearPrivateCache(client);
          navigate('/admin/login', { replace: true });
          try {
            const result = await getSupabase().auth.signOut({ scope: "local" });
            if (result.error) throw result.error;
            setLogoutStatus('complete');
          } catch {
            setLogoutStatus('failed');
          } finally {
            setBusy(false);
          }
        }}
      >
        <LogOut size={19} aria-hidden="true" />
        <span className={collapsed ? "sr-only" : ""}>
          {busy ? "Signing out…" : "Sign out"}
        </span>
      </button>
      <div
        className="sidebar-profile"
        aria-label={`${role}: ${name}`}
        title={`${name} · ${role}`}
      >
        <span className="sidebar-avatar" aria-hidden="true">
          {Array.from(name)[0]?.toLocaleUpperCase()}
        </span>
        <span className={collapsed ? "sr-only" : "sidebar-profile-identity"}><span>{name}</span><small>{role}</small></span>
      </div>
    </div>
  );
}
