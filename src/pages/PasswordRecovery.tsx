import { PasswordRecoveryPage } from "../features/auth/PasswordRecoveryPage";
export function ForgotPassword() {
  return <PasswordRecoveryPage mode="request" />;
}
export function ResetPassword() {
  return <PasswordRecoveryPage mode="reset" />;
}
