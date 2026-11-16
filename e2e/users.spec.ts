import { test, expect, ids } from './fixtures';

test.beforeEach(async ({ api }) => { expect(api.commands).toEqual([]); });
for (const access of ['anonymous', 'inactive', 'unapproved'] as const) {
  test(`${access} cannot view accounts`, async ({ page, api }) => {
    api.signedIn = access !== 'anonymous'; api.active = access !== 'inactive'; api.approved = access !== 'unapproved';
    await page.goto('/admin/users');
    if (access === 'anonymous') await expect(page).toHaveURL(/\/admin\/login/);
    else await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Administrator accounts' })).toHaveCount(0);
  });
}
test('ordinary administrator can read but cannot manage', async ({ page, api }) => {
  api.operator = false;
  await page.goto('/admin/users');
  await expect(page.getByRole('row', { name: /Fictional Alex/ })).toBeVisible();
  for (const name of ['Invite administrator', 'Deactivate', 'Activate', 'Resend', 'Cancel invitation'])
    await expect(page.getByRole('button', { name, exact: true })).toBeDisabled();
  expect(api.commands).toEqual([]);
});
test('operator validates invitation and displays pending account', async ({ page, api }) => {
  await page.goto('/admin/users');
  await page.getByRole('button', { name: 'Invite administrator', exact: true }).click();
  await page.getByRole('button', { name: 'Send invitation' }).click();
  await expect(page.getByText('Enter the invitation email.')).toBeVisible();
  await expect(page.getByText('Enter at least two characters.')).toBeVisible();
  expect(api.commands).toEqual([]);
  await page.getByLabel('Display name', { exact: true }).fill('Dana');
  await page.getByLabel('Invitation email').fill('dana@example.test');
  await page.getByRole('button', { name: 'Send invitation' }).click();
  await expect(page.getByText(/Account operation confirmed/)).toBeVisible();
  await expect(page.getByRole('row', { name: /Fictional Dana/ })).toContainText('provider accepted');
  expect(api.commands[0]).toMatchObject({ command: 'invite', name: 'Dana', email: 'dana@example.test' });
  expect(api.commands[0].id).toMatch(/^[\da-f-]{36}$/);
});
for (const action of ['resend', 'cancel'] as const) {
  test(`${action} requires explicit confirmation and invitation revision`, async ({ page, api }) => {
    await page.goto('/admin/users');
    const row = page.getByRole('row', { name: /Fictional Casey/ });
    const open = () => row.getByRole('button', { name: action === 'resend' ? 'Resend' : 'Cancel invitation' }).click();
    await open(); await page.getByRole('button', { name: 'Back', exact: true }).click();
    expect(api.commands).toEqual([]);
    await open(); await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(page.getByText(/Account operation confirmed/)).toBeVisible();
    expect(api.commands[0]).toMatchObject({ command: action, target: ids.Casey, revision: '2026-11-15T00:00:00Z' });
  });
}
test('accepted account needs activation, then deactivation reason and confirmation', async ({ page, api }) => {
  await page.goto('/admin/users');
  const row = page.getByRole('row', { name: /Fictional Blair/ });
  await expect(row).toContainText('accepted');
  await row.getByRole('button', { name: 'Activate', exact: true }).click();
  expect(api.commands).toEqual([]);
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(row.getByRole('button', { name: 'Deactivate', exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Deactivate', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm', exact: true })).toBeDisabled();
  await page.getByLabel('Deactivation reason').fill('Fictional approved removal');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(row).toContainText('deactivated');
  expect(api.commands[1]).toMatchObject({ command: 'deactivate', reason: 'Fictional approved removal' });
  expect(api.commands[1].revision).not.toBe(api.commands[0].revision);
});
for (const outcome of ['failed', 'reconciliation', 'denied'] as const) {
  test(`${outcome} never reports success or changes account status`, async ({ page, api }) => {
    api.outcome = outcome;
    await page.goto('/admin/users');
    await page.getByRole('row', { name: /Fictional Blair/ }).getByRole('button', { name: 'Activate', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(page.getByText(outcome === 'failed' ? /Provider rejected/ : outcome === 'reconciliation' ? /Reconciliation required/ : /Operation could not be confirmed or was denied/)).toBeVisible();
    await expect(page.getByText(/Account operation confirmed/)).toHaveCount(0);
    await expect(page.getByRole('row', { name: /Fictional Blair/ })).toContainText('accepted');
    expect(api.commands).toHaveLength(1);
  });
}
test('last active administrator denial preserves active status', async ({ page, api }) => {
  api.rows = [api.rows[0]]; api.outcome = 'denied';
  await page.goto('/admin/users');
  await page.getByRole('button', { name: 'Deactivate', exact: true }).click();
  await page.getByLabel('Deactivation reason').fill('Fictional removal');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Operation could not be confirmed');
  const row = page.getByRole('row', { name: /Fictional Alex/ });
  await expect(row.getByRole('cell').first()).toHaveText('active');
  await expect(row.getByRole('button', { name: 'Deactivate', exact: true })).toBeVisible();
  await expect(page.getByText(/Account operation confirmed/)).toHaveCount(0);
});
test('logout during a late operation clears account UI and ignores its completion', async ({ page, api }) => {
  await page.goto('/admin/users');
  await page.getByRole('row', { name: /Fictional Blair/ }).getByRole('button', { name: 'Activate', exact: true }).click();
  let release!: () => void;
  api.hold = new Promise<void>(resolve => { release = resolve; });
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect.poll(() => api.commands.length).toBe(1);
  // Busy dialogs block background controls. Simulate sign-out in another tab
  // through the real Supabase browser channel while the request is held.
  api.signedIn = false;
  await page.evaluate(() => {
    const channel = new BroadcastChannel('sb-127-auth-token');
    channel.postMessage({ event: 'SIGNED_OUT', session: null });
    channel.close();
  });
  await expect(page).toHaveURL(/\/admin\/login/);
  const completion = page.waitForResponse(r => r.url().endsWith('/functions/v1/user-management'));
  release();
  await (await completion).finished();
  await page.evaluate(async () => { await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))); });
  await expect(page.getByText(/Fictional Blair|Account operation confirmed/)).toHaveCount(0);
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('sidebar logout clears private accounts', async ({ page, api }) => {
  await page.goto('/admin/users');
  await expect(page.getByRole('row', { name: /Fictional Alex/ })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  expect(api.signedIn).toBe(false);
  await expect(page.getByText('Fictional Alex')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('sb-127-auth-token'))).toBeNull();
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('switching identity replaces the previous account list', async ({ page, api }) => {
  await page.goto('/admin/users');
  await expect(page.getByRole('row', { name: /Fictional Alex/ })).toBeVisible();
  api.rows = [{ ...api.rows[0], id: ids.Other, display_name: 'Fictional Other' }];
  api.userId = '22222222-2222-4222-8222-222222222222';
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('sb-127-auth-token')!);
    session.user.id = '22222222-2222-4222-8222-222222222222';
    const channel = new BroadcastChannel('sb-127-auth-token');
    channel.postMessage({ event: 'SIGNED_IN', session }); channel.close();
  });
  await expect(page.getByRole('row', { name: /Fictional Other/ })).toBeVisible();
  await expect(page.getByText('Fictional Alex')).toHaveCount(0);
});

