import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { Brand } from "../components/Brand";
import { Button } from "../ui/Button";
import { TextField } from "../ui/TextField";
import { Notice } from "../ui/Notice";
import { useLogin } from "../features/auth/useLogin";
import { isLogoutPending, logoutStatus } from "../services/localLogout";
export function Login() {
  const login = useLogin();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [logout, setLogout] = useState(logoutStatus);
  useEffect(() => {
    const update = () => setLogout(logoutStatus());
    window.addEventListener('irm:local-logout', update);
    window.addEventListener('storage', update);
    return () => { window.removeEventListener('irm:local-logout', update); window.removeEventListener('storage', update); };
  }, []);
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string; password: string }>({
    defaultValues: { email: "", password: "" },
  });
  return (
    <div className="login-page">
      <div className="login-nav">
        <Brand />
        <Link to="/">Public website</Link>
      </div>
      <main className="login-card">
        <h1>Welcome back.</h1>
        <p>Sign in to your administrator account.</p>
        {(logout === 'failed' || (logout === 'pending' && !isLogoutPending())) && <Notice live tone="error">Private data cleared on this browser. Provider sign-out could not be confirmed. Sign in again to resume access.</Notice>}
        <form
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setError("");
            try {
              await login.mutateAsync(values);
              resetField("password");
              navigate("/admin", { replace: true });
            } catch {
              resetField("password");
              setError(
                "Unable to sign in. Check your username or email and password and try again.",
              );
            } finally {
              login.reset();
            }
          })}
        >
          <TextField
            label="Username or email"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            {...register("email", {
              required: "Enter your username or email.",
              validate: value => /^[a-z][a-z0-9._-]{2,29}$/i.test(value.trim()) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) || "Enter a valid username or email address.",
            })}
            error={errors.email?.message}
            required
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            {...register("password", { required: "Password is required." })}
            error={errors.password?.message}
            required
          />
          {error && (
            <Notice live tone="error">
              {error}
            </Notice>
          )}
          <Button
            type="submit"
            fullWidth
            loading={isSubmitting || login.isPending}
            disabled={logout === 'pending' && isLogoutPending()}
          >
            Sign in
          </Button>
        </form>
        <Link to="/admin/forgot-password">Forgot your password?</Link>
        <small>
          Invite-only access. Only approved, active administrators may enter.
        </small>
      </main>
      <span className="login-foot">IRM Cupang administration</span>
    </div>
  );
}
