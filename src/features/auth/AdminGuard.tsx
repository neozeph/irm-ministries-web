import { LoaderCircle } from "lucide-react";
import { AdminAccessContext } from "./AdminAccessContext";
import { useQueryClient } from "@tanstack/react-query";
import { clearPrivateCache } from "../../services/queryClient";
import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getSupabase } from "../../services/supabase";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { resetDemoMembers } from "../members/data/members.store";
import { logoutStatus, setLogoutStatus } from "../../services/localLogout";

type Access = "checking" | "anonymous" | "allowed" | "denied" | "error";
export function AdminGuard() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<Access>("checking");
  const [version, setVersion] = useState(0);
  const previousUser = useRef<string | null>(null);
  const resolvedUser = useRef<string | null>(null);
  const checkedAt = useRef(0);
  useEffect(() => {
    let unsubscribe = () => {};
    try {
      const { data } = getSupabase().auth.onAuthStateChange(
        (event, session) => {
          const id = session?.user.id ?? null;
          if (id !== previousUser.current) {
            resolvedUser.current = null;
            resetDemoMembers();
            clearPrivateCache(queryClient);
            previousUser.current = id;
          }
          if (
            id &&
            id === resolvedUser.current &&
            (event === "SIGNED_IN" || event === "INITIAL_SESSION")
          )
            return;
          if (!resolvedUser.current || id !== resolvedUser.current)
            setState("checking");
          setVersion((v) => v + 1);
        },
      );
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      setState("error");
    }
    const foreground = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - checkedAt.current > 60000
      ) {
        if (!resolvedUser.current) setState("checking");
        setVersion((v) => v + 1);
      }
    };
    const localLogout = () => {
      if (logoutStatus()) {
        resolvedUser.current = null;
        clearPrivateCache(queryClient);
        setState('anonymous');
        setVersion(v => v + 1);
      }
    };
    window.addEventListener('irm:local-logout', localLogout);
    window.addEventListener('storage', localLogout);
    document.addEventListener("visibilitychange", foreground);
    window.addEventListener("irm:refresh-access", foreground);
    return () => {
      unsubscribe();
      window.removeEventListener('irm:local-logout', localLogout);
      window.removeEventListener('storage', localLogout);
      document.removeEventListener("visibilitychange", foreground);
      window.removeEventListener("irm:refresh-access", foreground);
    };
  }, [queryClient]);
  useEffect(() => {
    let current = true;
    async function verify() {
      if (logoutStatus()) { setState('anonymous'); return; }
      try {
        const client = getSupabase();
        const user = await client.auth.getUser();
        if (!current) return;
        if (!user.data.user) {
          clearPrivateCache(queryClient);
          setState("anonymous");
          return;
        }
        if (user.error) {
          clearPrivateCache(queryClient);
          setState("error");
          return;
        }
        previousUser.current = user.data.user.id;
        const result = await client.rpc("get_admin_access");
        if (!current) return;
        if (result.error) {
          clearPrivateCache(queryClient);
          setState("error");
          return;
        }
        if (!(result.data?.length === 1 && result.data[0].is_active))
          clearPrivateCache(queryClient);
        checkedAt.current = Date.now();
        resolvedUser.current =
          result.data?.length === 1 && result.data[0].is_active
            ? user.data.user.id
            : null;
        setState(
          result.data?.length === 1 && result.data[0].is_active
            ? "allowed"
            : "denied",
        );
      } catch {
        if (current) {
          clearPrivateCache(queryClient);
          setState("error");
        }
      }
    }
    void verify();
    return () => {
      current = false;
    };
  }, [version, queryClient]);
  if (logoutStatus() || state === "anonymous") return <Navigate to="/admin/login" replace />;
  if (state === "allowed")
    return (
      <AdminAccessContext.Provider
        value={{
          userId: resolvedUser.current!,
          refresh: () => {
            checkedAt.current = 0;
            window.dispatchEvent(new Event("irm:refresh-access"));
          },
        }}
      >
        <Outlet />
      </AdminAccessContext.Provider>
    );
  if (state === "checking")
    return (
      <main className="form-wrap">
        <div className="access-check-loader" role="status"><LoaderCircle className="access-check-spinner" size={32} aria-hidden="true"/><p>Checking administrator access...</p></div>
      </main>
    );
  return (
    <main className="form-wrap">
      <section className="form-card">
        <h1>
          {state === "denied" ? "Access denied" : "Access could not be checked"}
        </h1>
        <Notice>
          {state === "denied"
            ? "This account does not have active administrator approval."
            : "Check your connection and try again. Protected pages remain closed."}
        </Notice>
        <div className="member-form-actions">
          <Button
            onClick={() => {
              setState("checking");
              setVersion((v) => v + 1);
            }}
          >
            Retry
          </Button>
          <Button
            variant="quiet"
            onClick={async () => {
              setLogoutStatus('pending');
              resetDemoMembers();
              clearPrivateCache(queryClient);
              try {
                const result = await getSupabase().auth.signOut({ scope: "local" });
                setLogoutStatus(result.error ? 'failed' : 'complete');
              } catch {
                setLogoutStatus('failed');
              } finally {
                setState("anonymous");
              }
            }}
          >
            Sign out
          </Button>
        </div>
      </section>
    </main>
  );
}
