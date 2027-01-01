import { APP_CONFIG, LAYOUT_PRESETS, ASPECT_RATIOS, THEME_LIST, THERMAL_CONFIG, LIMITS } from "./config.js";
import { on, emit } from "./events.js";

const HISTORY_KEYS = ["overlays", "doodleStrokes", "frameId", "frameColor", "filterId", "filterAdjustments", "layoutId", "filterIntensity"];
const COALESCE_MS = 500;

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const key of Object.keys(value)) out[key] = clone(value[key]);
    return out;
  }
  return value;
}

function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => k in b && equal(a[k], b[k]));
}

const state = {
  theme: APP_CONFIG.defaultTheme, lang: APP_CONFIG.defaultLang, screen: "landing",
  layoutId: APP_CONFIG.defaultLayout, frameId: "none", frameColor: "",
  customFrameDataUrl: null, customFrameName: "", filterId: "normal", filterAdjustments: {},
  aspectId: APP_CONFIG.defaultAspect, timerSec: APP_CONFIG.defaultTimerSec,
  burstMode: false, mirror: true, flashColor: APP_CONFIG.defaultFlashColor,
  audioEnabled: true, flashMode: APP_CONFIG.defaultFlashMode,
  flashBrightness: APP_CONFIG.defaultFlashBrightness,
  filterIntensity: APP_CONFIG.defaultFilterIntensity, ringLightOn: false, liveVideoEnabled: false, activeDeviceId: null, facingMode: "user",
  selectedSlotIndex: 0, overlays: [], doodleStrokes: [], selectedOverlayId: null,
  watermarkText: APP_CONFIG.name, showDateStamp: true, jpgQuality: 0.92,
  thermalWidth: THERMAL_CONFIG.defaultWidth, thermalMode: THERMAL_CONFIG.defaultMode,
  lastLiveVideoBlobUrl: null
};

let photos = [];
let undoStack = [];
let redoStack = [];
let lastTag = null;
let lastTime = 0;
let idCounter = 0;

const slotCount = () => LAYOUT_PRESETS.find((l) => l.id === state.layoutId).slots;
const snapshot = () => clone(Object.fromEntries(HISTORY_KEYS.map((k) => [k, state[k]])));
const differs = (snap) => HISTORY_KEYS.some((k) => !equal(snap[k], state[k]));
const copySlot = (s) => (s ? { ...s, ...(s.liveFrames ? { liveFrames: s.liveFrames.slice() } : {}) } : null);

export function getSlots() {
  return Array.from({ length: slotCount() }, (_, i) => copySlot(photos[i]));
}

export function getState() {
  const out = {};
  for (const key of Object.keys(state)) out[key] = clone(state[key]);
  out.slots = getSlots();
  out.aspectRatio = out.aspectId;
  out.adjustments = out.filterAdjustments;
  out.selectedSlot = out.selectedSlotIndex;
  return out;
}

function notify(keys) {
  emit("state:changed", { state: getState(), keys });
  if (keys.includes("theme")) emit("theme:changed", state.theme);
  if (keys.includes("lang")) emit("lang:changed", state.lang);
  if (keys.some((k) => HISTORY_KEYS.includes(k))) emit("editor:dirty", { keys });
}

function record() {
  const snap = snapshot();
  if (undoStack.length && equal(undoStack[undoStack.length - 1], snap)) return;
  undoStack.push(snap);
  if (undoStack.length > LIMITS.undoStackMax) undoStack.shift();
}

// Perubahan beruntun dengan tag sama (drag, slider) digabung jadi satu langkah undo.
function beforeMutation(tag) {
  const now = Date.now();
  if (!tag || tag !== lastTag || now - lastTime > COALESCE_MS) record();
  lastTag = tag;
  lastTime = now;
  redoStack = [];
}

export function pushHistory() {
  lastTag = null;
  record();
}

const oneOf = (list) => (v) => (list.includes(v) ? v : undefined);
const text = (v) => (typeof v === "string" ? v : undefined);
const optionalText = (v) => (v === null || typeof v === "string" ? v : undefined);
const bool = (v) => (typeof v === "boolean" ? v : undefined);
const clamp = (v, min, max) => (v === "" || v === null || !Number.isFinite(Number(v)) ? undefined : Math.min(max, Math.max(min, Number(v))));

