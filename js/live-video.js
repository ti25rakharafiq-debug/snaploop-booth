// SnapLoop Booth - live-video.js (Akun 10)
// Live Photo buffer + perekaman strip video MP4/WebM, 100% client-side.

const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm'
];

const FALLBACK_GRIDS = {
  'single': [1, 1],
  'strip-1x2': [1, 2],
  'strip-1x3': [1, 3],
  'strip-1x4': [1, 4],
  'grid-2x2': [2, 2],
  'grid-2x3': [2, 3],
  'polaroid-1': [1, 1],
  'strip-3x1-wide': [3, 1]
};

const clamp = (v, min, max, def) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

const even = (v) => Math.max(2, Math.round(v / 2) * 2);

export function isLiveVideoSupported() {
  return typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';
}

function supportedMimeTypes() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return [];
  return MIME_CANDIDATES.filter((type) => {
    try {
      return MediaRecorder.isTypeSupported(type);
    } catch (e) {
      return false;
    }
  });
}

export function getBestMimeType() {
  return supportedMimeTypes()[0] || '';
}

/* ---------- Ring buffer Live Photo ---------- */

let buffer = null;

function sourceSize(src) {
  return {
    w: src.videoWidth || src.naturalWidth || src.width || 0,
    h: src.videoHeight || src.naturalHeight || src.height || 0
  };
}

function parseRatio(id) {
  const parts = String(id || '').split(':').map(Number);
  return parts.length === 2 && parts[0] > 0 && parts[1] > 0 ? parts[0] / parts[1] : 0;
}

function grabFrame(session) {
  const { video, canvas, ctx } = session;
  if (document.hidden || video.readyState < 2) return;
  const { w, h } = sourceSize(video);
  if (!w || !h) return;

  let sw = w;
  let sh = h;
  if (session.ratio) {
    if (w / h > session.ratio) sw = h * session.ratio;
    else sh = w / session.ratio;
  }
  const scale = Math.min(1, session.maxSize / Math.max(sw, sh));
  const cw = even(sw * scale);
  const ch = even(sh * scale);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }

  try {
    ctx.save();
    if (session.mirror) {
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cw, ch);
    ctx.restore();
    session.frames.push(canvas.toDataURL('image/jpeg', session.quality));
    while (session.frames.length > session.maxFrames) session.frames.shift();
  } catch (e) {
    ctx.restore();
  }
}

export function startLiveClipBuffer(videoEl, opts = {}) {
  stopLiveClipBuffer();
  if (!videoEl || typeof document === 'undefined') return false;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const session = {
    video: videoEl,
    canvas,
    ctx,
    frames: [],
    fps: clamp(opts.fps, 4, 12, 10),
    maxFrames: Math.round(clamp(opts.maxFrames, 6, 24, 20)),
    maxSize: clamp(opts.maxSize, 160, 480, 480),
    quality: clamp(opts.quality, 0.4, 0.9, 0.72),
    /* app.js mengirim opsi kosong: ikuti rasio & mirror preview dari camera.js */
    ratio: parseRatio(opts.aspectRatio || videoEl.dataset?.aspect),
    mirror: typeof opts.mirror === 'boolean' ? opts.mirror : videoEl.dataset?.mirror === 'true',
    startedAt: Date.now(),
    timer: 0,
    onLeave: () => stopLiveClipBuffer()
  };

  buffer = session;
  grabFrame(session);
  session.timer = window.setInterval(() => {
    // Batas 90 detik agar timer tidak bocor bila stop tidak pernah dipanggil.
    if (Date.now() - session.startedAt > 90000) window.clearInterval(session.timer);
    else grabFrame(session);
  }, 1000 / session.fps);
  window.addEventListener('pagehide', session.onLeave);
  return true;
}

export function stopLiveClipBuffer() {
  if (!buffer) return [];
  const session = buffer;
  buffer = null;
  window.clearInterval(session.timer);
  try {
    if (!session.frames.length) grabFrame(session);
  } catch (e) { /* video sudah tidak bisa dibaca */ }
  window.removeEventListener('pagehide', session.onLeave);
  const frames = session.frames.slice();
  session.frames.length = 0;
  session.canvas.width = 0;
  session.canvas.height = 0;
  session.video = null;
  return frames;
}

/* ---------- Pemuatan modul & gambar ---------- */

