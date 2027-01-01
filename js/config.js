const deepFreeze = (o) => {
  Object.values(o).forEach((v) => { if (v && typeof v === "object") deepFreeze(v); });
  return Object.freeze(o);
};

export const APP_CONFIG = deepFreeze({
  name: "SnapLoop Booth", version: "1.4.0", defaultTheme: "cute", defaultLang: "id",
  defaultLayout: "strip-1x4", defaultAspect: "3:4", defaultTimerSec: 0,
  defaultFlashColor: "#ffffff", maxUploadMB: 20, maxHistoryItems: 12,
  defaultFlashMode: "off", defaultFlashBrightness: 95, defaultFilterIntensity: 100,
  defaultTemplateSize: "medium",
  defaultTemplatePlacement: "mixed"
});

const layout = (id, slots, cols, rows, baseWidth, baseHeight, gap, paddingTop, paddingSide, paddingBottom, slotAspect, cornerRadius) => ({
  id, labelKey: `layout.${id}`, slots, cols, rows, baseWidth, baseHeight,
  gap, paddingTop, paddingSide, paddingBottom, slotAspect, cornerRadius
});

export const LAYOUT_PRESETS = deepFreeze([
  layout("single", 1, 1, 1, 1200, 1680, 0, 60, 60, 180, 3 / 4, 24),
  layout("strip-1x2", 2, 1, 2, 600, 1002, 24, 36, 36, 150, 4 / 3, 12),
  layout("strip-1x3", 3, 1, 3, 600, 1422, 24, 36, 36, 150, 4 / 3, 12),
  layout("strip-1x4", 4, 1, 4, 600, 1842, 24, 36, 36, 150, 4 / 3, 12),
  layout("grid-2x2", 4, 2, 2, 1200, 1688, 24, 48, 48, 176, 3 / 4, 20),
  layout("grid-2x3", 6, 2, 3, 1200, 1487, 24, 48, 48, 176, 4 / 3, 18),
  layout("polaroid-1", 1, 1, 1, 1000, 1200, 0, 60, 60, 260, 1, 4),
  layout("strip-3x1-wide", 3, 3, 1, 1800, 916, 24, 48, 48, 132, 3 / 4, 18)
]);

const ratio = (w, h) => ({ id: `${w}:${h}`, label: `${w}:${h}`, widthRatio: w, heightRatio: h, numeric: w / h });
export const ASPECT_RATIOS = deepFreeze([ratio(1, 1), ratio(4, 3), ratio(3, 4), ratio(9, 16), ratio(16, 9)]);

export const THEME_LIST = deepFreeze([
  { id: "cute", labelKey: "theme.cute", swatchColor: "#ff8fb8" },
  { id: "minimal", labelKey: "theme.minimal", swatchColor: "#f2f2f7" },
  { id: "dark", labelKey: "theme.dark", swatchColor: "#16161a" },
  { id: "retro", labelKey: "theme.retro", swatchColor: "#e0a043" }
]);

export const TIMER_PRESETS = deepFreeze([0, 2, 3, 5, 10]);

export const FLASH_COLORS = deepFreeze([
  { id: "white", labelKey: "flash.white", label: "Putih", value: "#ffffff" },
  { id: "warm", labelKey: "flash.warm", label: "Warm Cream", value: "#fff1d0" },
  { id: "pink", labelKey: "flash.pink", label: "Soft Pink", value: "#ffd6e7" },
  { id: "cool", labelKey: "flash.cool", label: "Cool Glow", value: "#dff4ff" },
  { id: "mint", labelKey: "flash.mint", label: "Mint Soft", value: "#dcfff0" },
  { id: "off", labelKey: "flash.off", label: "Off", value: "none" }
]);

export const FLASH_MODES = deepFreeze([
  { id: "off", labelKey: "flash.mode.off", label: "Mati" },
  { id: "capture", labelKey: "flash.mode.capture", label: "Jepret" },
  { id: "always", labelKey: "flash.mode.always", label: "Selalu" },
  { id: "auto", labelKey: "flash.mode.auto", label: "Auto" }
]);

export const PRINT_PRESETS = deepFreeze([
  { id: "2r", label: "2R", width: 709, height: 1063, dpi: 300, margin: 36 },
  { id: "4r", label: "4R", width: 1200, height: 1800, dpi: 300, margin: 36 },
  { id: "story", label: "Story IG 9:16", width: 1080, height: 1920, dpi: 72, margin: 48 },
  { id: "square", label: "Square IG 1:1", width: 1080, height: 1080, dpi: 72, margin: 48 }
]);

export const THERMAL_CONFIG = deepFreeze({
  widths: [{ id: "58mm", mm: 58, px: 384 }, { id: "80mm", mm: 80, px: 576 }],
  modes: ["floyd-steinberg", "threshold", "atkinson"],
  defaultWidth: 384,
  defaultMode: "floyd-steinberg"
});

export const LIMITS = deepFreeze({
  maxStickers: 80, maxTemplateStickers: 40, maxTexts: 35, maxDoodleStrokes: 300, undoStackMax: 30,
  minTimerSec: 0, maxTimerSec: 60
});
