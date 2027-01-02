// Run one trusted local browser test with a short-clip decoder. No decoder on ordinary sessions.
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installVideo } from './video.mjs';

const [origin, command, ...args] = process.argv.slice(2);
if (!command || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))
  throw Error('Usage: node tools/video/run.mjs http://127.0.0.1:PORT COMMAND [ARGS...]');

const limit = 8 * 1024 * 1024;
const fps = 6;
const path = '/' + randomUUID();
const formats = { mp4: 'mov', webm: 'matroska', ts: 'mpegts' };

// FFmpeg only receives bytes. It cannot resolve a URL, open another file, or follow a playlist.
async function decode(input, format, audio) {
  const output = audio ? [
    '-map','0:a:0','-vn','-sn','-dn','-ac','1','-ar','48000','-threads','1',
    '-t','10.01','-f','s16le','pipe:1'
  ] : [
    '-map','0:v:0','-an','-sn','-dn','-vf',
    'fps=' + fps + ",scale='min(iw,320)':'min(ih,180)':force_original_aspect_ratio=decrease",
    '-frames:v',String(fps * 10 + 1),'-threads','1','-c:v','mjpeg','-q:v','3','-f','image2pipe','pipe:1'
  ];
  const proc = spawn('ffmpeg', [
    '-v','info','-xerror','-nostdin','-protocol_whitelist','pipe','-threads','1',
    '-f',format,'-i','pipe:0',...output
  ], { timeout: 5000, killSignal: 'SIGKILL', env: { PATH: process.env.PATH } });
  const chunks = [];
  let log = '', size = 0;
  proc.stderr.on('data', b => { if (log.length < 8192) log += b });
  proc.stdout.on('data', b => {
    size += b.length;
    if (size > limit) proc.kill('SIGKILL');
    else chunks.push(b);
  });
  proc.stdin.on('error', () => {}); // An invalid header can close the pipe early.
  proc.stdin.end(input);
  const [code] = await once(proc,'close');
  if (audio) {
    if (code !== 0 || !size || size > 48000 * 2 * 10 || size % 2) throw Error('Invalid or overlong audio');
    // A non-seekable WAV muxer cannot backfill the two required chunk sizes.
    const header = Buffer.from('524946460000000057415645666d7420100000000100010080bb000000770100020010006461746100000000','hex');
    header.writeUInt32LE(size + 36, 4);
    header.writeUInt32LE(size, 40);
    return Buffer.concat([header,...chunks]);
  }
  const dims = log.match(/Video: [^\n]*?, (\d+)x(\d+)\b/);
  if (code !== 0 || !dims || !size) throw Error('Undecodable clip');
  const bytes = Buffer.concat(chunks);
  const frames = [];
  for (let start = 0; start < bytes.length;) {
    const end = bytes.indexOf(Buffer.from([255,217]),start);
    if (end < 0 || bytes.readUInt16BE(start) !== 0xffd8 || frames.length >= fps * 10)
      throw Error('Invalid or overlong clip');
    frames.push(bytes.toString('base64',start,end + 2));
    start = end + 2;
  }
  return { width: +dims[1], height: +dims[2], fps, frames };
}

// Two waveform reads may arrive alongside a video. Bound queued bodies
// and keep one FFmpeg process even when clients submit together.
let pending = 0;
let decoder = Promise.resolve();
const server = createServer(async (req, res) => {
  const suffix = req.url.slice(path.length + 1);
  const audio = suffix === 'audio-mp4' || suffix === 'audio-webm';
  const format = formats[audio ? suffix.slice(6) : suffix];
  if (req.method !== 'POST' || !req.url.startsWith(path + '/') || typeof format !== 'string' ||
      req.headers.origin !== origin) return res.writeHead(403).end();
  res.setHeader('Access-Control-Allow-Origin', origin);
  if (pending >= 3) return res.writeHead(429).end();
  pending++;
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) return res.writeHead(413).end();
      chunks.push(chunk);
    }
    const job = decoder.then(() => decode(Buffer.concat(chunks), format, audio));
    decoder = job.then(() => {}, () => {});
    const clip = await job;
    if (audio) return res.writeHead(200, {'Content-Type':'audio/wav'}).end(clip);
    res.writeHead(200, {'Content-Type':'application/json'}).end(JSON.stringify(clip));
  } catch (error) {
    console.error('Media decode failed:', error.message);
    res.writeHead(422).end();
  } finally {
    pending--;
  }
});
const dir = await mkdtemp(join(tmpdir(),'blood-video-'));
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const endpoint = 'http://127.0.0.1:' + server.address().port + path;
  const source = '(' + installVideo.toString() + ')(...'+JSON.stringify([origin,endpoint])+');';
  const file = join(dir,'video.js');
  await writeFile(file, source);
  const scripts = [process.env.AGENT_BROWSER_INIT_SCRIPTS, file].filter(Boolean).join(',');
  const test = spawn(command,args,{stdio:'inherit',env:{...process.env, AGENT_BROWSER_INIT_SCRIPTS:scripts, BLOOD_VIDEO_ORIGIN:new URL(endpoint).origin}});
  const [code] = await once(test,'exit');
  process.exitCode = code ?? 1;
} finally {
  server.close();
  server.closeAllConnections();
  await rm(dir,{recursive:true,force:true});
}
