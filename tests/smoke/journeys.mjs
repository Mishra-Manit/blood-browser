// node tests/smoke/journeys.mjs /path/to/blood-browser
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
let revision = 0;
const server = createServer((req, res) => {
  if (req.url === '/pending') return;
  if (req.url === '/stream') {
    const current = ++revision;
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'no-store');
    res.write('<title>First chunk ' + current + '</title><script>addEventListener("pagehide", () => { void document.cookie })</script>' +
      '<p id="first">first ' + current + '</p>' + ' '.repeat(18000));
    setTimeout(() => res.end('<p id="last">last ' + current + '</p>'), 50);
    return;
  }
  if (req.url === '/cold') {
    setTimeout(() => res.end('<title>Compiled</title>'), 32000);
    return;
  }
  res.setHeader('Content-Type', 'text/html');
  res.end(`<input type=date><button onclick="this.outerHTML='<button>Done</button>'">Change</button>
    <a href="/project" target="_blank">Open</a>
    <script>setTimeout(()=>document.title='Ready',50)</script>`);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const child = spawn(process.argv[2], ['serve','--cdp','--port','0','--allow-origin',origin]);
const watchdog = setTimeout(() => child.kill('SIGKILL'), 60000);

async function session(endpoint, id) {
  const browser = await chromium.connectOverCDP(endpoint, { timeout: 5000 });
  try {
    const context = browser.contexts()[0];
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.title === 'Ready');
    assert.equal(await page.evaluate(() => localStorage.id), undefined);
    await page.evaluate(value => { localStorage.id = value; }, String(id));
    await page.fill('input', '2027-01-02');
    assert.equal(await page.inputValue('input'), '2027-01-02');
    const button = page.locator('button');
    assert.deepEqual(await button.evaluate(element => {
      let events = 0;
      element.addEventListener('focus', () => events++);
      element.focus();
      element.dataset.selected = 'yes';
      element.focus();
      return [events, document.activeElement === element];
    }), [1, true]);
    await button.click();
    assert.equal(await button.innerText(), 'Done');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.evaluate(() => localStorage.id), String(id));
    await page.screenshot();
    if (id !== 0) return;
    const [popup] = await Promise.all([context.waitForEvent('page'), page.click('a')]);
    await popup.waitForURL(origin + '/project');
    assert.equal(await popup.evaluate(() => opener === null), true);
    await popup.close();
    await assert.rejects(page.goto(origin + '/pending', { timeout: 250 }), /Timeout/);
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await assert.rejects(page.evaluate(() => navigator.clipboard.readText()), /NotAllowedError/);
    await context.grantPermissions(['clipboard-read','clipboard-write'], { origin });
    assert.equal(await page.evaluate(async () => {
      await navigator.clipboard.writeText('local');
      return navigator.clipboard.readText();
    }), 'local');
    assert.deepEqual(await page.evaluate(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['sample'], 'note.txt'));
      transfer.items.add('text', 'text/plain');
      return [...transfer.items].filter(item => item.kind === 'file' &&
        item.webkitGetAsEntry()?.isDirectory !== true).map(item => item.getAsFile().name);
    }), ['note.txt']);
    assert.equal(await page.evaluate(async () => {
      const image = new Image();
      image.src = document.createElement('canvas').toDataURL();
      await image.decode();
      return image.naturalWidth;
    }), 300);
    await checkAudio(page);
    await checkTail(page, context);
    // Reading a cookie on the departing page can queue the incoming
    // response body while the document loader is being replaced.
    await page.goto(origin + '/stream');
    assert.equal(await page.title(), 'First chunk 1');
    await page.reload();
    assert.equal(await page.title(), 'First chunk 2');
    assert.deepEqual(await page.locator('p').allTextContents(), ['first 2', 'last 2']);
    await page.goto(origin);
    if (process.argv.includes('--cold')) {
      await page.evaluate(() => document.querySelector('a').href = '/cold');
      const [cold] = await Promise.all([context.waitForEvent('page', { timeout: 45000 }), page.click('a')]);
      await cold.waitForURL(origin + '/cold', { timeout: 45000 });
      assert.equal(await cold.title(), 'Compiled');
    }
  } finally {
    await browser.close();
  }
}

