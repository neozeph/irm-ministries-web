// Production-build lab sample. No real Auth, external requests or hosted environments.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { writeFileSync } from 'node:fs';
const output = process.argv[2];
if (!/^\.staging\/[\w.-]+\.json$/.test(output ?? '')) throw new Error('Use an ignored .staging/ JSON filename');
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4180, strictPort: true } });
let browser;
try {
  browser = await chromium.launch();
  const samples = [];
  for (let run = 0; run < 3; run++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const external = [];
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === 'http://127.0.0.1:4180') return route.continue();
      external.push(new URL(route.request().url()).origin); return route.abort();
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__homeMetrics = { lcp: 0, cls: 0 };
      new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__homeMetrics.lcp = entry.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__homeMetrics.cls += entry.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 200000, uploadThroughput: 100000 });
    await page.goto('http://127.0.0.1:4180', { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(async () => { await document.fonts.ready; const hero = document.querySelector('#home img'); if (hero) await hero.decode(); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    samples.push(await page.evaluate(() => ({ ...window.__homeMetrics, loadMs: performance.getEntriesByType('navigation')[0].loadEventEnd, resources: performance.getEntriesByType('resource').map(r => ({ path: new URL(r.name).pathname, bytes: r.encodedBodySize, responseEnd: r.responseEnd })), hero: document.querySelector('#home img')?.currentSrc })));
    samples.at(-1).externalRequests = external;
    await context.close();
  }
  writeFileSync(output, JSON.stringify({ environment: 'Chromium local production build; 390x844 DPR2; cold cache; 200000 bytes/s; 100ms latency; external HTTP blocked', samples }, null, 2));
  console.log(JSON.stringify({ samples: samples.length, loadMs: samples.map(s => Math.round(s.loadMs)), lcp: samples.map(s => Math.round(s.lcp)), bytes: samples.map(s => s.resources.reduce((n, r) => n + r.bytes, 0)), externalRequests: samples.map(s => s.externalRequests.length) }));
} finally { await browser?.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
