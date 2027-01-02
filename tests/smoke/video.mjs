// node tests/smoke/video.mjs /path/to/blood-browser
// Uses agent-browser, ffmpeg and Node 22+. Only synthetic, silent local media.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

async function check() {
  const v = document.querySelector('video');
  const c = document.createElement('canvas').getContext('2d');
  const pixel = () => {
    c.drawImage(v,0,0,1,1);
    return [...c.getImageData(0,0,1,1).data].slice(0,3).map(n => Number(n > 160)).join('');
  };
  const frame = () => new Promise(resolve => v.requestVideoFrameCallback(() => resolve(pixel())));
  const result = [];
  for (const src of ['clip.mp4','clip.webm','clip.m3u8']) {
    v.src = src;
    await v.play();
    const red = await frame();
    v.pause();
    const before = v.currentTime;
    await new Promise(resolve => setTimeout(resolve,220));
    const still = v.currentTime === before && v.paused;
    const seek = new Promise(resolve => v.addEventListener('seeked',resolve,{once:true}));
    v.currentTime = 1.2;
    await seek;
    const blue = pixel();
    const ended = new Promise(resolve => v.addEventListener('ended',resolve,{once:true}));
    await v.play();
    await ended;
    result.push([src,v.videoWidth,v.videoHeight,v.duration,red,still,blue,v.ended && v.paused]);
  }
  for (const src of ['broken.mp4','missing.m3u8']) {
    v.src = src;
    try { await v.play(); result.push('unexpected success') }
    catch { result.push(v.error?.code) }
  }
  const ctx = new AudioContext();
  result.push(...await Promise.all(['webm','mp4'].map(async ext => {
    const input = await (await fetch('/voice.' + ext)).arrayBuffer();
    const audio = await ctx.decodeAudioData(input);
    return [input.byteLength,audio.numberOfChannels,Math.abs(audio.duration - 0.25) < 0.05,
      audio.getChannelData(0).some(sample => Math.abs(sample) > 0.05)];
  })));
  await ctx.close();
  return result;
}

if (process.argv[2] === '--probe') {
  const ab = (...args) => execFileSync('agent-browser',args,{encoding:'utf8',timeout:20000}).trim();
  try {
    ab('open',process.argv[3]);
    assert.match(ab('eval','navigator.userAgent'),/blood-browser\//);
    ab('eval','void (' + check + ')().then(x=>document.title=JSON.stringify(x),e=>document.title=String(e))');
    ab('wait','--fn','document.title !== "running"');
    const result = JSON.parse(ab('get','title'));
    for (const [i,ext] of ['mp4','webm','m3u8'].entries()) {
      assert.deepEqual(result[i],['clip.'+ext,160,90,2,'100',true,'001',true]);
    }
    assert.deepEqual(result.slice(3),[4,4,[0,1,true,true],[0,1,true,true]]);
    console.log('MP4, WebM, parallel voice decodes, TS VOD, corrupt file and missing segment passed');
  } finally { ab('close') }
} else {
  const dir = mkdtempSync(join(tmpdir(),'blood-clips-'));
  const server = createServer((req,res)=>{
    if (req.url === '/') return res.end('<title>running</title><video muted></video>');
    if (req.url === '/voice.webm' || req.url === '/voice.mp4') return res.end(readFileSync(join(dir,req.url)));
    if (req.url === '/broken.mp4') return res.end('invalid');
    if (req.url === '/missing.m3u8') return res.end('#EXTM3U\n#EXTINF:1,\nmissing.ts\n#EXT-X-ENDLIST');
    if (!/^\/clip(?:\.mp4|\.webm|\.m3u8|[01]\.ts)$/.test(req.url)) return res.writeHead(404).end();
    res.end(readFileSync(join(dir,req.url)));
  });
  let browser;
  try {
    for (const ext of ['mp4','webm']) {
      execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=500:duration=0.25',
        '-c:a',ext==='webm'?'libopus':'aac','-threads','1',join(dir,'voice.'+ext)]);
    }
    for (const ext of ['mp4','webm','m3u8']) {
      execFileSync('ffmpeg',['-v','error',...['red','blue'].flatMap(c=>['-f','lavfi','-i','color=c='+c+':s=160x90:r=12:d=1']),
        '-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0','-an','-threads','1','-g','12','-c:v',ext==='webm'?'libvpx':'libx264',
        ...(ext==='m3u8'?['-hls_time','1','-hls_playlist_type','vod']:ext==='mp4'?['-movflags','+faststart']:[]),
        join(dir,'clip.'+ext)]);
    }
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = spawn(process.argv[2] || 'out/blood-browser',['serve','--cdp','--port','0']);
    const port = await new Promise((resolve,reject)=>{
      let text = '';
      browser.stderr.on('data',b=>{
        text += b;
        const match = text.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//);
        if (match) resolve(match[1]);
      });
      browser.on('error',reject);
      browser.on('exit',()=>reject(Error(text)));
    });
    const runner = fileURLToPath(new URL('../../tools/video/run.mjs',import.meta.url));
    const test = spawn(process.execPath,[runner,origin,process.execPath,fileURLToPath(import.meta.url),'--probe',origin],{
      stdio:'inherit',env:{...process.env,AGENT_BROWSER_NAMESPACE:'video-'+process.pid, AGENT_BROWSER_CDP:port}
    });
    const [code] = await once(test,'exit');
    assert.equal(code,0);
  } finally {
    browser?.kill();
    server.close();
    rmSync(dir,{recursive:true,force:true});
  }
}
