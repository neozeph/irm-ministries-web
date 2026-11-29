import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Brand } from "../../components/Brand";
import { Button } from "../../ui/Button";
import { TextField } from "../../ui/TextField";
import { Notice } from "../../ui/Notice";
import {
  PasswordRecoveryError,
  verifyPasswordSession,
} from "../../services/apiAuth";
import { clearPrivateCache } from "../../services/queryClient";
import { getSupabase } from "../../services/supabase";
import { usePasswordRecovery } from "./usePasswordRecovery";

type Fields = { email: string; password: string; confirmation: string };

export function PasswordRecoveryPage({ mode }: { mode: "request" | "reset" }) {
  const { request, update, signOut } = usePasswordRecovery();
  const client = useQueryClient();
  const [session, setSession] = useState<"checking" | "ready" | "unavailable">(
    "checking",
  );
  const [complete, setComplete] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    getValues,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Fields>({
    defaultValues: { email: "", password: "", confirmation: "" },
  });
  const [password, confirmation] = watch(["password", "confirmation"]);
  const comparing = confirmation.length > 0;
  const passwordsMatch = password === confirmation;

  useEffect(() => {
    if (mode !== "reset") return;
    clearPrivateCache(client);
    let current = true;
    let revision = 0;
    async function check() {
      if (!current) return;
      const attempt = ++revision;
      try {
        await verifyPasswordSession();
        if (current && attempt === revision) setSession("ready");
      } catch {
        if (current && attempt === revision) setSession("unavailable");
      }
    }
    // Keep the callback synchronous: Supabase Auth calls must run outside its lock.
    let unsubscribe = () => {};
    try {
      const { data } = getSupabase().auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          revision++;
          if (current) setSession("unavailable");
        } else if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
          void Promise.resolve().then(check);
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      /* The verification below presents unavailable configuration safely. */
    }
    void check();
    return () => {
      current = false;
      unsubscribe();
    };
  }, [mode, client]);

  async function finishSignOut() {
    setError("");
    try {
      await signOut.mutateAsync();
      setSignedOut(true);
    } catch {
      setError(
        "Your password changed, but sign-out failed. Try signing out again.",
      );
    } finally {
      signOut.reset();
    }
  }

  return (
    <div className="login-page">
      <div className="login-nav">
        <Brand />
        <Link to="/">Public website</Link>
      </div>
      <main className="login-card">
        <h1>
          {mode === "request" ? "Forgot your password?" : "Set a new password"}
        </h1>
        {complete ? (
          <>
            <Notice live>
              {mode === "request"
                ? "If an account exists for that email, you’ll receive a reset link. Check your inbox and spam folder."
                : "Your password has been updated. Administrator approval is still required to access the workspace."}
            </Notice>
            {mode === "request" || signedOut ? (
              <Link to="/admin/login">Back to sign in</Link>
            ) : (
              <Button
                onClick={() => void finishSignOut()}
                loading={signOut.isPending}
              >
                Sign out to finish
              </Button>
            )}
          </>
        ) : mode === "reset" && session !== "ready" ? (
          <>
            {session === "checking" ? (
              <p role="status">Checking your reset link...</p>
            ) : (
              <Notice>
                This reset link is unavailable or has expired. Request a new
                link and open it in this browser.
              </Notice>
            )}
            <Link to="/admin/forgot-password">Request a new reset link</Link>
          </>
        ) : (
          <>
            <p>
              {mode === "request"
                ? "Enter the email address used for your administrator account."
                : "Choose a password with at least 12 characters."}
            </p>
            <form
              noValidate
              onSubmit={handleSubmit(async (values) => {
                setError("");
                try {
                  if (mode === "request")
                    await request.mutateAsync(values.email);
                  else {
                    await update.mutateAsync(values.password);
                    clearPrivateCache(client);
                  }
                  reset();
                  setComplete(true);
                  if (mode === "reset") await finishSignOut();
                } catch (failure) {
                  if (
                    mode === "reset" &&
                    failure instanceof PasswordRecoveryError
                  ) {
                    setError(failure.message);
                    if (failure.reason === "session") {
                      reset();
                      setSession("unavailable");
                      clearPrivateCache(client);
                    }
                  } else
                    setError(
                      mode === "request"
                        ? "Unable to request a reset email. Try again later."
                        : "Unable to update your password. Request a new link or try again.",
                    );
                } finally {
                  request.reset();
                  update.reset();
                }
              })}
            >
              {mode === "request" ? (
                <TextField
                  label="Email address"
                  type="email"
                  autoComplete="username"
                  required
                  {...register("email", {
                    required: "Email is required.",
                    setValueAs: (value: string) => value.trim(),
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Enter a valid email address.",
                    },
                  })}
                  error={errors.email?.message}
                  disabled={isSubmitting}
                />
              ) : (
                <>
                  <TextField
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    {...register("password", {
                      deps: ["confirmation"],
                      required: "Password is required.",
                      minLength: {
                        value: 12,
                        message: "Use at least 12 characters.",
                      },
                    })}
                    error={errors.password?.message}
                    disabled={isSubmitting}
                  />
                  <TextField
                    label="Confirm password"
                    aria-describedby="recovery-password-match"
                    type="password"
                    autoComplete="new-password"
                    required
                    {...register("confirmation", {
                      required: "Confirm your password.",
                      validate: (value) =>
                        value === getValues("password") ||
                        "Passwords must match.",
                    })}
                    error={errors.confirmation?.message}
                    disabled={isSubmitting}
                  />
                  <p id="recovery-password-match" role="status" aria-live="polite"
                    className={`password-match-status${comparing ? passwordsMatch ? " is-match" : " is-mismatch" : ""}`}>
                    {comparing ? passwordsMatch ? "Passwords match." : "Passwords don’t match." : "Re-enter your new password to confirm it."}
                  </p>
                </>
              )}
              <Button type="submit" fullWidth loading={isSubmitting}>
                {mode === "request" ? "Send reset link" : "Update password"}
              </Button>
            </form>
            <Link to="/admin/login">Back to sign in</Link>
          </>
        )}
        {error && (
          <Notice tone="error" live>
            {error}
          </Notice>
        )}
      </main>
      <span className="login-foot">IRM Cupang administration</span>
    </div>
  );
}
