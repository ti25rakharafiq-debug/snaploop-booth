/* Kontrol kamera lintas platform + upload galeri. Layer 1. */
import { APP_CONFIG } from "./config.js";
import { emit } from "./events.js";
import { isTorchSupported } from "./flash.js";

const ASPECT_IDS = ["1:1", "4:3", "3:4", "9:16", "16:9"];
const MAX_SIDE = 2400;

let stream = null;
let video = null;
let lastOptions = {};
let facing = "user";
let aspectId = "3:4";
let requestId = 0;
let listening = false;
let cancelPlayRetry = null;
let resumeTimer = null;
let ctxFilterSupport = null;
const isAndroid = () => /Android/i.test(navigator.userAgent || "");

function supportsCtxFilter() {
  if (ctxFilterSupport !== null) return ctxFilterSupport;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const x = c.getContext("2d");
    x.filter = "brightness(0)";
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    ctxFilterSupport = d[3] > 0 && d[0] < 10;
    c.width = c.height = 0;
  } catch (err) {
    ctxFilterSupport = false;
  }
  return ctxFilterSupport;
}
const mirrorPref = { user: true, environment: false };

const MESSAGES = {
  INSECURE_CONTEXT: "Kamera hanya bisa dipakai lewat HTTPS atau localhost.",
  PERMISSION_DENIED: "Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser.",
  NOT_FOUND: "Kamera tidak ditemukan.",
  BUSY: "Kamera sedang dipakai aplikasi lain atau terputus.",
  OVERCONSTRAINED: "Kamera tidak mendukung pengaturan yang diminta.",
  UNSUPPORTED: "Browser ini tidak bisa membuka kamera."
};

function fail(code) {
  const error = { code, message: MESSAGES[code] };
  emit("camera:error", error);
  return { ok: false, ...error };
}

function errorCode(err) {
  const name = err?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "PERMISSION_DENIED";
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return "NOT_FOUND";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "BUSY";
  if (name === "OverconstrainedError") return "OVERCONSTRAINED";
  return "UNSUPPORTED";
}

const pickAspect = (opts) => opts?.aspectId || opts?.aspectRatio;

function parseRatio(id) {
  const [w, h] = (ASPECT_IDS.includes(id) ? id : aspectId).split(":").map(Number);
  return { w, h, value: w / h };
}

function releaseStream() {
  clearTimeout(resumeTimer);
  if (stream) {
    stream.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    stream = null;
  }
  if (cancelPlayRetry) cancelPlayRetry();
  if (video) video.srcObject = null;
}

function buildAttempts(options, wanted) {
  const ratio = parseRatio(pickAspect(options));
  /* Ukuran ideal dinyatakan dalam orientasi sensor (landscape); crop akhir mengikuti rasio target. */
  const long = ratio.value === 1 ? 4 / 3 : Math.max(ratio.value, 1 / ratio.value);
  const android = isAndroid();
  const base = android || wanted === "user" ? 1280 : 1920;
  const width = android ? Math.min(options.width || base, 1280) : options.width || base;
  const size = {
    width: { ideal: width },
    height: { ideal: android ? Math.round(width / long) : options.height || Math.round(width / long) }
  };
  if (android) size.frameRate = { ideal: 30, max: 30 };
  const source = options.deviceId
    ? { deviceId: { exact: options.deviceId } }
    : { facingMode: { ideal: wanted } };
  const list = [];
  if (!options.deviceId && options.exactFacing) {
    list.push({ ...size, facingMode: { exact: wanted } });
  }
  list.push({ ...source, ...size, aspectRatio: { ideal: long } });
  list.push(source);
  /* dengan deviceId, jangan jatuh ke `true`: fallback facingMode diurus startCamera() */
  if (!options.deviceId) list.push(true);
  return list.map((constraint) => ({ video: constraint, audio: false }));
}

async function openStream(attempts, id) {
  let lastError = null;
  let retriedBusy = false;
  for (let i = 0; i < attempts.length; i += 1) {
    if (id !== requestId) return null;
    try {
      return await navigator.mediaDevices.getUserMedia(attempts[i]);
    } catch (err) {
      lastError = err;
      const code = errorCode(err);
      if (code === "PERMISSION_DENIED") break;
      if (code === "BUSY" && !retriedBusy) {
        /* sebagian HP Android lambat melepas kamera sebelumnya */
        retriedBusy = true;
        await new Promise((resolve) => setTimeout(resolve, 400));
        i -= 1;
      }
    }
  }
  throw lastError;
}

