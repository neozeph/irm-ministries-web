import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../../components/Brand";
import { TextField } from "../../ui/TextField";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { getSupabase } from "../../services/supabase";
import { confirmAdminInvitation } from "../../services/apiUsers";

export function AdminSetupPage() {
  const [state, setState] = useState<
    "loading" | "password" | "acceptance" | "complete" | "unavailable"
  >("loading");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    async function check() {
      try {
        const { data, error } = await getSupabase().auth.getUser();
        if (current)
          setState(
            !error && data.user?.email_confirmed_at
              ? "password"
              : "unavailable",
          );
      } catch {
        if (current) setState("unavailable");
      }
    }
    void check();
    return () => {
      current = false;
    };
  }, []);
  async function completeAcceptance() {
    setBusy(true);
    setError("");
    try { await confirmAdminInvitation(); setState("complete"); }
    catch { setError("Password set, but invitation acceptance could not be confirmed. Retry acceptance without changing your password again."); }
    finally { setBusy(false); }
  }
  return (
    <div className="login-page">
      <div className="login-nav">
        <Brand />
        <Link to="/">Public website</Link>
      </div>
      <main className="login-card">
        <h1>Administrator setup</h1>
        {state === "loading" && (
          <p role="status">Checking your invitation...</p>
        )}
        {state === "unavailable" && (
          <Notice>
            Open a valid invitation link from your email. If it has expired, ask
            the project operator for a new invitation.
          </Notice>
        )}
        {state === "password" && (
          <>
            <p>
              Set your administrator password. Authenticator setup is no longer
              required.
            </p>
            <form
              noValidate
              onSubmit={async (event) => {
                event.preventDefault();
                setError("");
                if (password.length < 12) {
                  setError("Use at least 12 characters.");
                  return;
                }
                if (password !== confirmation) {
                  setError("Passwords must match.");
                  return;
                }
                setBusy(true);
                try {
                  const { error } = await getSupabase().auth.updateUser({
                    password,
                  });
                  if (error) {
                    setError(
                      "Your password could not be updated. Try again or request a new invitation.",
                    );
                    return;
                  }
                  setPassword("");
                  setConfirmation("");
                  setState("acceptance");
                  await completeAcceptance();
                } catch {
                  setError("Connection failed. Try again.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <TextField
                label="New password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={12}
              />
              <TextField
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                required
              />
              {error && (
                <Notice live tone="error">
                  {error}
                </Notice>
              )}
              <Button type="submit" loading={busy} fullWidth>
                Set password
              </Button>
            </form>
          </>
        )}
        {state === "acceptance" && <>
          {error && <Notice live tone="error">{error}</Notice>}
          <Button loading={busy} onClick={() => void completeAcceptance()}>Confirm invitation acceptance</Button>
        </>}
        {state === "complete" && (
          <Notice live>
            Password set. <Link to="/admin/login">Continue to sign in</Link>.
            Active administrator approval is still required.
          </Notice>
        )}
      </main>
    </div>
  );
}