async function optionalImport(path) {
  try {
    return await import(path);
  } catch (e) {
    return null;
  }
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    if (typeof src !== 'string' && !(src instanceof Blob)) {
      resolve(src);
      return;
    }
    const isBlob = src instanceof Blob;
    const url = isBlob ? URL.createObjectURL(src) : src;
    const img = new Image();
    let timer = 0;
    const done = (result) => {
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      if (isBlob) URL.revokeObjectURL(url);
      resolve(result);
    };
    if (!isBlob && !url.startsWith('data:') && !url.startsWith('blob:')) img.crossOrigin = 'anonymous';
    img.onload = () => done(img);
    img.onerror = () => done(null);
    timer = window.setTimeout(() => done(null), 8000);
    img.src = url;
  });
}

const isVideoBlob = (v) => typeof Blob !== 'undefined' && v instanceof Blob && !v.type.startsWith('image/');

function waitEvent(el, name, ms) {
  return new Promise((resolve) => {
    let timer = 0;
    const done = (ok) => {
      window.clearTimeout(timer);
      el.removeEventListener(name, onOk);
      el.removeEventListener('error', onError);
      resolve(ok);
    };
    const onOk = () => done(true);
    const onError = () => done(false);
    timer = window.setTimeout(() => done(false), ms);
    el.addEventListener(name, onOk);
    el.addEventListener('error', onError);
  });
}

// Klip video Blob -> maksimal 12 frame canvas. Semua penantian ber-timeout.
async function loadVideoFrames(blob) {
  const frames = [];
  let video = null;
  let url = '';
  try {
    video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    url = URL.createObjectURL(blob);
    const loaded = waitEvent(video, 'loadeddata', 6000);
    video.src = url;
    video.load();
    if (!(await loaded)) return frames;

    const seek = async (time) => {
      const seeked = waitEvent(video, 'seeked', 1500);
      video.currentTime = time;
      return seeked;
    };
    // WebM hasil MediaRecorder sering berdurasi Infinity sampai di-seek ke ujung.
    if (!Number.isFinite(video.duration)) await seek(1e7);
    const duration = Number.isFinite(video.duration) ? Math.min(video.duration, 5) : 0;
    const count = duration ? 12 : 1;
    const deadline = Date.now() + 8000;

    for (let i = 0; i < count && Date.now() < deadline; i += 1) {
      const time = (duration * i) / count;
      if (Math.abs(video.currentTime - time) > 0.01 && !(await seek(time))) break;
      const { w, h } = sourceSize(video);
      if (!w || !h) break;
      const scale = Math.min(1, 640 / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = even(w * scale);
      canvas.height = even(h * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas);
    }
  } catch (e) {
    console.warn('[live-video] klip gagal dibaca', e);
  } finally {
    if (video) {
      video.removeAttribute('src');
      video.load?.();
    }
    if (url) URL.revokeObjectURL(url);
  }
  return frames;
}

async function normalizeItem(item) {
  let still = item;
  let clip = [];
  if (Array.isArray(item)) {
    clip = item;
    still = item[item.length - 1];
  } else if (isVideoBlob(item)) {
    clip = item;
    still = null;
  } else if (item && typeof item === 'object' && !sourceSize(item).w && !(item instanceof Blob)) {
    clip = item.clip || item.video || item.blob || item.frames || item.liveFrames || item.meta?.clip || item.meta?.liveFrames || [];
    still = item.dataUrl || item.photo || item.src || item.image || (Array.isArray(clip) ? clip[clip.length - 1] : null);
  }
  const frames = isVideoBlob(clip)
    ? await loadVideoFrames(clip)
    : (await Promise.all(Array.from(clip || []).slice(-24).map(loadImage))).filter(Boolean);
  const photo = await loadImage(still);
  if (!photo && !frames.length) return null;
  return { photo: photo || frames[frames.length - 1], frames };
}

/* ---------- Geometri ---------- */

function inferLayoutId(count) {
  if (count <= 1) return 'single';
  if (count === 2) return 'strip-1x2';
  if (count === 3) return 'strip-1x3';
  if (count === 4) return 'strip-1x4';
  return 'grid-2x3';
}

function fallbackGeometry(layoutId, ratioId) {
  const [cols, rows] = FALLBACK_GRIDS[layoutId] || FALLBACK_GRIDS['strip-1x4'];
  const polaroid = layoutId === 'polaroid-1';
  const ratio = parseRatio(ratioId) || (polaroid ? 1 : 4 / 3);
  const slotW = 600;
  const slotH = Math.round(slotW / ratio);
  const pad = 40;
  const gap = 24;
  const footer = polaroid ? 200 : 100;
  const slots = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      slots.push({ x: pad + c * (slotW + gap), y: pad + r * (slotH + gap), w: slotW, h: slotH });
    }
  }
  return {
    width: pad * 2 + cols * slotW + (cols - 1) * gap,
    height: pad * 2 + rows * slotH + (rows - 1) * gap + footer,
    slots
  };
}

