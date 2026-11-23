import { writeFileSync } from 'node:fs';
import { test, expect } from './fixtures';
import { installAdminReadFixture } from './admin-read-fixture';
import type { Response } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`Spec 004 dashboard uses a compressed photograph without changing its layout at ${width}px`, async ({ page, api }) => {
    expect(api.commands).toEqual([]);
    await page.setViewportSize({ width, height: 1000 });
    await installAdminReadFixture(page);
    const requests: string[] = [], responses: Response[] = [];
    const photograph = (url: string) => /\/images\/church-hero[^/]*\.(png|webp)$/.test(new URL(url).pathname);
    page.on('request', request => { if (photograph(request.url())) requests.push(new URL(request.url()).pathname); });
    page.on('response', response => { if (photograph(response.url())) responses.push(response); });
    await page.goto('/admin');
    const welcome = page.getByRole('region', { name: 'Church welcome', exact: true });
    await expect(welcome.getByRole('heading', { name: 'Fictional Benchmark Church' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const layout = await welcome.evaluate(element => {
      const style = getComputedStyle(element), box = element.getBoundingClientRect();
      return { background: style.backgroundImage, position: style.backgroundPosition, size: style.backgroundSize,
        padding: style.padding, radius: style.borderRadius, color: style.color,
        x: box.x, y: box.y, width: box.width, height: box.height };
    });
    await expect.poll(() => responses.length).toBeGreaterThan(0);
    const response = responses[0], body = await response.body();
    writeFileSync(`test-results/dashboard-image-${width}.json`, JSON.stringify({ width, image: new URL(response.url()).pathname, bytes: body.length, layout }, null, 2));
    await welcome.screenshot({ path: `test-results/dashboard-image-${width}.png` });
    expect(layout.background).toContain('/images/church-hero-1448.webp');
    expect(response.ok()).toBe(true);
    expect(body.length).toBeLessThan(300000);
    expect(body.subarray(8, 12).toString()).toBe('WEBP');
    const dimensions = await page.evaluate(async data => {
      const image = new Image(); image.src = 'data:image/webp;base64,' + data; await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    }, body.toString('base64'));
    expect(dimensions).toEqual({ width: 1448, height: 1086 });
    expect(requests).not.toContain('/images/church-hero.png');
    await expect(welcome.getByRole('link', { name: 'Take Attendance', exact: true })).toHaveAttribute('href', '/admin/attendance');
    await welcome.getByRole('button', { name: 'Add Member', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Add member', exact: true })).toBeVisible();
  });

  test(`Spec 004 dashboard remains usable without its photograph at ${width}px`, async ({ page, api }) => {
    expect(api.commands).toEqual([]);
    await page.setViewportSize({ width, height: 1000 });
    await installAdminReadFixture(page);
    await page.route('**/images/church-hero*', route => route.abort());
    await page.goto('/admin');
    const welcome = page.getByRole('region', { name: 'Church welcome', exact: true });
    await expect(welcome.getByRole('heading', { name: 'Fictional Benchmark Church' })).toBeVisible();
    expect(await welcome.evaluate(element => getComputedStyle(element).backgroundImage)).toContain('linear-gradient');
    await expect(welcome.getByRole('link', { name: 'Take Attendance', exact: true })).toBeVisible();
    await welcome.getByRole('button', { name: 'Add Member', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Add member', exact: true })).toBeVisible();
  });
}
