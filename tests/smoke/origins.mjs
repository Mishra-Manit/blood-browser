// Run from a Playwright project: node tests/smoke/origins.mjs /path/to/blood-browser
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
const dir = await mkdtemp(join(tmpdir(), 'blood-origins-'));
const requests = [];
const denied = createServer((req, res) => {
  requests.push(req.url);
  res.end('unexpected');
});
let attachmentRequests = 0;
const app = createServer((req, res) => {
  if (req.url === '/redirect') return res.writeHead(302, { Location: other }).end();
  if (req.url === '/save') {
    attachmentRequests++;
    return res.writeHead(200, { 'Content-Disposition': 'attachment; filename=fixture.txt' }).end('fixture');
  }
  if (req.url === '/upload' && req.method === 'PUT') return req.pipe(res);
  res.setHeader('Content-Type', 'text/html');
  res.end('<title>Ready</title><input type=file><a download href="/save">Save</a>');
});
async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}
const other = await listen(denied);
const origin = await listen(app);
const child = spawn(process.argv[2], ['serve','--cdp','--port','0','--allow-origin',origin]);
let browser;
try {
  const endpoint = await new Promise((ok, fail) => {
    const started = chunk => {
      const match = String(chunk).match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) ok(match[1]);
    };
    child.stderr.on('data', started);
    child.stdout.on('data', started);
    child.on('exit', code => fail(Error('Browser exited with ' + code)));
    child.on('error', fail);
  });
  browser = await chromium.connectOverCDP(endpoint);
  const page = await browser.contexts()[0].newPage();
  page.setDefaultTimeout(5000);
  const client = await page.context().newCDPSession(page);
  await client.send('Browser.setDownloadBehavior', { behavior:'allow', downloadPath:dir });
  await page.goto(origin);
  assert.equal(await page.title(), 'Ready');
  const file = join(dir, 'input.html');
  await writeFile(file, '<title>Local fixture</title>');
  await page.setInputFiles('input', file);
  assert.equal(await page.evaluate(async () => {
    const file = document.querySelector('input').files[0];
    return (await fetch('/upload', { method:'PUT', body:file })).text();
  }), '<title>Local fixture</title>');
  await page.evaluate(other => {
    for (const tag of ['img','script','iframe']) {
      const el = document.createElement(tag);
      el.src = other + '/' + tag;
      document.body.append(el);
    }
    document.querySelector('a').click();
  }, other);
  assert.equal(await page.evaluate(url => fetch(url).then(() => false, () => true), other), true);
  assert.equal(attachmentRequests, 0);
  for (const url of [origin + '/redirect', other, pathToFileURL(file).href, origin + '/save']) {
    await assert.rejects(page.goto(url), error => !/Timeout/.test(error.message));
    await page.goto(origin);
  }
  await page.close();
  assert.equal(attachmentRequests, 1);
  assert.deepEqual(requests, []);
  assert.deepEqual(await readdir(dir), ['input.html']);
  console.log('Allowed page + upload, denied navigation, redirect, subresources, file page and downloads passed');
} finally {
  await browser?.close();
  child.kill();
  app.close();
  denied.close();
  await rm(dir, {recursive:true, force:true});
}
