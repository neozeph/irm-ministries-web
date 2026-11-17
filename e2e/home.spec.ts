import { test, expect } from './fixtures';

for (const width of [320, 390, 1440]) test(`homepage welcome and responsive navigation at ${width}px`, async ({ page, api }) => {
  expect(api.commands).toEqual([]);
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  const welcome = page.getByRole('heading', { name: 'Welcome to IRM Cupang!', exact: true });
  const subtext = page.getByText('To God be the Glory', { exact: true });
  await expect(welcome).toBeVisible();
  await expect(subtext).toBeVisible();
  expect((await subtext.boundingBox())!.y).toBeGreaterThanOrEqual((await welcome.boundingBox())!.y + (await welcome.boundingBox())!.height);
  await expect(page.getByRole('heading', { name: 'Welcome to IRM Cupang!', exact: true })).toBeVisible();
  await expect(page.getByText('To God be the Glory', { exact: true })).toBeVisible();
  if (width < 1024) {
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await expect(menu).toHaveText('');
    expect(await menu.evaluate(el => getComputedStyle(el).borderWidth)).toBe('0px');
    expect((await menu.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: `test-results/home-hero-${width}.png` });
    await menu.click();
    const close = page.getByRole('button', { name: 'Close', exact: true });
    await expect(close).toHaveText('');
    expect(await close.evaluate(el => getComputedStyle(el).borderWidth)).toBe('0px');
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await close.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
  } else {
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeHidden();
  }
  const values = page.locator('#foundation ul');
  await values.scrollIntoViewIfNeeded();
  const boxes = await values.locator('li').evaluateAll(items => items.map(item => ({ x: item.getBoundingClientRect().x, y: item.getBoundingClientRect().y })));
  expect(new Set(boxes.map(box => box.x)).size).toBe(width < 1024 ? 2 : 4);
  expect(boxes[0].y).toBe(boxes[1].y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#foundation').screenshot({ path: `test-results/home-values-${width}.png` });
});
