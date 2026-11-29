import { test, expect } from './fixtures';

for (const width of [320, 390, 1440]) test(`Google Sans uses real medium-to-black weights at ${width}px`, async ({ page, api }) => {
  expect(api.commands).toEqual([]);
  await page.setViewportSize({ width, height: 1000 });
  const fonts: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'font') fonts.push(request.url()); });
  for (const route of ['/', '/admin/login', '/admin/users']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const type = await page.getByRole('heading', { level: 1 }).evaluate(el => {
      const style = getComputedStyle(el); return { family: style.fontFamily, weight: style.fontWeight };
    });
    expect(type.family).toContain('Google Sans Flex'); expect(type.weight).toBe('900');
    if (route === '/admin/login') expect(await page.locator('.login-nav .brand span').evaluate(el => getComputedStyle(el).fontFamily)).toContain('Google Sans Flex');
    expect(await page.evaluate(() => {
      let loaded = false;
      document.fonts.forEach(font => { if (font.family.includes('Google Sans Flex') && font.status === 'loaded') loaded = true; });
      return loaded;
    })).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.body).fontWeight)).toBe('500');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/google-sans-${route === '/' ? 'home' : route.split('/').pop()}-${width}.png`, fullPage: true });
  }
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.every(url => url.includes('/fonts/google-sans-flex-'))).toBe(true);
});
