/*
 * Flash layar + torch hardware. Layer 0.
 * Catatan: browser TIDAK bisa menaikkan kecerahan layar melewati setelan hardware/OS.
 * Yang dilakukan di sini hanya menampilkan warna seterang mungkin di layer browser.
 */
let active = null;

export function getFlashOverlayElement() {
  if (typeof document === "undefined") return null;
  return document.getElementById("flash-overlay");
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

export function triggerScreenFlash(colorHex, durationMs = 350) {
  const el = getFlashOverlayElement();
  if (!el || !colorHex || colorHex === "none" || colorHex === "off") return Promise.resolve();
  if (active) finish(active);

  const duration = Math.min(3000, Math.max(120, Number(durationMs) || 350));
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
      transition: "none",
      opacity: "1",
      backgroundColor: colorHex,
      backgroundImage:
        "radial-gradient(circle at 50% 45%, #ffffff 0%, rgba(255,255,255,0.85) 22%, rgba(255,255,255,0) 70%)"
    });
    if (window.CSS && CSS.supports("height", "100dvh")) el.style.height = "100dvh";

    /* Promise selesai saat layar masih terang penuh (kamera sempat menyesuaikan eksposur). */
    job.timers.push(setTimeout(resolve, Math.round(duration * 0.75)));
    job.timers.push(setTimeout(() => {
      el.style.transition = "opacity 220ms ease-out";
      el.style.opacity = "0";
    }, duration));
    job.timers.push(setTimeout(() => finish(job), duration + 240));
  });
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
