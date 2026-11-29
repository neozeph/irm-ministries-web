import { test, expect } from './fixtures';

test('an existing non-operator admin chooses only their own username', async ({ page, context, api }) => {
  api.operator = false;
  let calls = 0;
  await context.route('**/rpc/set_my_admin_username', async route => {
    calls++;
    expect(route.request().postDataJSON()).toEqual({ p_username: 'ana.santos' });
    await route.fulfill({ json: 'ana.santos' });
  });
  await page.goto('/admin/users');
  await page.getByRole('button', { name: 'Choose my username', exact: true }).click();
  await page.getByLabel('Your username', { exact: true }).fill('Ana.Santos');
  await page.getByRole('button', { name: 'Save my username', exact: true }).click();
  await expect(page.getByText('Your username is saved. You can sign in with it or your email.')).toBeVisible();
  expect(calls).toBe(1);
  expect(api.commands).toEqual([]);
});

test('username sign-in installs the session and keeps the password eye control', async ({ page, context, api }) => {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: api.userId, role: 'authenticated', exp: Math.floor(Date.now()/1000)+3600 })).toString('base64url');
  await context.route('**/functions/v1/username-login', async route => {
    expect(route.request().postDataJSON()).toEqual({ username: 'ana.santos', password: 'FictionalOnly123!' });
    await route.fulfill({ json: { access_token: `${header}.${payload}.fictional-signature`, refresh_token: 'fictional-refresh' } });
  });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/admin/login');
  await page.getByLabel('Username or email', { exact: true }).fill('Ana.Santos');
  await page.getByLabel('Password', { exact: true }).fill('FictionalOnly123!');
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type','text');
  await page.screenshot({ path: 'test-results/username-login-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test('an invited admin chooses a username with active access after verified setup', async ({ page, context, api }) => {
  expect(api.commands).toEqual([]);
  await context.route('**/auth/v1/user', route => route.fulfill({ json: { id: api.userId, email: 'fixture@example.test', email_confirmed_at: '2026-11-28' } }));
  await context.route('**/rpc/confirm_admin_invitation', route => route.fulfill({ json: true }));
  let chosen = '';
  await context.route('**/rpc/set_my_admin_username', async route => { chosen = route.request().postDataJSON().p_username; await route.fulfill({ json: chosen }); });
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto('/admin/setup');
  await page.getByLabel('Username (optional)', { exact: true }).fill('Ana.Santos');
  await page.getByLabel('New password', { exact: true }).fill('FictionalOnly123!');
  await page.getByLabel('Confirm password', { exact: true }).fill('FictionalOnly123!');
  await page.screenshot({ path: 'test-results/username-setup-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Set password', exact: true }).click();
  await expect(page.getByText('Your administrator account is ready.')).toBeVisible();
  expect(chosen).toBe('ana.santos');
  expect(api.commands).toEqual([]);
});