function waitForMetadata(el) {
  if (el.readyState >= 1 && el.videoWidth) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = (ok) => {
      clearTimeout(timer);
      el.removeEventListener("loadedmetadata", onLoad);
      if (ok) resolve();
      else reject(new Error("metadata-timeout"));
    };
    const onLoad = () => done(true);
    const timer = setTimeout(() => done(false), 8000);
    el.addEventListener("loadedmetadata", onLoad);
  });
}

async function safePlay(el) {
  try {
    await el.play();
  } catch (err) {
    /* kebijakan autoplay iOS: putar pada sentuhan berikutnya */
    if (cancelPlayRetry) cancelPlayRetry();
    const retry = () => {
      cancelPlayRetry();
      el.play().catch(() => {});
    };
    cancelPlayRetry = () => {
      document.removeEventListener("pointerdown", retry, true);
      cancelPlayRetry = null;
    };
    document.addEventListener("pointerdown", retry, true);
  }
}

function applyMirrorStyle() {
  if (!video) return;
  const on = mirrorPref[facing];
  video.style.transform = on ? "scaleX(-1)" : "";
  video.dataset.mirror = String(on);
  video.classList.toggle("is-mirrored", on);
}

function handleResume() {
  if (!stream || !video || document.visibilityState !== "visible") return;
  const booth = document.getElementById("screen-booth");
  if (!booth || booth.hidden || booth.classList.contains("hidden")) return;
  const track = getActiveTrack();
  if (!track || track.readyState === "ended") startCamera(video, lastOptions).catch(() => {});
  else if (video.paused || video.readyState < 2 || !video.videoWidth) {
    const el = video;
    const current = stream;
    clearTimeout(resumeTimer);
    safePlay(el);
    resumeTimer = setTimeout(() => {
      if (stream !== current || document.visibilityState !== "visible") return;
      if (el.readyState < 2 || !el.videoWidth) startCamera(el, lastOptions).catch(() => {});
    }, 1200);
  }
}

function toggleListeners(on) {
  if (on === listening) return;
  const method = on ? "addEventListener" : "removeEventListener";
  document[method]("visibilitychange", handleResume);
  window[method]("orientationchange", handleResume);
  window[method]("pageshow", handleResume);
  listening = on;
}

export async function listVideoDevices() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === "videoinput")
      .map((d, i) => ({
        deviceId: d.deviceId,
        groupId: d.groupId,
        kind: d.kind,
        label: d.label || "Kamera " + (i + 1)
      }));
  } catch (err) {
    return [];
  }
}

