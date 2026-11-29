import { test, expect } from './fixtures';

for (const width of [390, 1440]) {
  test(`email-only invitations and password matching at ${width}px`, async ({ page, api }) => {
    expect(api.commands).toEqual([]);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/admin/users');
    await page.getByRole('button', { name: 'Invite administrator', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Invitation email')).toBeVisible();
    await expect(dialog.getByRole('textbox')).toHaveCount(1);
    await page.screenshot({ path: `test-results/email-only-invite-${width}.png`, fullPage: true });
    await page.goto('/admin/reset-password');
    const password = page.getByLabel('New password', { exact: true });
    const confirmation = page.getByLabel('Confirm password', { exact: true });
    await password.fill('FictionalOnly123!');
    await confirmation.fill('Different123!');
    await expect(page.getByText('Passwords don’t match.', { exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/password-mismatch-${width}.png`, fullPage: true });
    await confirmation.fill('FictionalOnly123!');
    await expect(page.getByText('Passwords match.', { exact: true })).toBeVisible();
    await password.fill('ChangedPassword123!');
    await expect(page.getByText('Passwords don’t match.', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
