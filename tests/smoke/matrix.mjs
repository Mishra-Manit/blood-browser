// Run from a Playwright project with an existing Blood CDP endpoint.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { captureMatrix } from '../../tools/matrix.mjs';

const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
const browser = await chromium.connectOverCDP(process.argv[2]);
const original = browser.contexts().length;
const server = createServer((req, res) => {
  if (req.url.split('?')[0] === '/missing') return res.writeHead(404).end();
  res.setHeader('Content-Type', 'text/html');
  res.end('<title>Ready</title><button onclick="this.textContent=localStorage.name">Open</button>');
});
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const views = [390, 720, 960, 1440].map(width => ({
    url, viewport: { width, height: 480 },
    async ready(page) {
      assert.match(await page.evaluate(() => navigator.userAgent), /blood-browser\//);
      assert.equal(await page.evaluate(() => localStorage.getItem('name')), null);
      await page.evaluate(w => { localStorage.name = String(w); }, width);
      await page.locator('button').click();
      assert.equal(await page.locator('button').textContent(), String(width));
    }
  }));
  const shots = await captureMatrix(browser, views);
  assert.deepEqual(shots.map(s => s.png.readUInt32BE(16)), views.map(v => v.viewport.width));
  assert.equal(browser.contexts().length, original);
  await assert.rejects(captureMatrix(browser, [...views, views[0]]), /four views/);
  const [diagnostic] = await captureMatrix(browser, [{
    url, ready: page => page.evaluate(async () => { await fetch('/missing?detail=private'); })
  }]);
  assert.deepEqual(diagnostic.failedResponses, [{ status: 404, path: '/missing', initiator: 'fetch' }]);
  const [preload] = await captureMatrix(browser, [{
    url, ready: page => page.evaluate(() => new Promise(resolve => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'script';
      link.href = '/missing';
      link.onerror = () => resolve();
      document.head.appendChild(link);
    }))
  }]);
  assert.deepEqual(preload.failedResponses, [{ status: 404, path: '/missing', initiator: 'link' }]);
  await assert.rejects(captureMatrix(browser, [{ url, ready: () => false }]), /View 1: Readiness/);
  await assert.rejects(captureMatrix(browser, [{
    url, ready: page => page.evaluate(() => {
      const script = document.createElement('script');
      script.textContent = 'throw Error("broken page")';
      document.head.appendChild(script);
    })
  }]), /broken page/);
  await assert.rejects(captureMatrix(browser, [views[0], { ...views[1], url: url + 'missing' }]), /View 2: .*404/);
  await assert.rejects(captureMatrix(browser, [{ url, ready() { throw Error('wrong account'); } }]), /wrong account/);
  assert.equal(browser.contexts().length, original);
  await assert.rejects(captureMatrix(browser, [{
    url, timeout: 1000, ready: page => page.evaluate(() => new Promise(() => {}))
  }]), /Readiness timed out/);
  assert.equal(browser.contexts().length, original);
  assert.equal((await captureMatrix(browser, [views[0]])).length, 1);
  console.log('Four widths, isolated storage, click, output order and failure cleanup passed');
} finally {
  server.close();
  server.closeAllConnections();
  await browser.close();
}
