// @vitest-environment node
import { afterEach, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) {
    if (dirname(resolve(dir)) !== resolve(tmpdir()) || !basename(dir).startsWith('irm-staging-launcher-'))
      throw new Error('Unexpected test cleanup path');
    rmSync(dir, { recursive: true, force: true });
  }
});
function check(url: string, key = 'sb_publishable_fictional_test_only') {
  const dir = mkdtempSync(join(tmpdir(), 'irm-staging-launcher-')); dirs.push(dir);
  writeFileSync(join(dir, '.env.staging.local'), `VITE_SUPABASE_URL=${url}\nVITE_SUPABASE_PUBLISHABLE_KEY=${key}\n`);
  // A shared production env file must never override the explicit staging input.
  writeFileSync(join(dir, '.env.local'), 'VITE_SUPABASE_URL=https://production.example.test\n');
  return spawnSync(process.execPath, [resolve('scripts/dev-staging.mjs'), '--check-config'], { cwd: dir, encoding: 'utf8' });
}
it('uses only the named staging project and prints no key', () => {
  const r = check('https://afzxkbamwjmrvnhgfozs.supabase.co');
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('http://localhost:5173');
  expect(r.stdout + r.stderr).not.toContain('sb_publishable_fictional_test_only');
});
it('refuses another project before opening a server', () => {
  const r = check('https://production.example.test');
  expect(r.status).not.toBe(0);
  expect(r.stderr).toContain('Staging URL must match');
});
it('refuses placeholder/secret keys without logging their values', () => {
  const r = check('https://afzxkbamwjmrvnhgfozs.supabase.co', 'sb_secret_fictional_test_only');
  expect(r.status).not.toBe(0);
  expect(r.stderr).toContain('staging publishable key');
  expect(r.stdout + r.stderr).not.toContain('sb_secret_fictional_test_only');
});
