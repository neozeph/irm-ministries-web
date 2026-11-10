import { useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { Notice } from "../components/ui/Notice";

export function Login() {
  const [complete, setComplete] = useState(false);
  return <div className="login-page">
    <div className="login-nav"><Brand /><Link to="/" className="back"><ArrowLeft size={15} aria-hidden="true" />Public website</Link></div>
    <main className="login-card">
      <span className="login-icon"><LockKeyhole aria-hidden="true" /></span>
      <h1>Welcome back.</h1>
      <p>Administrator sign-in preview.</p>
      <Notice>Sign-in is not available yet. Use fictional details only; do not enter a real email address or password.</Notice>
      <form autoComplete="off" onSubmit={event => {
        event.preventDefault();
        event.currentTarget.reset();
        setComplete(true);
      }}>
        <TextField label="Example email address" type="email" placeholder="preview@example.com" autoComplete="off" required />
        <TextField label="Example password" type="password" placeholder="Use a fictional password" autoComplete="off" required />
        <Button type="submit" fullWidth>Try sign-in preview</Button>
        {complete && <Notice live>Preview complete. You have not been signed in. No credentials were sent or stored.</Notice>}
      </form>
      <small>Authorized church personnel only.</small>
    </main>
    <span className="login-foot">IRM Ministries &middot; Administration preview</span>
  </div>;
}
