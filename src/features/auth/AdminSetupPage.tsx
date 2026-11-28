import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../../components/Brand";
import { TextField } from "../../ui/TextField";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { getSupabase } from "../../services/supabase";
import { chooseAdminUsername, confirmAdminInvitation } from "../../services/apiUsers";
import { Eye, EyeOff, Check } from "lucide-react";
import { PasswordRecoveryError, updatePassword } from "../../services/apiAuth";

function SetupPasswordField({ label, id, value, onChange, hint, busy, matched, toggleLabel }: {
  label: string; id: string; value: string; onChange: (value: string) => void;
  hint?: string; busy: boolean; matched: boolean; toggleLabel: string;
}) {
  const [visible, setVisible] = useState(false);
  return <div className={`setup-password-field${matched ? " is-matched" : ""}`}>
    <TextField id={id} label={label} hint={hint} type={visible ? "text" : "password"}
      autoComplete="new-password" value={value} onChange={e => onChange(e.target.value)}
      disabled={busy} required minLength={12}
      endAdornment={<button type="button" className="setup-password-toggle" disabled={busy}
        aria-label={`${visible ? "Hide" : "Show"} ${toggleLabel}`} aria-controls={id} aria-pressed={visible}
        onClick={() => setVisible(v => !v)}>
        {visible ? <EyeOff size={19} aria-hidden="true"/> : <Eye size={19} aria-hidden="true"/>}
      </button>}/>
  </div>;
}

export function AdminSetupPage() {
  // Capture provider callback failure before SDK initialization can consume the URL.
  // A retained session must not stand in for the account in a failed invitation link.
  const [callbackFailed] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    return ["error", "error_code"].some(key => query.has(key) || fragment.has(key));
  });
  const [state, setState] = useState<
    "loading" | "password" | "acceptance" | "complete" | "unavailable"
  >("loading");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const matched = password.length >= 12 && password === confirmation;
  useEffect(() => {
    if (callbackFailed) { setState("unavailable"); return; }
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
  }, [callbackFailed]);
  async function completeAcceptance() {
    setBusy(true);
    setError("");
    try { await confirmAdminInvitation(); if (username.trim()) await chooseAdminUsername(username); setState("complete"); }
    catch { setError(username.trim() ? "Password set, but setup could not be completed. The username may be unavailable. Choose another or leave it blank to use your email, then retry." : "Password set, but invitation acceptance could not be confirmed. Retry acceptance without changing your password again."); }
    finally { setBusy(false); }
  }
  const usernameField = (<TextField label="Username (optional)" value={username} onChange={event => setUsername(event.target.value)} disabled={busy}
          autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={30}
          hint="Choose 3–30 characters, starting with a letter. Letters, numbers, dots, underscores and hyphens only. Usernames ignore capitalization and cannot be changed here after saving. Leave blank to use your email."/>);
  return (
    <div className="login-page setup-page">
      <header className="login-nav setup-nav">
        <Brand />
        <Link to="/">Public website</Link>
      </header>
      <main className="login-card">
        <h1>Administrator setup</h1>

        {state === "loading" && (
          <p role="status">Checking your invitation...</p>
        )}
        {state === "unavailable" && (
          <Notice>
            {callbackFailed
              ? "This invitation link has expired or could not be verified. Ask the System Operator for help."
              : "Open a valid invitation link from your email. If it has expired, ask the System Operator for help."}
          </Notice>
        )}
        {state === "password" && (
          <>
            <p>
              Choose a password to finish setting up your account.
            </p>
            <form
              noValidate
              onSubmit={async (event) => {
                event.preventDefault();
                setError("");
                if (username.trim() && !/^[a-z][a-z0-9._-]{2,29}$/i.test(username.trim())) { setError("Enter a valid username, or leave it blank to use your email."); return; }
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
                  await updatePassword(password);
                  setPassword("");
                  setConfirmation("");
                  setState("acceptance");
                  await completeAcceptance();
                } catch (failure) {
                  setError(failure instanceof PasswordRecoveryError
                    ? failure.reason === "session" || failure.reason === "reauthentication"
                      ? "Your invitation session has expired. Open the latest invitation or ask the System Operator for help."
                      : failure.reason === "request"
                        ? "Your password could not be updated. Try again or ask the System Operator for help."
                        : failure.message
                    : "Connection failed. Try again.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {usernameField}
              <SetupPasswordField id="setup-password" label="New password" toggleLabel="new password"
                hint="Use at least 12 characters." value={password} onChange={setPassword} busy={busy} matched={matched}/>
              <SetupPasswordField id="setup-confirmation" label="Confirm password" toggleLabel="confirmation password"
                value={confirmation} onChange={setConfirmation} busy={busy} matched={matched}/>
              <p className="setup-password-status" role="status" aria-live="polite">
                {matched && <><Check size={16} aria-hidden="true"/>Passwords match.</>}
              </p>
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
          {usernameField}
          {error && <Notice live tone="error">{error}</Notice>}
          <Button loading={busy} onClick={() => void completeAcceptance()}>Confirm invitation acceptance</Button>
        </>}
        {state === "complete" && (
          <Notice live>
            <div className="setup-complete">
              <p>Password set.</p>
              <p>Active administrator approval is still required.</p>
              <Link to="/admin/login">Continue to sign in</Link>
            </div>
          </Notice>
        )}
      </main>
    </div>
  );
}
