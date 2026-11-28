import { getSupabase } from "./supabase";

type RecoveryFailure =
  "session" | "configuration" | "reauthentication" | "password" | "request";
export class PasswordRecoveryError extends Error {
  constructor(
    public readonly reason: RecoveryFailure,
    message: string,
  ) {
    super(message);
    this.name = "PasswordRecoveryError";
  }
}

function passwordFailure(error: {
  code?: string;
  status?: number;
}): PasswordRecoveryError {
  // Match server codes before HTTP status: insufficient_aal also returns 401.
  switch (error.code) {
    case "insufficient_aal":
      return new PasswordRecoveryError(
        "configuration",
        "This account still has a legacy security factor. Ask the project operator to remove it in Supabase Authentication, then request a new reset link.",
      );
    case "reauthentication_needed":
    case "reauthentication_not_valid":
    case "reauth_nonce_missing":
      return new PasswordRecoveryError(
        "reauthentication",
        "Supabase requires a fresh sign-in. Request a new reset email and open its latest link.",
      );
    case "same_password":
      return new PasswordRecoveryError(
        "password",
        "Choose a password different from your current password.",
      );
    case "weak_password":
      return new PasswordRecoveryError(
        "password",
        "Choose a stronger password that meets the account’s password requirements.",
      );
    case "session_not_found":
    case "session_expired":
    case "bad_jwt":
    case "refresh_token_not_found":
    case "refresh_token_already_used":
    case "user_not_found":
      return new PasswordRecoveryError(
        "session",
        "Your reset session has expired. Request a new reset link.",
      );
    default:
      return error.status === 401
        ? new PasswordRecoveryError(
            "session",
            "Your reset session is no longer authorized. Request a new reset link.",
          )
        : new PasswordRecoveryError(
            "request",
            "Unable to update your password. Request a new link or try again.",
          );
  }
}

export async function requestPasswordReset(email: string) {
  const { error } = await getSupabase().auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: new URL("/admin/reset-password", window.location.origin).href,
    },
  );
  if (error)
    throw new Error("Unable to request a reset email. Try again later.");
}

export async function verifyPasswordSession() {
  const { data, error } = await getSupabase().auth.getUser();
  if (error) throw passwordFailure(error);
  if (!data.user)
    throw new PasswordRecoveryError(
      "session",
      "Your reset session has expired. Request a new reset link.",
    );
}

export async function updatePassword(password: string) {
  if (password.length < 12) throw new Error("Use at least 12 characters.");
  await verifyPasswordSession();
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw passwordFailure(error);
}

export async function endPasswordSession() {
  const { error } = await getSupabase().auth.signOut({ scope: "local" });
  if (error)
    throw new Error(
      "Your password changed, but sign-out failed. Try signing out again.",
    );
}
export async function signIn({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  if (!email.includes("@")) {
    const { data, error } = await getSupabase().functions.invoke("username-login", {
      body: { username: email.trim().toLowerCase(), password },
    });
    if (error || typeof data?.access_token !== "string" || typeof data?.refresh_token !== "string")
      throw new Error("Unable to sign in. Check your username or email and password and try again.");
    const session = await getSupabase().auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
    if (session.error || !session.data.user) throw new Error("Unable to sign in.");
    return session.data.user;
  }
  const result = await getSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (result.error || !result.data.user)
    throw new Error(
      "Unable to sign in. Check your email and password and try again.",
    );
  return result.data.user;
}