function resolveGeometry(layouts, layoutId, options) {
  try {
    const geo = layouts?.computeCanvasGeometry?.(layoutId, options);
    const rawSlots = geo?.slots || geo?.cells || geo?.rects || geo?.photoSlots;
    const width = geo?.width || geo?.canvasWidth;
    const height = geo?.height || geo?.canvasHeight;
    if (width > 0 && height > 0 && Array.isArray(rawSlots) && rawSlots.length) {
      const slots = rawSlots.map((s) => ({ x: s.x, y: s.y, w: s.w || s.width, h: s.h || s.height }));
      if (slots.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y) && s.w > 0 && s.h > 0)) {
        return { width, height, slots };
      }
    }
  } catch (e) {
    console.warn('[live-video] geometri layout gagal, pakai cadangan', e);
  }
  return fallbackGeometry(layoutId, options.aspectRatio);
}

/* ---------- Render ---------- */

function drawCover(ctx, src, x, y, w, h, zoom) {
  const size = sourceSize(src);
  if (!size.w || !size.h) return;
  const scale = Math.max(w / size.w, h / size.h) * zoom;
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(src, (size.w - sw) / 2, (size.h - sh) / 2, sw, sh, x, y, w, h);
}

function createSlotRenderer(rect, item, pixelScale, filters, filterSpec) {
  const canvas = document.createElement('canvas');
  canvas.width = even(rect.w * pixelScale);
  canvas.height = even(rect.h * pixelScale);
  const ctx = canvas.getContext('2d');
  const presetId = typeof filterSpec === 'string' ? filterSpec : (filterSpec?.presetId || filterSpec?.id || '');
  const adj = filterSpec?.adjustments || filterSpec?.adj || filters?.DEFAULT_ADJUSTMENTS;
  const intensity = filterSpec?.intensity ?? 100;
  let last = null;

  return {
    canvas,
    render(source) {
      if (!source || source === last) return;
      last = source;
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      try {
        const useManual = Boolean(filterSpec && filters?.applyFilterToCanvas);
        if (!useManual && filterSpec && filters?.buildCssFilterString && 'filter' in ctx) {
          ctx.filter = filters.buildCssFilterString(presetId, adj, intensity) || 'none';
        }
        drawCover(ctx, source, 0, 0, canvas.width, canvas.height, 1);
        if (useManual) filters.applyFilterToCanvas(ctx, canvas.width, canvas.height, presetId, adj, intensity);
      } catch (e) {
        console.warn('[live-video] filter gagal diterapkan', e);
      }
      ctx.restore();
    },
    release() {
      last = null;
      canvas.width = 0;
      canvas.height = 0;
    },
    item
  };
}

