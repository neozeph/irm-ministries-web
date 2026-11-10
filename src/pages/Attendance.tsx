import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { Notice } from "../components/ui/Notice";

export function Attendance() {
  const [kind, setKind] = useState<"visitor" | "member">("visitor");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [complete, setComplete] = useState(false);
  const completionHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (complete) completionHeading.current?.focus();
  }, [complete]);

  return <div className="form-page">
    <header><div className="container form-nav"><Brand />
      <Link to="/" className="back"><ArrowLeft size={15} aria-hidden="true" />Back to home</Link>
    </div></header>
    <main className="form-wrap"><div className="form-card">
      {complete ? <div className="success">
        <CheckCircle2 size={34} aria-hidden="true" />
        <h1 ref={completionHeading} tabIndex={-1}>Check-in preview complete.</h1>
        <p>No attendance was submitted or recorded. No information was sent or stored.</p>
        <Link className="btn primary" to="/">Return to home</Link>
      </div> : <>
        <h1>It's good to have<br /><em>you with us.</em></h1>
        <p className="lead">We're grateful you chose to spend part of your day with our church family.</p>
        <Notice>Preview only. Use fictional details. This form does not record attendance or send information.</Notice>
        <form autoComplete="off" onSubmit={event => {
          event.preventDefault();
          setName(""); setPhone(""); setAcknowledged(false); setComplete(true);
        }}>
          <fieldset>
            <legend className="label">I am checking in as</legend>
            <div className="choices">{(["visitor", "member"] as const).map(option =>
              <button key={option} type="button" aria-pressed={kind === option}
                className={kind === option ? "selected" : ""}
                onClick={() => { setKind(option); setPhone(""); }}>
                <b>{option === "visitor" ? "Visitor" : "Member"}</b>
                <small>{option === "visitor" ? "I'm visiting IRM" : "I'm part of this church"}</small>
              </button>
            )}</div>
          </fieldset>
          <TextField label="Full name (required)" value={name} onChange={event => setName(event.target.value)} placeholder="Enter a fictional name" required maxLength={100} />
          {kind === "visitor" ? <TextField label="Mobile number (optional)" type="tel" inputMode="tel"
            value={phone} onChange={event => setPhone(event.target.value)} placeholder="Use an example number" maxLength={30} />
            : <p className="hint"><ShieldCheck size={16} aria-hidden="true" />Members will not need an account. The member check-in process is still being planned.</p>}
          <label className="consent"><input type="checkbox" checked={acknowledged}
            onChange={event => setAcknowledged(event.target.checked)} required />
            I understand this is a preview and have used fictional details.
          </label>
          <Button type="submit" fullWidth disabled={!name.trim() || !acknowledged}>Try check-in preview</Button>
          <p className="privacy"><ShieldCheck size={13} aria-hidden="true" />No attendance is recorded in this preview.</p>
        </form>
      </>}
    </div></main>
    <footer className="form-foot">IRM Ministries &middot; Growing together in faith</footer>
  </div>;
}