async function checkAudio(page) {
  const result = await page.evaluate(async () => {
    const ctx = new AudioContext({ sampleRate: 8000 });
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    const level = new GainNode(ctx, { gain: 0.5 });
    const element = new Audio();
    const source = ctx.createMediaElementSource(element);
    if (source.mediaElement !== element || source.connect(level) !== level ||
        level.connect(gain) !== gain || level.gain.value !== 0.5) throw Error('Media graph');
    const other = new AudioContext();
    try { level.connect(other.destination); throw Error('Cross-context connection'); }
    catch (e) { if (e.name !== 'InvalidAccessError') throw e; }
    await other.close();
    source.disconnect();
    level.disconnect();
    let changes = 0;
    const changed = () => { changes++; };
    ctx.addEventListener('statechange', changed);
    await ctx.suspend();
    const before = ctx.currentTime;
    gain.gain.setValueAtTime(0, before).linearRampToValueAtTime(1, before + 1);
    const muted = gain.gain.value === 0 && ctx.state === 'suspended';
    await ctx.resume();
    await new Promise(resolve => setTimeout(resolve, 20));
    ctx.removeEventListener('statechange', changed);
    if (changes !== 2 || !(ctx.getOutputTimestamp().contextTime > before)) throw Error('Audio clock');
    const pcm = new Uint8Array([82,73,70,70,40,0,0,0,87,65,86,69,102,109,116,32,
      16,0,0,0,1,0,1,0,64,31,0,0,128,62,0,0,2,0,16,0,100,97,116,97,4,0,0,0,0,128,0,64]);
    const offline = new OfflineAudioContext(1, 1, 16000);
    const copy = pcm.buffer.slice(0);
    const decoded = await ctx.decodeAudioData(pcm.buffer);
    const resampled = await offline.decodeAudioData(copy);
    const invalid = await ctx.decodeAudioData(new ArrayBuffer(5)).catch(e => e.name);
    await ctx.close();
    const closed = await ctx.resume().catch(e => e.name);
    return [muted, pcm.byteLength, [...decoded.getChannelData(0)], resampled.length, invalid, closed];
  });
  assert.deepEqual(result, [true, 0, [-1, 0.5], 4, 'EncodingError', 'InvalidStateError']);
}

async function checkTail(page, context) {
  const cdp = await context.newCDPSession(page);
  let tail, ack;
  cdp.on('Page.screencastFrame', frame => {
    tail = Buffer.from(frame.data, 'base64');
    ack = cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId });
  });
  const first = once(cdp, 'Page.screencastFrame', { signal: AbortSignal.timeout(8000) });
  await Promise.all([first, cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 10 })]);
  await ack;
  // A paint that exceeds the cast interval must not starve the page's
  // animation frames. The reschedule dialog depends on this at full size.
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.evaluate(() => {
    document.body.style.background = 'linear-gradient(45deg, navy, orange)';
    document.body.animate([{opacity:0},{opacity:1}], {duration:150});
    requestAnimationFrame(() => requestAnimationFrame(() => window.painted = true));
  });
  await page.waitForFunction(() => window.painted === true &&
    !document.getAnimations().some(a => a.playState === 'running'), null, {timeout: 5000});
  await page.evaluate(() => { document.body.style.background = 'green'; });
  await cdp.send('Page.stopScreencast');
  await ack;
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  // The capture and cast paths use different PNG compression settings.
  const pixels = input => execFileSync('ffmpeg', ['-v','error','-nostdin','-protocol_whitelist','pipe',
    '-f','image2pipe','-c:v','png','-i','pipe:0','-pix_fmt','rgb24','-f','hash','pipe:1'],
    { input, encoding: 'utf8', timeout: 5000 });
  assert.equal(pixels(tail), pixels(Buffer.from(shot.data, 'base64')), 'last frame differs from final view');
}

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
  const start = performance.now();
  const results = await Promise.allSettled(Array.from({ length: 8 }, (_, id) => session(endpoint, id)));
  console.log('Eight clients in', Math.round(performance.now() - start), 'ms');
  for (const result of results) if (result.status === 'rejected') throw result.reason;
} finally {
  clearTimeout(watchdog);
  child.kill();
  server.closeAllConnections();
  server.close();
}
