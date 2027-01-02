// Injected only into Blood for a specific, trusted test origin. FFmpeg decodes the
// bytes this page can actually fetch. Blood paints the decoded stills in its video
// image slot, the same one its canvas drawImage(video) implementation reads.
export function installVideo(origin, endpoint) {
  if (location.origin !== origin || !navigator.userAgent.includes('blood-browser/')) return;
  const videos = new WeakMap();
  const emit = (video, name) => video.dispatchEvent(new Event(name));

  const maxBytes = 8 * 1024 * 1024;
  // Only the explicit local clip runner enables compressed voice samples.
  // Other formats keep the native decoder's validation and transfer behavior.
  for (const Context of [window.AudioContext, window.OfflineAudioContext]) {
    const native = Context?.prototype.decodeAudioData;
    if (!native) continue;
    Context.prototype.decodeAudioData = async function(input) {
      if (!(input instanceof ArrayBuffer) || input.byteLength < 8 || input.byteLength > maxBytes)
        return native.call(this, input);
      const head = new DataView(input);
      const format = head.getUint32(0) === 0x1a45dfa3 ? 'webm' : head.getUint32(4) === 0x66747970 ? 'mp4' : null;
      if (!format) return native.call(this, input);
      const body = structuredClone(input, { transfer: [input] });
      const response = await fetch(endpoint + '/audio-' + format, {
        method: 'POST', body, credentials: 'omit', redirect: 'error'
      });
      if (!response.ok) throw new DOMException('Audio decode failed', 'EncodingError');
      return native.call(this, await response.arrayBuffer());
    };
  }

  async function read(url, signal) {
    if (url.origin !== location.origin) throw Error('Local clips only');
    const r = await fetch(url.href, { signal, redirect: 'error' });
    if (!r.ok) throw Error('Missing clip or segment');
    if (Number(r.headers.get('content-length')) > maxBytes) throw Error('Oversize clip');
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes.length > maxBytes) throw Error('Oversize clip');
    return bytes;
  }

  async function decode(url, signal) {
    const format = url.pathname.split('.').pop().toLowerCase();
    if (!['mp4','webm','m3u8'].includes(format)) throw Error('Unsupported container');
    let body = await read(url, signal);
    const hls = format === 'm3u8';
    let duration = 0;
    if (hls) {
      const manifest = new TextDecoder().decode(body);
      if (!manifest.startsWith('#EXTM3U') || !manifest.includes('#EXT-X-ENDLIST') ||
          /#EXT-X-(STREAM-INF|KEY|MAP|BYTERANGE|DISCONTINUITY)/.test(manifest))
        throw Error('Expected an unencrypted MPEG-TS VOD media playlist');
      const parts = manifest.split(/\r?\n/).filter(line => line && !line.startsWith('#'));
      if (!parts.length || parts.length > 16) throw Error('Invalid segment count');
      const lengths = Array.from(manifest.matchAll(/^#EXTINF:([0-9.]+),/gm), m => Number(m[1]));
      duration = lengths.reduce((n,t) => n+t, 0);
      if (lengths.length !== parts.length || !(duration > 0 && duration <= 10))
        throw Error('Invalid or overlong playlist');
      const segments = [];
      let size = 0;
      for (const part of parts) {
        const segment = await read(new URL(part,url.href),signal);
        size += segment.length;
        if (!segment.length || size > maxBytes) throw Error('Empty segment or oversize clip');
        segments.push(segment);
      }
      body = new Uint8Array(size);
      let offset = 0;
      for (const b of segments) { body.set(b,offset); offset += b.length }
    }
    const res = await fetch(endpoint + '/' + (hls ? 'ts' : format), {
      method:'POST', body, signal, credentials:'omit', redirect:'error'
    });
    if (!res.ok) throw Error('Decode failed');
    const clip = await res.json();
    if (hls && Math.abs(clip.frames.length - clip.fps * duration) > 1)
      throw Error('Decoded frames do not cover the playlist');
    return clip;
  }

  function reset(video) {
    const old = videos.get(video);
    if (old) {
      clearTimeout(old.timer);
      old.abort.abort();
      if (old.poster == null) video.removeAttribute('poster');
      else video.poster = old.poster;
    }
    const s = { src: video.src, poster: video.getAttribute('poster'), abort: new AbortController(),
      paused:true, time:0, generation:0, index:-1, callbacks:new Map(), next:0 };
    videos.set(video, s);
    return s;
  }

  function state(video) {
    const s = videos.get(video);
    return s && s.src === video.src ? s : reset(video);
  }

  function present(v, s) {
    const {frames,fps} = s.clip;
    const index = Math.min(frames.length-1,Math.floor(s.time*fps));
    if (index === s.index) return;
    s.index = index;
    const generation = ++s.generation;
    // Reuse the decoded image when assigning the poster. An earlier callback
    // can otherwise let drawImage(video) read the frame before the seek.
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + frames[index];
    image.decode().then(() => {
      if (s !== state(v) || generation !== s.generation) return;
      v.poster = image.src;
      requestAnimationFrame(() => {
        if (s === state(v) && generation === s.generation) notify(v,s,index);
      });
    }, error => {
      if (s !== state(v) || generation !== s.generation) return;
      v.pause();
      s.error = {code:3,message:error.message};
      emit(v,'error');
    });
  }

  function notify(v,s,index) {
    const {fps,width,height} = s.clip;
    if (s.seeking) {
      s.seeking = false;
      emit(v,'timeupdate');
      emit(v,'seeked');
    }
    s.presented++;
    const callbacks = s.callbacks;
    s.callbacks = new Map();
    for (const fn of callbacks.values())
      fn(performance.now(), {mediaTime:index/fps,width,height,presentedFrames:s.presented});
  }

  function tick(v, s) {
    if (s.paused || s !== state(v)) return;
    if (!v.isConnected) { v.pause(); return }
    s.time = Math.min(s.duration, s.time + (performance.now()-s.last) / 1000 * v.playbackRate);
    s.last = performance.now();
    present(v,s);
    emit(v,'timeupdate');
    if (s.paused || s !== state(v)) return;
    if (s.time >= s.duration) {
      s.ended = s.paused = true;
      s.timer = null;
      emit(v,'pause');
      emit(v,'ended');
      return;
    }
    s.timer = setTimeout(() => tick(v,s), 1000/s.clip.fps);
  }

  function load(v,s) {
    if (s.loading) return s.loading;
    s.loading = decode(new URL(s.src,location.href),s.abort.signal).then(clip => {
      if (s !== state(v)) throw new DOMException('Source changed','AbortError');
      s.clip = clip;
      s.presented = 0;
      s.duration = clip.frames.length / clip.fps;
      s.time = Math.min(s.time,s.duration);
      present(v,s);
      for (const event of ['durationchange','loadedmetadata','loadeddata','canplay','canplaythrough']) emit(v,event);
    }).catch(error => {
      if (s === state(v)) {
        s.paused = true;
        s.error = {code:4,message:error.message};
        emit(v,'error');
      }
      throw error;
    });
    return s.loading;
  }

  Object.defineProperties(HTMLVideoElement.prototype, {
    currentSrc:{get(){return state(this).src}},
    videoWidth:{get(){return state(this).clip?.width ?? 0}},
    videoHeight:{get(){return state(this).clip?.height ?? 0}},
    duration:{get(){return state(this).duration ?? NaN}},
    seeking:{get(){return !!state(this).seeking}},
    paused:{get(){return state(this).paused}},
    ended:{get(){return !!state(this).ended}},
    error:{get(){return state(this).error ?? null}},
    readyState:{get(){return state(this).clip ? 4 : 0}},
    currentTime:{
      get(){return state(this).time},
      set(t){
        if (!Number.isFinite(t)) throw TypeError('Invalid time');
        const s = state(this);
        s.time = Math.max(0, Math.min(t, s.duration ?? Infinity));
        s.last = performance.now();
        s.ended = false;
        if (!s.clip) return;
        s.seeking = true;
        emit(this,'seeking');
        s.index = -1;
        present(this,s);
      }
    },
    requestVideoFrameCallback:{value(fn){
      const s = state(this);
      s.callbacks.set(++s.next,fn);
      return s.next;
    }},
    cancelVideoFrameCallback:{value(id){state(this).callbacks.delete(id)}},
    load:{value(){
      const s = reset(this);
      if (this.getAttribute('src')) load(this,s).catch(()=>{});
    }},
    play:{async value(){
      const s = state(this);
      if (s.error) throw new DOMException(s.error.message,'NotSupportedError');
      if (!s.paused && s.timer) return;
      s.paused = false;
      await load(this,s);
      if (s !== state(this) || s.paused) throw new DOMException('Playback interrupted','AbortError');
      if (s.timer) return;
      if (s.ended) this.currentTime = 0;
      s.last = performance.now();
      emit(this,'play');
      emit(this,'playing');
      tick(this,s);
    }},
    pause:{value(){
      const s = state(this);
      if (s.paused) return;
      s.paused = true;
      clearTimeout(s.timer);
      s.timer = null;
      emit(this,'pause');
    }}
  });
}
