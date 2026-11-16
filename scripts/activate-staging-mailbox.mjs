// Activates only the already accepted mailbox invitation from this staging run.
// The user's password and browser session are never read or used.
import { createClient } from '@supabase/supabase-js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
const ref = 'afzxkbamwjmrvnhgfozs', url = `https://${ref}.supabase.co`;
const state = JSON.parse(readFileSync('.staging/acceptance-fixtures.json', 'utf8'));
const exec = promisify(execFile), cliPath = resolve('node_modules/supabase/dist/supabase.js');
const q = s => `'${String(s).replaceAll("'", "''")}'`;
async function cli(args) { return JSON.parse((await exec(process.execPath, [cliPath, ...args], { maxBuffer: 2 * 1024 * 1024 })).stdout); }
async function sql(text) {
  const file = resolve('.staging', `query-${randomUUID()}.sql`); writeFileSync(file, text, { flag: 'wx' });
  try { return (await cli(['db', 'query', `--remote=${ref}`, '--read-only', '--file', file, '--output', 'json'])).rows; }
  finally { unlinkSync(file); }
}
async function main() {
  if (!process.argv.includes('--activate-accepted-test-account') || state.projectRef !== ref || !/^[\da-f-]{36}$/i.test(state.mailboxOperation)) throw new Error('Explicit staging mailbox target required');
  if (!process.env.IRM_STAGING_TEST_EMAIL) throw new Error('Approved mailbox required for identity match');
  const rows = await sql(`select p.id,p.updated_at,p.is_active,i.state,lower(u.email)=lower(${q(process.env.IRM_STAGING_TEST_EMAIL)}) as mailbox_matches from private.admin_invitations i join auth.users u on u.id=i.auth_user_id join public.profiles p on p.auth_user_id=u.id where i.id=${q(state.mailboxOperation)} and p.display_name='Staging Mailbox Test';`);
  if (rows.length !== 1 || rows[0].state !== 'accepted' || rows[0].is_active || !rows[0].mailbox_matches) throw new Error('Accepted inactive mailbox identity not verified');
  console.log('PASS exact requested staging mailbox is accepted and still inactive');
  const keys = await cli(['projects', 'api-keys', `--remote=${ref}`, '--output', 'json']);
  const list = Array.isArray(keys) ? keys : keys.api_keys;
  const service = list.find(k => k.name === 'service_role')?.api_key, pub = list.find(k => k.type === 'publishable')?.api_key;
  if (!service || !pub) throw new Error('Staging runtime keys unavailable');
  const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const admin = createClient(url, service, opts), actor = state.fixtures.operator.userId;
  const owned = await admin.auth.admin.getUserById(actor);
  if (owned.error || owned.data.user?.user_metadata?.staging_run !== state.run) throw new Error('Fictional operator ownership failed');
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email: owned.data.user.email });
  if (link.error || !link.data.properties?.hashed_token) throw new Error('Operator fixture session generation failed');
  const client = createClient(url, pub, opts);
  const verified = await client.auth.verifyOtp({ type: 'magiclink', token_hash: link.data.properties.hashed_token });
  if (verified.error || !verified.data.session) throw new Error('Operator fixture verification failed');
  const response = await fetch(`${url}/functions/v1/user-management`, { method: 'POST', headers: { apikey: pub, Authorization: `Bearer ${verified.data.session.access_token}`, Origin: 'http://localhost:5173', 'Content-Type': 'application/json' }, body: JSON.stringify({ id: randomUUID(), command: 'activate', target: rows[0].id, revision: rows[0].updated_at }), signal: AbortSignal.timeout(30000) });
  const outcome = await response.json();
  if (!response.ok || outcome.status !== 'succeeded') throw new Error('Activation not confirmed; inspect recorded state before retry');
  const final = await sql(`select p.is_active,i.state from private.admin_invitations i join public.profiles p on p.auth_user_id=i.auth_user_id where i.id=${q(state.mailboxOperation)};`);
  if (final.length !== 1 || !final[0].is_active || final[0].state !== 'accepted') throw new Error('Activation postflight failed');
  state.mailboxActivated = true;
  writeFileSync('.staging/acceptance-fixtures.json', JSON.stringify(state, null, 2));
  console.log('PASS deployed Edge activated only the accepted test mailbox; database postflight confirms active');
  await client.auth.signOut({ scope: 'local' });
}
main().catch(() => { console.error('Test-mailbox activation stopped; no password/session exposed. Inspect current state before retry.'); process.exitCode = 1; });