test('late account list cannot overwrite a switched session', async ({ page, api }) => {
  await page.goto('/admin/users');
  await expect(page.getByRole('row', { name: /Fictional Alex/ })).toBeVisible();
  let release!: () => void;
  api.hold = new Promise<void>(resolve => { release = resolve; });
  const request = page.waitForRequest(r => r.url().endsWith('/rpc/list_admin_accounts'));
  await page.getByLabel('Search display name').fill('Alex');
  await request;
  api.hold = undefined;
  api.rows = [{ ...api.rows[0], id: ids.Other, display_name: 'Fictional Other' }];
  api.userId = '22222222-2222-4222-8222-222222222222';
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('sb-127-auth-token')!);
    session.user.id = '22222222-2222-4222-8222-222222222222';
    const channel = new BroadcastChannel('sb-127-auth-token');
    channel.postMessage({ event: 'SIGNED_IN', session }); channel.close();
  });
  await expect(page.getByRole('row', { name: /Fictional Other/ })).toBeVisible();
  const completion = page.waitForResponse(r => r.url().endsWith('/rpc/list_admin_accounts'));
  release(); await (await completion).finished();
  await page.evaluate(async () => { await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))); });
  await expect(page.getByRole('row', { name: /Fictional Other/ })).toBeVisible();
  await expect(page.getByText('Fictional Alex')).toHaveCount(0);
});