function createPainter(cfg) {
  const { ctx, canvas, geo, renderers, frames, frameSpec, customImg, watermark, durationMs, animated } = cfg;
  const sx = canvas.width / geo.width;
  const sy = canvas.height / geo.height;

  return function paint(progress) {
    const p = ((progress % 1) + 1) % 1;
    const wave = (1 - Math.cos(p * Math.PI * 2)) / 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(sx, 0, 0, sy, 0, 0);

    ctx.save();
    try {
      frames?.drawFrameBackground?.(ctx, geo.width, geo.height, frameSpec);
    } catch (e) {
      console.warn('[live-video] background frame gagal', e);
    }
    ctx.restore();

    geo.slots.forEach((rect, i) => {
      const renderer = renderers[i];
      if (!renderer) {
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        return;
      }
      const { item } = renderer;
      const count = item.frames.length;
      let zoom = 1;
      if (count > 1) {
        // Ping-pong dengan jumlah siklus bulat supaya loop mulus.
        const span = (count - 1) * 2;
        const cycles = Math.max(1, Math.round((durationMs / 1000) * 10 / span));
        const pos = Math.floor(p * cycles * span) % span;
        renderer.render(item.frames[pos < count ? pos : span - pos]);
      } else {
        renderer.render(item.photo);
        zoom = 1 + 0.07 * wave;
      }
      drawCover(ctx, renderer.canvas, rect.x, rect.y, rect.w, rect.h, zoom);
    });

    ctx.save();
    try {
      frames?.drawFrameForeground?.(ctx, geo.width, geo.height, frameSpec, customImg);
    } catch (e) {
      console.warn('[live-video] foreground frame gagal', e);
    }
    ctx.restore();

    if (watermark) {
      const size = Math.max(16, Math.round(geo.width * 0.028));
      ctx.save();
      ctx.font = '600 ' + size + 'px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(2, size * 0.16);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(watermark, geo.width - size, geo.height - size * 0.6);
      ctx.fillText(watermark, geo.width - size, geo.height - size * 0.6);
      ctx.restore();
    }

    if (!animated) {
      const seam = Math.min(p, 1 - p);
      const alpha = 0.35 * Math.max(0, 1 - seam / 0.07);
      if (alpha > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
        ctx.fillRect(0, 0, geo.width, geo.height);
      }
    }
  };
}

/* ---------- Perekaman ---------- */

function recordOnce(canvas, paint, mimeType, opts) {
  const { fps, durationMs, bitrate, signal, onProgress } = opts;

  return new Promise((resolve) => {
    let stream = null;
    let recorder = null;
    let drawTimer = 0;
    let stopTimer = 0;
    let watchdog = 0;
    let settled = false;
    let failure = '';
    const chunks = [];

    const clearTimers = () => {
      window.clearInterval(drawTimer);
      window.clearTimeout(stopTimer);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimers();
      window.clearTimeout(watchdog);
      document.removeEventListener('visibilitychange', onHidden);
      signal?.removeEventListener('abort', onAbort);
      stream?.getTracks().forEach((track) => track.stop());
      const actual = String(recorder?.mimeType || chunks[0]?.type || mimeType || 'video/webm').split(';')[0];
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onerror = null;
        recorder.onstop = null;
      }
      const blob = !failure && chunks.length ? new Blob(chunks, { type: actual }) : null;
      chunks.length = 0;
      resolve(blob && blob.size > 0
        ? { ok: true, blob, mimeType: actual }
        : { ok: false, reason: failure || 'EMPTY_RECORDING' });
    };

    const stop = () => {
      clearTimers();
      if (!watchdog) watchdog = window.setTimeout(finish, 4000);
      try {
        if (recorder && recorder.state !== 'inactive') recorder.stop();
        else finish();
      } catch (e) {
        finish();
      }
    };

    function onHidden() {
      if (document.hidden) {
        failure = 'INTERRUPTED';
        stop();
      }
    }

    function onAbort() {
      failure = 'ABORTED';
      stop();
    }

    try {
      paint(0);
      stream = canvas.captureStream(fps);
      const options = { videoBitsPerSecond: bitrate };
      if (mimeType) options.mimeType = mimeType;
      recorder = new MediaRecorder(stream, options);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        failure = 'RECORDER_ERROR';
        stop();
      };
      recorder.onstop = finish;
      document.addEventListener('visibilitychange', onHidden);
      signal?.addEventListener('abort', onAbort);
      recorder.start();

      const startedAt = performance.now();
      drawTimer = window.setInterval(() => {
        try {
          const progress = Math.min(0.999, (performance.now() - startedAt) / durationMs);
          paint(progress);
          onProgress?.(progress);
        } catch (e) {
          failure = 'RENDER_ERROR';
          stop();
        }
      }, 1000 / fps);
      stopTimer = window.setTimeout(stop, durationMs);
    } catch (e) {
      failure = 'RECORDER_START_FAILED';
      stop();
    }
  });
}

let exporting = false;

function failResult(reason) {
  return { ok: false, blob: null, mimeType: '', ext: '', durationMs: 0, fallbackReason: reason };
}

