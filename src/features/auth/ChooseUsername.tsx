import { useState } from 'react';
import { chooseAdminUsername } from '../../services/apiUsers';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { TextField } from '../../ui/TextField';

export function ChooseUsername() {
  const [open, setOpen] = useState(false), [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState(false);
  return <>
    {saved ? <p role="status">Your username is saved. You can sign in with it or your email.</p> :
      <Button variant="quiet" onClick={() => { setOpen(true); setError(''); }}>Choose my username</Button>}
    {open && <Modal open title="Choose your sign-in username" busy={busy} onClose={() => setOpen(false)}>
      <form noValidate onSubmit={async event => {
        event.preventDefault();
        if (busy) return;
        if (!/^[a-z][a-z0-9._-]{2,29}$/i.test(username.trim())) { setError('Enter a valid username.'); return; }
        setBusy(true); setError('');
        try { await chooseAdminUsername(username); setSaved(true); setOpen(false); }
        catch { setError('This username is unavailable, or you have already chosen one. Your email login still works.'); }
        finally { setBusy(false); }
      }}>
        <TextField label="Your username" value={username} onChange={event => setUsername(event.target.value)} disabled={busy} maxLength={30} autoComplete="username" autoCapitalize="none" spellCheck={false}
          hint="3–30 characters, starting with a letter. Letters, numbers, dots, underscores and hyphens. Usernames ignore capitalization and cannot be changed here once saved."/>
        {error && <p role="alert" className="field-error">{error}</p>}
        <Button type="submit" loading={busy}>Save my username</Button>
      </form>
    </Modal>}
  </>;
}