export async function startCamera(videoEl, options = {}) {
  if (!window.isSecureContext) return fail("INSECURE_CONTEXT");
  if (!navigator.mediaDevices?.getUserMedia || !videoEl) return fail("UNSUPPORTED");

  const id = ++requestId;
  releaseStream();
  video = videoEl;
  const wanted = options.facingMode === "environment" || options.facingMode === "user" ? options.facingMode : facing;
  if (ASPECT_IDS.includes(pickAspect(options))) aspectId = pickAspect(options);
  videoEl.dataset.aspect = aspectId;
  lastOptions = { ...options, facingMode: wanted, exactFacing: false };

  videoEl.setAttribute("playsinline", "true");
  videoEl.setAttribute("webkit-playsinline", "true");
  videoEl.setAttribute("autoplay", "");
  videoEl.muted = true;

  try {
    let used = options;
    let next;
    try {
      next = await openStream(buildAttempts(used, wanted), id);
    } catch (err) {
      const code = errorCode(err);
      if (!used.deviceId || (code !== "NOT_FOUND" && code !== "OVERCONSTRAINED") || id !== requestId) throw err;
      /* kamera lama dicabut atau ID berubah: coba sekali lagi tanpa deviceId */
      used = { ...options, deviceId: undefined, exactFacing: false };
      lastOptions.deviceId = undefined;
      next = await openStream(buildAttempts(used, wanted), id);
    }
    if (id !== requestId) {
      if (next) next.getTracks().forEach((t) => t.stop());
      return { ok: false, code: "ABORTED", message: "Permintaan kamera digantikan." };
    }
    stream = next;
    const track = stream.getVideoTracks()[0];
    const settings = track.getSettings ? track.getSettings() : {};
    const label = (track.label || "").toLowerCase();
    if (settings.facingMode === "user" || settings.facingMode === "environment") facing = settings.facingMode;
    else if (/front|depan/.test(label)) facing = "user";
    else if (/back|rear|env|belakang|camera2\s*0|main/i.test(label)) facing = "environment";
    else if (used.deviceId) facing = "user";
    else facing = wanted;
    lastOptions.facingMode = facing;
    if (typeof options.mirror === "boolean") mirrorPref[facing] = options.mirror;

    track.onended = () => fail("BUSY");
    videoEl.srcObject = stream;
    applyMirrorStyle();
    await waitForMetadata(videoEl);
    await safePlay(videoEl);
    if (id !== requestId) return { ok: false, code: "ABORTED", message: "Permintaan kamera digantikan." };

    toggleListeners(true);
    const diagnostics = getCameraDiagnostics();
    emit("camera:ready", diagnostics);
    return { ok: true, stream, track, diagnostics };
  } catch (err) {
    if (id !== requestId) return { ok: false, code: "ABORTED", message: "Permintaan kamera digantikan." };
    releaseStream();
    return fail(errorCode(err));
  }
}

export function stopCamera() {
  requestId += 1;
  toggleListeners(false);
  releaseStream();
}

export async function switchFacingMode(videoEl) {
  const el = videoEl || video;
  const previous = facing;
  const base = { ...lastOptions, deviceId: undefined, mirror: undefined };
  const next = previous === "user" ? "environment" : "user";
  const result = await startCamera(el, { ...base, facingMode: next, exactFacing: true });
  if (!result.ok && result.code !== "ABORTED") {
    await startCamera(el, { ...base, facingMode: previous });
  }
  return result;
}

export async function setZoom(value) {
  const track = getActiveTrack();
  let zoom = null;
  try {
    zoom = track?.getCapabilities?.().zoom || null;
  } catch (err) {
    zoom = null;
  }
  if (!zoom) return { ok: false, supported: false, value: 1, message: "Zoom tidak didukung." };
  const target = Math.min(zoom.max, Math.max(zoom.min, Number(value) || zoom.min));
  try {
    await track.applyConstraints({ advanced: [{ zoom: target }] });
    return { ok: true, supported: true, value: target, message: "" };
  } catch (err) {
    return { ok: false, supported: true, value: target, message: err?.message || "Gagal mengatur zoom." };
  }
}

export function isMirrorActive() {
  return mirrorPref[facing];
}

export function setMirror(flag) {
  mirrorPref[facing] = Boolean(flag);
  applyMirrorStyle();
  return mirrorPref[facing];
}

export function setAspectRatio(ratioId) {
  const ok = ASPECT_IDS.includes(ratioId);
  if (ok) {
    aspectId = ratioId;
    lastOptions.aspectId = ratioId;
    if (video) video.dataset.aspect = ratioId;
  }
  return { ok, aspectId, ratio: parseRatio(aspectId).value };
}

export function captureVideoFrame(videoEl, options = {}) {
  const el = videoEl || video;
  if (!el || el.readyState < 2 || !el.videoWidth || !el.videoHeight) return null;
  const ratio = parseRatio(pickAspect(options));
  const vw = el.videoWidth;
  const vh = el.videoHeight;
  let sw = vw;
  let sh = vh;
  if (vw / vh > ratio.value) sw = vh * ratio.value;
  else sh = vw / ratio.value;

  const maxDimension = isAndroid()
    ? Math.min(Number(options.maxDimension) || 1600, 1600)
    : Number(options.maxDimension) || MAX_SIDE;
  /* kelipatan bulat agar rasio keluaran persis */
  const unit = Math.max(1, Math.floor(Math.min(sw / ratio.w, sh / ratio.h, maxDimension / Math.max(ratio.w, ratio.h))));
  const width = ratio.w * unit;
  const height = ratio.h * unit;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.save();
  const mirror = typeof options.mirror === "boolean" ? options.mirror : isMirrorActive();
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  let filterApplied = false;
  if (options.filterCss && options.filterCss !== "none" && supportsCtxFilter()) {
    ctx.filter = options.filterCss;
    filterApplied = true;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(el, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, width, height);
  ctx.restore();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.94);
  canvas.width = 0;
  canvas.height = 0;
  return { dataUrl, width, height, takenAt: Date.now(), source: "camera", filterApplied };
}

