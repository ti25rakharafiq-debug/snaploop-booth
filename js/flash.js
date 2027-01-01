/*
 * Flash layar, ring light, dan torch hardware. Layer 0.
 * Catatan: browser TIDAK bisa menaikkan kecerahan layar melewati setelan hardware/OS.
 */
let active = null;
let ringActive = false;
let ringColor = "#ffffff";
let ringPct = 95;

const clampNum = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const isOff = (c) => !c || c === "none" || c === "off";

function ensureElement(id) {
  if (typeof document === "undefined") return null;
  let el = document.getElementById(id);
  if (!el && document.body) {
    el = document.createElement("div");
    el.id = id;
    el.setAttribute("aria-hidden", "true");
    el.style.display = "none";
    el.style.pointerEvents = "none";
    document.body.appendChild(el);
  }
  return el;
}

export function getFlashOverlayElement() {
  if (typeof document === "undefined") return null;
  return document.getElementById("flash-overlay");
}

export function setRingLight(on, colorHex = "#ffffff", brightnessPct = 95) {
  const el = ensureElement("ring-light-overlay");
  ringActive = Boolean(el && on && !isOff(colorHex));
  if (!el) return false;
  if (!ringActive) {
    el.style.display = "none";
    el.style.opacity = "0";
    el.hidden = true;
    el.classList.add("hidden");
    return false;
  }
  ringColor = colorHex;
  ringPct = clampNum(brightnessPct, 10, 100, 95);
  el.hidden = false;
  el.classList.remove("hidden");
  Object.assign(el.style, {
    display: "block",
    visibility: "visible",
    position: "fixed",
    top: "0",
    right: "0",
    bottom: "0",
    left: "0",
    margin: "0",
    boxSizing: "border-box",
    background: "transparent",
    border: "2px solid " + ringColor,
    zIndex: "45",
    pointerEvents: "none",
    transition: "opacity 180ms ease",
    boxShadow: "inset 0 0 0 max(22px, 6.5vmin) " + ringColor + ", inset 0 0 max(48px, 12vmin) " + ringColor,
    opacity: String(ringPct / 100)
  });
  return true;
}

export function isRingLightActive() {
  return ringActive;
}

function finish(job) {
  job.timers.forEach(clearTimeout);
  const { el, previousStyle, previousHidden, previousHasHiddenClass } = job;
  if (previousStyle === null) el.removeAttribute("style");
  else el.setAttribute("style", previousStyle);
  el.hidden = previousHidden;
  if (previousHasHiddenClass) el.classList.add("hidden");
  job.resolve();
  if (active === job) active = null;
}

export function triggerScreenFlash(colorHex, durationMs = 420, opts = {}) {
  if (isOff(colorHex)) return Promise.resolve();
  const duration = clampNum(durationMs || 420, 120, 3000, 420);
  const ready = Math.round(Math.min(340, duration * 0.72));
  const pct = clampNum(opts?.brightnessPct ?? 95, 0, 100, 95);

  if (opts?.ringOnly) {
    const was = { on: ringActive, color: ringColor, pct: ringPct };
    setRingLight(true, colorHex, pct);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
        setTimeout(() => setRingLight(was.on, was.color, was.pct), duration - ready);
      }, ready);
    });
  }

  const el = ensureElement("flash-overlay");
  if (!el) return Promise.resolve();
  if (active) finish(active);

  return new Promise((resolve) => {
    const job = {
      el,
      resolve,
      timers: [],
      previousStyle: el.getAttribute("style"),
      previousHidden: el.hidden,
      previousHasHiddenClass: el.classList.contains("hidden")
    };
    active = job;
    el.hidden = false;
    el.classList.remove("hidden");
    Object.assign(el.style, {
      display: "block",
      visibility: "visible",
      position: "fixed",
      top: "0",
      left: "0",
      width: "100vw",
      height: "100vh",
      margin: "0",
      zIndex: "2147483000",
      pointerEvents: "none",
      filter: "none",
      animation: "none",
      backgroundImage: "none",
      backgroundColor: colorHex,
      transition: "opacity 60ms ease-in",
      opacity: String(clampNum(pct / 100, 0.35, 1, 0.95))
    });
    if (window.CSS && CSS.supports("height", "100dvh")) el.style.height = "100dvh";

    job.timers.push(setTimeout(resolve, ready));
    job.timers.push(setTimeout(() => {
      el.style.transition = "opacity 220ms ease-out";
      el.style.opacity = "0";
    }, duration));
    job.timers.push(setTimeout(() => finish(job), duration + 240));
  });
}

/* Ring light ada di elemen terpisah, jadi otomatis tetap menyala setelah boost selesai. */
export function pulseCaptureFlash(colorHex = "#ffffff", brightnessPct = 95, durationMs = 460) {
  return triggerScreenFlash(colorHex, durationMs, { brightnessPct });
}

export function isTorchSupported(track) {
  try {
    return typeof track?.getCapabilities === "function" && Boolean(track.getCapabilities().torch);
  } catch (err) {
    return false;
  }
}

export async function applyTorch(track, enable) {
  if (!isTorchSupported(track)) {
    return { ok: false, supported: false, message: "Torch tidak tersedia di kamera/browser ini." };
  }
  try {
    await track.applyConstraints({ advanced: [{ torch: Boolean(enable) }] });
    return { ok: true, supported: true, message: enable ? "Torch menyala." : "Torch mati." };
  } catch (err) {
    return { ok: false, supported: true, message: err?.message || "Gagal mengubah torch." };
  }
}
