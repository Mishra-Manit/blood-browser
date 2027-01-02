// node tests/smoke/uploads.mjs /path/to/blood-browser (or chromium), optionally followed by 32 for a large file
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';

const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
const dir = await mkdtemp(join(tmpdir(), 'blood-upload-'));
const path = join(dir, 'payload.bin');
const size = Number(process.argv[3] ?? 8);
assert.ok(size === 8 || size === 32);
const bytes = randomBytes(size * 1024 * 1024);
// Use the same monotonic clock on both sides of the loopback connection.
let started;
const phases = [];
const server = createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'text/html');
    return res.end('<input type=file><output></output>');
  }
  try {
    const headers = performance.now();
    // Delay draining past the first socket write. The complete snapshot
    // must survive a short write and a subsequent redirect.
    if (req.url === '/redirect') await new Promise(resolve => setTimeout(resolve, 100));
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const received = performance.now();
    const body = Buffer.concat(chunks);
    if (req.url === '/memory') {
      assert.equal(body.toString(), 'visible');
    } else if (req.url === '/form') {
      const data = await new Response(body, { headers: req.headers }).formData();
      assert.equal(data.get('title'), 'upload');
      const files = data.getAll('media');
      assert.equal(files.length, 2);
      for (const file of files) {
        assert.equal(file.name, 'payload.bin');
        assert.ok(bytes.equals(Buffer.from(await file.arrayBuffer())));
      }
    } else {
      assert.ok(bytes.equals(body));
      if (req.url === '/redirect') res.writeHead(307, { Location: '/replay' });
    }
    if (req.url === '/raw' || req.url === '/form') {
      phases.push([headers - started, received - headers, performance.now() - received, received - started]);
    }
    res.end(req.url);
  } catch (error) {
    res.writeHead(400);
    res.end(String(error));
  }
});
let child, browser;
try {
  await writeFile(path, bytes);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const bin = process.argv[2];
  const start = performance.now();
  if (bin === 'chromium') browser = await chromium.launch();
  else {
    child = spawn(bin, ['serve', '--cdp', '--port', '0', '--page-memory-mb=1024', '--allow-origin=' + origin]);
    const url = await new Promise((ok, fail) => {
      for (const stream of [child.stdout, child.stderr]) stream.on('data', b => {
        const m = String(b).match(/ws:\/\/\S+/);
        if (m) ok(m[0]);
      });
      child.on('exit', code => fail(Error('Browser exited ' + code)));
      child.on('error', fail);
    });
    browser = await chromium.connectOverCDP(url);
  }
  const page = await browser.newPage();
  console.log('startup', Math.round(performance.now() - start));
  const cdp = await page.context().newCDPSession(page);
  async function measure(name, run) {
    const samples = [];
    for (let i = 0; i < 8; i++) {
      const t = performance.now();
      await run(i);
      if (i) samples.push(+(performance.now() - t).toFixed(2));
    }
    console.log(name, samples.sort((a,b) => a-b)[3], JSON.stringify(samples));
  }
  await measure('navigate', () => page.goto(origin, {waitUntil:'domcontentloaded'}));
  await measure('evaluate', i => page.evaluate(n => document.querySelector('output').textContent = String(n), i));
  const {root} = await cdp.send('DOM.getDocument');
  const {nodeId} = await cdp.send('DOM.querySelector', {nodeId:root.nodeId, selector:'input'});
  await measure('select', () => cdp.send('DOM.setFileInputFiles', {nodeId, files:[path]}));
  const upload = mode => page.evaluate(async mode => {
    const file = document.querySelector('input').files[0];
    const form = new FormData();
    if (mode === 'form') {
      form.append('title', 'upload');
      form.append('media', file);
      form.append('media', file);
    }
    return (await fetch('/' + mode, {method:'POST', body:mode === 'form' ? form : file})).text();
  }, mode);
  for (const mode of ['raw', 'form']) {
    const offset = phases.length;
    await measure(mode, async () => {
      started = performance.now();
      assert.equal(await upload(mode), '/' + mode);
    });
    const samples = phases.slice(offset + 1);
    assert.equal(samples.length, 7);
    const medians = ['headers', 'receive', 'validate', 'delivered'].map((key, index) => {
      const times = samples.map(row => row[index]).sort((a, b) => a - b);
      return key + '=' + times[3].toFixed(2);
    });
    console.log(mode + '-phases', medians.join(' '));
  }
  // Time the whole operation separately. Some browsers defer disk reads
  // until upload, others take the snapshot during file selection.
  for (let i = 0; i < 8; i++) {
    await cdp.send('DOM.setFileInputFiles', {nodeId, files:[]});
    const before = performance.now();
    await cdp.send('DOM.setFileInputFiles', {nodeId, files:[path]});
    started = performance.now();
    assert.equal(await upload('raw'), '/raw');
    const done = performance.now();
    if (i) console.log('endToEnd', (started - before).toFixed(2), (done - started).toFixed(2), (done - before).toFixed(2));
  }
  assert.equal(await upload('redirect'), '/replay');
  assert.equal(await upload('raw'), '/raw');
  console.log('delayed receiver, redirect and next request passed');
  await cdp.send('Network.enable');
  const posts = [];
  cdp.on('Network.requestWillBeSent', event => {
    if (event.request.method === 'POST') posts.push(event);
  });
  async function checkDiskPost() {
    const {requestId, request} = posts.at(-1);
    assert.equal(request.hasPostData, true);
    assert.ok(!request.postData && !request.postDataEntries?.length);
    await assert.rejects(cdp.send('Network.getRequestPostData', {requestId}), /No post data/);
  }
  assert.equal(await upload('raw'), '/raw');
  await checkDiskPost();
  assert.equal(await page.evaluate(() => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/raw');
    xhr.onload = () => resolve(xhr.responseText);
    xhr.onerror = reject;
    xhr.send(document.querySelector('input').files[0]);
  })), '/raw');
  await checkDiskPost();
  assert.equal(await upload('form'), '/form');
  const envelope = await cdp.send('Network.getRequestPostData', {requestId: posts.at(-1).requestId});
  assert.ok(envelope.postData.length < 2048 && envelope.postData.includes('payload.bin'));
  assert.equal(await page.evaluate(async () => {
    const file = document.querySelector('input').files[0];
    const original = new Request('/memory', {method: 'POST', body: file});
    return (await fetch(original, {body: 'visible'})).text();
  }), '/memory');
  const checkVisible = async () => {
    const {postData} = await cdp.send('Network.getRequestPostData', {requestId: posts.at(-1).requestId});
    assert.equal(postData, 'visible');
  };
  await checkVisible();
  assert.equal(await page.evaluate(async () =>
    (await fetch('/memory', {method:'POST', body:new File(['visible'], 'memory.txt')})).text()
  ), '/memory');
  await checkVisible();
  await page.route('**/raw', route => route.continue());
  assert.equal(await upload('raw'), '/raw');
  await checkDiskPost();
  await page.unroute('**/raw');
  console.log('CDP disk file privacy and replacement body passed');
  const checks = await page.evaluate(async () => {
    const file = document.querySelector('input').files[0];
    const request = new Request('/raw', { method: 'POST', body: file });
    const copy = request.clone();
    const result = await (await fetch(request)).text();
    const aborted = new AbortController();
    aborted.abort();
    async function rejection(options) {
      try {
        await fetch('/raw', { method: 'POST', body: file, ...options });
        return 'unexpected success';
      } catch (error) {
        return error.name;
      }
    }
    return [result, request.bodyUsed, (await copy.arrayBuffer()).byteLength,
      await rejection({signal: aborted.signal}), await rejection({keepalive:true})];
  });
  assert.deepEqual(checks, ['/raw', true, bytes.length, 'AbortError', 'TypeError']);
  console.log('clone, abort and keepalive passed');
} finally {
  await browser?.close();
  child?.kill();
  server.close();
  server.closeAllConnections();
  await rm(dir, {recursive:true, force:true});
}