export function getActiveTrack() {
  return stream?.getVideoTracks()[0] || null;
}

function browserHint() {
  const ua = navigator.userAgent || "";
  const iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (iOS) return "ios-safari";
  if (/Android/.test(ua)) return /Infinix/i.test(ua) ? "android-infinix" : "android";
  if (/Firefox/.test(ua)) return "desktop-firefox";
  if (/Edg\//.test(ua)) return "desktop-edge";
  if (/Chrome/.test(ua)) return "desktop-chrome";
  if (/Safari/.test(ua)) return "desktop-safari";
  return "unknown";
}

export function getCameraDiagnostics() {
  const track = getActiveTrack();
  const settings = track?.getSettings ? track.getSettings() : {};
  let zoom = null;
  try {
    zoom = track?.getCapabilities?.().zoom || null;
  } catch (err) {
    zoom = null;
  }
  const width = video?.videoWidth || settings.width || 0;
  const height = video?.videoHeight || settings.height || 0;
  return {
    active: Boolean(track && track.readyState === "live"),
    facingMode: facing,
    width,
    height,
    resolution: width && height ? width + "x" + height : "",
    frameRate: settings.frameRate || 0,
    deviceId: settings.deviceId || "",
    deviceLabel: track?.label || "",
    torchSupported: isTorchSupported(track),
    zoomSupported: Boolean(zoom),
    zoomRange: zoom ? { min: zoom.min, max: zoom.max, step: zoom.step } : null,
    mirror: isMirrorActive(),
    aspectId,
    secureContext: Boolean(window.isSecureContext),
    browserHint: browserHint()
  };
}

function loadViaImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read-failed"));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("decode-failed"));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function decodeImage(file) {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch (err) {
      /* lanjut ke fallback Image + FileReader */
    }
  }
  return loadViaImage(file);
}

async function processFile(file) {
  const image = await decodeImage(file);
  const sourceW = image.naturalWidth || image.width;
  const sourceH = image.naturalHeight || image.height;
  const canvas = document.createElement("canvas");
  try {
    if (!sourceW || !sourceH) throw new Error("empty-image");
    const scale = Math.min(1, MAX_SIDE / Math.max(sourceW, sourceH));
    const width = Math.max(1, Math.round(sourceW * scale));
    const height = Math.max(1, Math.round(sourceH * scale));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");
    ctx.imageSmoothingQuality = "high";
    const keepAlpha = /png|webp|gif|svg/i.test(file.type);
    ctx.drawImage(image, 0, 0, width, height);
    const mime = keepAlpha ? "image/png" : "image/jpeg";
    const dataUrl = canvas.toDataURL(mime, 0.92);
    return { dataUrl, width, height, mime, name: file.name, source: "gallery", takenAt: Date.now() };
  } finally {
    if (typeof image.close === "function") image.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

function reject(file, reason) {
  emit("toast:show", { type: "error", message: (file.name || "File") + ": " + reason });
}

export async function handleGalleryFiles(fileList) {
  const maxMB = Number(APP_CONFIG?.maxUploadMB) || 15;
  const results = [];
  /* diproses satu per satu agar memori iOS Safari aman */
  for (const file of Array.from(fileList || [])) {
    const isImage = file.type
      ? file.type.startsWith("image/")
      : /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || "");
    if (!isImage) {
      reject(file, "bukan file gambar.");
    } else if (file.size > maxMB * 1024 * 1024) {
      reject(file, "ukuran melebihi " + maxMB + " MB.");
    } else {
      try {
        results.push(await processFile(file));
      } catch (err) {
        reject(file, "gambar tidak bisa dibaca.");
      }
    }
  }
  return results;
}
