import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const url = 'https://afzxkbamwjmrvnhgfozs.supabase.co';
const test = base.extend<{ networkGuard: void }>({
  networkGuard: [async ({ context }, use) => {
    const unexpected: string[] = [];
    await context.route('**/*', route => {
      const destination = new URL(route.request().url());
      if (['http://localhost:5173', url].includes(destination.origin)) return route.continue();
      if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(destination.hostname)) return route.abort();
      unexpected.push(destination.origin + destination.pathname);
      return route.abort();
    });
    await use();
    expect(unexpected).toEqual([]);
  }, { auto: true }],
});

test('real staging configuration keeps anonymous users outside private routes', async ({ page }) => {
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Administrator accounts' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
});
test('setup without an invitation stays unavailable', async ({ page }) => {
  await page.goto('/admin/setup');
  await expect(page.getByText(/Open a valid invitation link from your email/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Set password' })).toHaveCount(0);
});
test('actual staging RPC and function reject anonymous requests', async ({ request }) => {
  const env = parseEnv(readFileSync('.env.staging.local', 'utf8'));
  expect(env.VITE_SUPABASE_URL).toBe(url);
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!key?.startsWith('sb_publishable_')) throw new Error('Staging publishable key required');
  const headers = { apikey: key };
  const list = await request.post(`${url}/rest/v1/rpc/list_admin_accounts`, { headers, data: {} });
  expect([401, 403]).toContain(list.status());
  const command = await request.post(`${url}/functions/v1/user-management`, { headers, data: {} });
  expect(command.status()).toBe(401);
});