const sanitize = {
  theme: oneOf(THEME_LIST.map((t) => t.id)),
  lang: oneOf(["id", "en"]),
  screen: oneOf(["landing", "booth", "editor"]),
  layoutId: oneOf(LAYOUT_PRESETS.map((l) => l.id)),
  aspectId: oneOf(ASPECT_RATIOS.map((a) => a.id)),
  facingMode: oneOf(["user", "environment"]),
  thermalMode: oneOf(THERMAL_CONFIG.modes),
  thermalWidth: (v) => {
    const found = THERMAL_CONFIG.widths.find((w) => w.id === v || w.px === Number(v));
    return found ? found.px : undefined;
  },
  timerSec: (v) => {
    const n = clamp(v, LIMITS.minTimerSec, LIMITS.maxTimerSec);
    return n === undefined ? undefined : Math.round(n);
  },
  jpgQuality: (v) => clamp(v, 0.1, 1),
  flashMode: oneOf(["off", "capture", "always", "auto"]),
  flashBrightness: (v) => clamp(v, 40, 100),
  filterIntensity: (v) => clamp(v, 0, 100),
  ringLightOn: bool,
  flashColor: (v) => (v === "none" || /^#[0-9a-f]{6}$/i.test(v) ? v : undefined),
  frameId: text, frameColor: text, filterId: text, customFrameName: text, watermarkText: text,
  customFrameDataUrl: optionalText, activeDeviceId: optionalText,
  selectedOverlayId: optionalText, lastLiveVideoBlobUrl: optionalText,
  burstMode: bool, mirror: bool, audioEnabled: bool, liveVideoEnabled: bool, showDateStamp: bool,
  filterAdjustments: (v) => {
    if (!v || typeof v !== "object") return undefined;
    return Object.keys(v).length ? { ...state.filterAdjustments, ...v } : {};
  },
  overlays: (v) => (Array.isArray(v) ? clone(v) : undefined),
  doodleStrokes: (v) => (Array.isArray(v) ? clone(v.slice(0, LIMITS.maxDoodleStrokes)) : undefined),
  selectedSlotIndex: (v) => {
    const n = clamp(v, 0, 7);
    return n === undefined ? undefined : Math.round(n);
  }
};

function revokeBlob(url) {
  if (url && url.startsWith("blob:")) URL.revokeObjectURL(url);
}

export function setState(partial) {
  if (!partial || typeof partial !== "object") return getState();
  const changes = {};
  const ALIASES = { aspectRatio: "aspectId", adjustments: "filterAdjustments", selectedSlot: "selectedSlotIndex" };
  const input = {};
  for (const [key, raw] of Object.entries(partial)) input[ALIASES[key] || key] = raw;
  for (const [key, raw] of Object.entries(input)) {
    if (!Object.prototype.hasOwnProperty.call(sanitize, key)) continue;
    const value = sanitize[key](raw);
    if (value !== undefined && !equal(value, state[key])) changes[key] = value;
  }
  const keys = Object.keys(changes);
  if (Array.isArray(partial.slots)) {
    photos = partial.slots.map(copySlot);
    keys.push("slots");
  }
  if (!keys.length) return getState();

  const tracked = keys.filter((k) => HISTORY_KEYS.includes(k));
  if (tracked.length) {
    let tag = null;
    if (tracked.length === 1 && tracked[0] === "filterAdjustments") tag = `adjust:${Object.keys(input.filterAdjustments).join()}`;
    if (tracked.length === 1 && tracked[0] === "doodleStrokes") tag = `doodle:${changes.doodleStrokes.length}`;
    if (tracked.length === 1 && tracked[0] === "frameColor") tag = "frameColor";
    if (tracked.length === 1 && tracked[0] === "filterIntensity") tag = "filterIntensity";
    beforeMutation(tag);
  }
  if ("lastLiveVideoBlobUrl" in changes) revokeBlob(state.lastLiveVideoBlobUrl);
  Object.assign(state, changes);
  if (state.selectedSlotIndex >= slotCount()) state.selectedSlotIndex = slotCount() - 1;
  notify(keys);
  return getState();
}

const validIndex = (i) => Number.isInteger(i) && i >= 0 && i < slotCount();

export function setSlotPhoto(index, dataUrl, meta = {}) {
  if (!validIndex(index) || typeof dataUrl !== "string" || !dataUrl) return false;
  const mime = meta.mime || (/^data:([^;,]+)/.exec(dataUrl) || [])[1] || "image/jpeg";
  photos[index] = copySlot({
    dataUrl, mime,
    source: meta.source || "camera",
    takenAt: meta.takenAt || Date.now(),
    width: meta.width || 0,
    height: meta.height || 0,
    ...(Array.isArray(meta.liveFrames) ? { liveFrames: meta.liveFrames } : {})
  });
  notify(["slots"]);
  return true;
}

export function removeSlotPhoto(index) {
  if (!validIndex(index) || !photos[index]) return false;
  photos[index] = null;
  notify(["slots"]);
  return true;
}

export function addOverlay(overlay) {
  if (!overlay || typeof overlay !== "object") return null;
  const max = overlay.type === "sticker" ? LIMITS.maxStickers : overlay.type === "text" ? LIMITS.maxTexts : Infinity;
  if (state.overlays.filter((o) => o.type === overlay.type).length >= max) return null;
  const item = clone({ ...overlay });
  if (!item.id || state.overlays.some((o) => o.id === item.id)) item.id = `ov-${Date.now().toString(36)}-${++idCounter}`;
  beforeMutation(null);
  state.overlays = [...state.overlays, item];
  state.selectedOverlayId = item.id;
  notify(["overlays", "selectedOverlayId"]);
  return clone(item);
}

export function updateOverlay(id, patch) {
  const current = state.overlays.find((o) => o.id === id);
  if (!current || !patch) return null;
  const next = clone({ ...current, ...patch, id });
  if (equal(current, next)) return next;
  beforeMutation(`update:${id}:${Object.keys(patch).sort().join()}`);
  state.overlays = state.overlays.map((o) => (o.id === id ? next : o));
  notify(["overlays"]);
  return clone(next);
}

export function removeOverlay(id) {
  if (!state.overlays.some((o) => o.id === id)) return false;
  beforeMutation(null);
  state.overlays = state.overlays.filter((o) => o.id !== id);
  if (state.selectedOverlayId === id) state.selectedOverlayId = null;
  notify(["overlays"]);
  return true;
}

export function canUndo() {
  return undoStack.some(differs);
}

export function canRedo() {
  return redoStack.some(differs);
}

function travel(from, to) {
  lastTag = null;
  while (from.length) {
    const snap = from.pop();
    if (!differs(snap)) continue;
    to.push(snapshot());
    Object.assign(state, snap);
    if (!state.overlays.some((o) => o.id === state.selectedOverlayId)) state.selectedOverlayId = null;
    if (state.selectedSlotIndex >= slotCount()) state.selectedSlotIndex = slotCount() - 1;
    notify([...HISTORY_KEYS]);
    return true;
  }
  return false;
}

export function undo() {
  return travel(undoStack, redoStack);
}

export function redo() {
  return travel(redoStack, undoStack);
}

export function resetSession() {
  revokeBlob(state.lastLiveVideoBlobUrl);
  photos = [];
  undoStack = [];
  redoStack = [];
  lastTag = null;
  Object.assign(state, {
    overlays: [], doodleStrokes: [], selectedOverlayId: null, frameColor: "",
    selectedSlotIndex: 0, lastLiveVideoBlobUrl: null
  });
  notify(["slots", "frameColor", "overlays", "doodleStrokes", "selectedOverlayId", "selectedSlotIndex", "lastLiveVideoBlobUrl"]);
}

export function subscribe(listener) {
  if (typeof listener !== "function") return () => {};
  let depth = 0;
  return on("state:changed", ({ state: snap, keys }) => {
    if (depth > 3) return; // cegah rekursi tak berujung
    depth += 1;
    try { listener(snap, keys); } finally { depth -= 1; }
  });
}