test('failed logout closes private views and blocks retained session re-entry', async ({ page, api }) => {
  api.logoutFails = true;
  await page.goto('/admin/users');
  await expect(page.getByRole('row', { name: /Fictional Alex/ })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByText(/Provider sign-out could not be confirmed/)).toBeVisible();
  await expect(page.getByText('Fictional Alex')).toHaveCount(0);
  expect(api.signedIn).toBe(true);
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByText(/Provider sign-out could not be confirmed/)).toBeVisible();
});

test('a stale target revision receives no false success', async ({ page, api }) => {
  await page.goto('/admin/users');
  await page.getByRole('row', { name: /Fictional Blair/ }).getByRole('button', { name: 'Activate', exact: true }).click();
  api.rows[1].updated_at = '2026-11-15T00:01:00Z';
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Operation could not be confirmed');
  await expect(page.getByText(/Account operation confirmed/)).toHaveCount(0);
  expect(api.rows[1].state).toBe('accepted');
});

test('an interrupted logout stays private but allows fresh login after reload', async ({ page, api }) => {
  await page.goto('/admin/login');
  await page.evaluate(() => localStorage.setItem('irm:logout-required', 'pending'));
  await page.reload();
  await expect(page.getByText(/Provider sign-out could not be confirmed/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/admin\/login/);
  expect(api.commands).toEqual([]);
});

for(const operator of [true,false]) {
 test(`failed invitation reissue is explicit and operator-only: ${operator}`,async({page,api})=>{
  api.operator=operator;api.rows.push({id:ids.Other,display_name:'Fictional Failed',state:'failed',is_active:false,invitation_id:ids.Other,invitation_revision:'2026-11-16T00:00:00Z',created_at:'2026-11-15T00:00:00Z',updated_at:'2026-11-15T00:00:00Z',last_operation:'failed'});
  await page.goto('/admin/users');const row=page.getByRole('row',{name:/Fictional Failed/});const action=row.getByRole('button',{name:'Reissue invitation'});
  if(!operator){await expect(action).toBeDisabled();expect(api.commands).toEqual([]);return;}
  await action.click();await expect(page.getByRole('button',{name:'Confirm',exact:true})).toBeDisabled();
  await page.getByLabel('Reissue reason').fill('Mail provider configured');await page.screenshot({path:'test-results/reissue-dialog-desktop.png',fullPage:true});await page.getByRole('button',{name:'Back',exact:true}).click();expect(api.commands).toEqual([]);
  await page.setViewportSize({width:390,height:844});
  await action.click();await page.getByLabel('Reissue reason').fill('Mail provider configured');
  const dialog=page.getByRole('dialog',{name:'Confirm reissue'});await expect(dialog).toBeVisible();const box=await dialog.boundingBox();expect(box?.x).toBeGreaterThanOrEqual(0);expect(box?.width).toBeLessThanOrEqual(390);
  await page.screenshot({path:'test-results/reissue-dialog-mobile.png',fullPage:true});await page.getByRole('button',{name:'Confirm',exact:true}).click();
  await expect(row).toContainText('provider accepted');expect(api.commands).toHaveLength(1);
  expect(api.commands[0]).toEqual({id:expect.stringMatching(/^[\da-f-]{36}$/),command:'reissue',target:ids.Other,revision:'2026-11-16T00:00:00Z',reason:'Mail provider configured'});
  await expect(row.getByRole('button',{name:'Activate',exact:true})).toHaveCount(0);
  await page.screenshot({path:operator?'test-results/reissue-mobile.png':'test-results/reissue-readonly.png',fullPage:true});
 });
}
