// Re-encode the supplied photograph without changing its content. Originals are retained.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const source = readFileSync('public/images/church-hero.png');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const results = await page.evaluate(async data => {
    const image = new Image(); image.src = data; await image.decode();
    return [640, 960, 1448].map(width => {
      const canvas = document.createElement('canvas'); canvas.width = width;
      canvas.height = Math.round(width * image.naturalHeight / image.naturalWidth);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return { width, height: canvas.height, data: canvas.toDataURL('image/webp', 0.84).split(',')[1] };
    });
  }, `data:image/png;base64,${source.toString('base64')}`);
  for (const result of results) {
    const bytes = Buffer.from(result.data, 'base64');
    if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw new Error('WebP encoder unavailable');
    const path = `public/images/church-hero-${result.width}.webp`;
    writeFileSync(path, bytes); console.log(JSON.stringify({ path, width: result.width, height: result.height, bytes: bytes.length }));
  }
} finally { await browser.close(); }
