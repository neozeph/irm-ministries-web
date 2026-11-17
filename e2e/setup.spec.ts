import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';
async function setupProvider(page: Page, errorCode?: string) {
 const calls={passwordUpdates:0,acceptances:0};
 const user={id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'fixture@example.test',created_at:'2026-11-16T00:00:00Z',email_confirmed_at:'2026-11-16T00:00:00Z',app_metadata:{},user_metadata:{}};
 await page.route('http://127.0.0.1:54329/auth/v1/user',async route=>{
  const update=route.request().method()==='PUT';if(update)calls.passwordUpdates++;
  await route.fulfill({status:update&&errorCode?422:200,contentType:'application/json',headers:{'x-supabase-api-version':'2024-01-01','access-control-expose-headers':'X-Supabase-Api-Version'},body:JSON.stringify(update&&errorCode?{code:errorCode,msg:'Private provider detail'}:user)});
 });
 await page.route('http://127.0.0.1:54329/rest/v1/rpc/confirm_admin_invitation',async route=>{calls.acceptances++;await route.fulfill({contentType:'application/json',body:'true'});});
 return calls;
}
for(const width of [1440,390,320])test(`setup stays simple, shows passwords and aligns the top header at ${width}px`,async({page,api})=>{
 await setupProvider(page);await page.setViewportSize({width,height:960});await page.goto('/admin/setup');
 await expect(page.getByLabel('New password',{exact:true})).toBeVisible();await expect(page.getByText('Use at least 12 characters.')).toBeVisible();await expect(page.getByText(/Authenticator setup/)).toHaveCount(0);
 const header=await page.getByRole('banner').boundingBox();expect(header?.y).toBe(0);expect(header?.x).toBe(0);expect(header?.width).toBe(width);
 const brand=await page.getByRole('link',{name:'IRM Ministries Cupang home'}).boundingBox();const publicLink=await page.getByRole('link',{name:'Public website'}).boundingBox();
 expect(brand?.x).toBe(width>480?32:16);expect(Math.round(publicLink!.x+publicLink!.width)).toBe(width-(width>480?32:16));
 await page.getByLabel('New password',{exact:true}).fill('Fictional Setup Phrase 123!');await page.getByRole('button',{name:'Show new password',exact:true}).click();await expect(page.getByLabel('New password',{exact:true})).toHaveAttribute('type','text');
 await expect(page.getByLabel('Confirm password',{exact:true})).toHaveAttribute('type','password');await page.getByRole('button',{name:'Hide new password',exact:true}).click();
 await page.getByLabel('Confirm password',{exact:true}).fill('Fictional Setup Phrase 123!');await expect(page.getByRole('status')).toHaveText('Passwords match.');
 const matched=await page.getByLabel('Confirm password',{exact:true}).evaluate(el=>({shadow:getComputedStyle(el).boxShadow,border:getComputedStyle(el).borderColor}));expect(matched.shadow).not.toBe('none');expect(matched.border).toBe('rgb(40, 86, 58)');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(api.commands).toEqual([]);
 await page.screenshot({path:`test-results/setup-${width}.png`,fullPage:true});
 await page.getByLabel('Confirm password',{exact:true}).fill('Different Fictional Phrase 123!');await expect(page.getByText('Passwords match.')).toHaveCount(0);
 expect(await page.getByLabel('Confirm password',{exact:true}).evaluate(el=>getComputedStyle(el).boxShadow)).toBe('none');
});
test('setup explains a reused password and does not accept the invitation on failure',async({page,api})=>{
 const calls=await setupProvider(page,'same_password');await page.goto('/admin/setup');await page.getByLabel('New password',{exact:true}).fill('Fictional Setup Phrase 123!');await page.getByLabel('Confirm password',{exact:true}).fill('Fictional Setup Phrase 123!');await page.getByRole('button',{name:'Set password',exact:true}).click();
 await expect(page.getByText('Choose a password different from your current password.')).toBeVisible();await expect(page.getByText('Private provider detail')).toHaveCount(0);expect(calls).toEqual({passwordUpdates:1,acceptances:0});expect(api.commands).toEqual([]);
});
for(const width of [1440,390,320]) test(`setup completion flows vertically without granting activation at ${width}px`,async({page,api})=>{
 await page.setViewportSize({width,height:900});const calls=await setupProvider(page);await page.goto('/admin/setup');await page.getByLabel('New password',{exact:true}).fill('Fictional Setup Phrase 123!');await page.getByLabel('Confirm password',{exact:true}).fill('Fictional Setup Phrase 123!');await page.getByRole('button',{name:'Set password',exact:true}).click();
 await expect(page.getByText(/Active administrator approval is still required/)).toBeVisible();expect(calls).toEqual({passwordUpdates:1,acceptances:1});expect(api.commands).toEqual([]);await expect(page.getByLabel('New password',{exact:true})).toHaveCount(0);
 const message=page.getByText('Password set.',{exact:true}), approval=page.getByText('Active administrator approval is still required.',{exact:true}), link=page.getByRole('link',{name:'Continue to sign in',exact:true});
 await expect(message).toBeVisible();const first=await message.boundingBox(), body=await approval.boundingBox(), action=await link.boundingBox();
 expect(first!.height).toBeLessThan(32);expect(body!.y).toBeGreaterThanOrEqual(first!.y+first!.height);expect(action!.y).toBeGreaterThanOrEqual(body!.y+body!.height);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`test-results/setup-complete-${width}.png`,fullPage:true});
});

test('failed invitation callback never falls back to the retained authenticated account',async({page,api})=>{
 await setupProvider(page);let authReads=0;page.on('request',request=>{if(request.url()==='http://127.0.0.1:54329/auth/v1/user')authReads++;});
 await page.goto('/admin/setup#error=access_denied&error_code=otp_expired');
 await expect(page.getByText('This invitation link has expired or could not be verified. Ask the System Operator for help.')).toBeVisible();await expect(page.getByLabel('New password',{exact:true})).toHaveCount(0);expect(authReads).toBe(0);expect(api.commands).toEqual([]);
});
