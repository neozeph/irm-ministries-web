import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { getSupabase } from "../../services/supabase";
import { clearPrivateCache } from "../../services/queryClient";
import { resetDemoMembers } from "../../features/members/data/members.store";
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
          resetDemoMembers();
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
        aria-label={`Administrator: ${name}`}
        title={name}
      >
        <span className="sidebar-avatar" aria-hidden="true">
          {Array.from(name)[0]?.toLocaleUpperCase()}
        </span>
        <span className={collapsed ? "sr-only" : ""}>{name}</span>
      </div>
    </div>
  );
}