export async function exportLiveStripVideo(photosOrClips, frameSpec, filterSpec, opts = {}) {
  if (!isLiveVideoSupported()) return failResult('UNSUPPORTED_BROWSER');
  if (exporting) return failResult('BUSY');
  if (opts.signal?.aborted) return failResult('ABORTED');
  if (document.hidden) return failResult('INTERRUPTED');
  exporting = true;

  let canvas = null;
  let renderers = [];
  try {
    const raw = Array.isArray(photosOrClips) ? photosOrClips : [photosOrClips];
    // Berurutan: HP Android membatasi jumlah decoder video serentak.
    const items = [];
    for (const entry of raw) {
      if (opts.signal?.aborted) return failResult('ABORTED');
      items.push(await normalizeItem(entry).catch(() => null));
    }
    const filled = items.filter(Boolean);
    if (!filled.length) return failResult('NO_MEDIA');

    const [config, events, filters, layouts, frames] = await Promise.all([
      optionalImport('./config.js'),
      optionalImport('./events.js'),
      optionalImport('./filters.js'),
      optionalImport('./layouts.js'),
      optionalImport('./frames.js')
    ]);

    const layoutId = opts.layoutId || frameSpec?.layoutId || inferLayoutId(raw.length);
    const geo = resolveGeometry(layouts, layoutId, { ...opts, frameSpec });

    const android = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
    const maxSize = clamp(opts.maxSize, 480, 1920, android ? 960 : 1280);
    const scale = Math.min(1, maxSize / Math.max(geo.width, geo.height));
    canvas = document.createElement('canvas');
    canvas.width = even(geo.width * scale);
    canvas.height = even(geo.height * scale);
    canvas.setAttribute('aria-hidden', 'true');
    // iOS Safari lebih stabil jika canvas yang direkam terpasang di DOM.
    canvas.style.cssText = 'position:fixed;left:-10000px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return failResult('CANVAS_UNAVAILABLE');

    // Slot tanpa foto sendiri mengulang media yang ada (mis. layout berkolom ganda).
    renderers = geo.slots.map((rect, i) => {
      const item = items[i] || filled[i % filled.length];
      return createSlotRenderer(rect, item, scale, filters, filterSpec);
    });

    const customSrc = opts.customFrameImg || frameSpec?.image || frameSpec?.dataUrl || frameSpec?.src;
    const customImg = customSrc ? await loadImage(customSrc) : null;

    let watermark = '';
    if (opts.watermark !== false) {
      const candidate = opts.watermark || config?.APP_CONFIG?.watermark || config?.APP_CONFIG?.name;
      watermark = typeof candidate === 'string' ? candidate : 'SnapLoop Booth';
    }

    const durationMs = Math.round(clamp(opts.durationMs, 1000, 10000, 3500));
    const fps = Math.round(clamp(opts.fps, 12, 30, android ? 20 : 24));
    const paint = createPainter({
      ctx, canvas, geo, renderers, frames, frameSpec, customImg, watermark, durationMs,
      animated: filled.some((item) => item.frames.length > 1)
    });

    const candidates = supportedMimeTypes();
    if (!candidates.length) candidates.push('');

    let lastReason = 'RECORDER_START_FAILED';
    for (const mime of candidates) {
      const result = await recordOnce(canvas, paint, mime, {
        fps,
        durationMs,
        bitrate: clamp(opts.bitrate, 500000, 12000000, 4000000),
        signal: opts.signal,
        onProgress: opts.onProgress
      });
      if (result.ok) {
        const ext = result.mimeType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
        // Nilai balik adalah Blob, sekaligus tetap punya .ok/.blob/.ext untuk pemanggil lama.
        const output = Object.assign(result.blob, { ok: true, blob: result.blob, mimeType: result.mimeType, ext, durationMs });
        try {
          events?.emit?.('export:done', { type: 'video', ext, mimeType: result.mimeType });
        } catch (e) {
          console.warn('[live-video] listener export:done gagal', e);
        }
        return output;
      }
      lastReason = result.reason;
      if (lastReason === 'ABORTED' || lastReason === 'INTERRUPTED') break;
    }
    return failResult(lastReason);
  } catch (e) {
    console.error('[live-video] ekspor gagal', e);
    return failResult('EXPORT_FAILED');
  } finally {
    renderers.forEach((renderer) => renderer.release());
    if (canvas) {
      canvas.remove();
      canvas.width = 0;
      canvas.height = 0;
    }
    exporting = false;
  }
}
