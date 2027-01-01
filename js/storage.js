/**
 * SnapLoop Booth - preferensi dan riwayat offline (Layer 1).
 * Preferensi selalu SYNC (localStorage), aman dipakai dengan atau tanpa await.
 */
import { APP_CONFIG, LIMITS } from './config.js';
import { emit } from './events.js';

const KEYS = { theme: 'pb_theme', lang: 'pb_lang', settings: 'pb_settings' };
const THEMES = ['cute', 'minimal', 'dark', 'retro'];
const LANGS = ['id', 'en'];
const DB_NAME = 'pb_offline_db';
const DB_VERSION = 1;
const STORE = 'sessions';
const FALLBACK_KEY = 'pb_history_fallback';
const FALLBACK_MAX = 3;
const DEFAULT_MAX = 20;

const memoryPrefs = new Map();
const memorySessions = new Map();
let dbPromise = null;
let lastId = 0;

function readItem(key) {
  // Nilai di memori lebih baru: hanya terisi bila penulisan terakhir gagal.
  if (memoryPrefs.has(key)) return memoryPrefs.get(key);
  try {
    return localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}

function writeItem(key, value) {
  try {
    localStorage.setItem(key, value);
    memoryPrefs.delete(key);
  } catch (_) {
    memoryPrefs.set(key, value);
  }
}

function parseSettings(raw) {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (_) {
    return {};
  }
}

export function loadPreferences() {
  const theme = readItem(KEYS.theme);
  const lang = readItem(KEYS.lang);
  const settings = parseSettings(readItem(KEYS.settings));
  return {
    ...settings, // layoutId, aspect, audio, dll. dibaca app.js di level atas
    theme: THEMES.includes(theme) ? theme : 'cute',
    lang: LANGS.includes(lang) ? lang : 'id',
    settings
  };
}

export function savePreferences(prefs) {
  if (!prefs || typeof prefs !== 'object') return loadPreferences();
  const { theme, lang, settings, ...extra } = prefs;
  if (THEMES.includes(theme)) writeItem(KEYS.theme, theme);
  if (LANGS.includes(lang)) writeItem(KEYS.lang, lang);
  const merged = {
    ...parseSettings(readItem(KEYS.settings)),
    ...(settings && typeof settings === 'object' ? settings : {}),
    ...extra
  };
  try {
    writeItem(KEYS.settings, JSON.stringify(merged));
  } catch (err) {
    console.warn('[storage] settings tidak bisa disimpan', err);
  }
  return loadPreferences();
}

function maxItems() {
  const value = Number(
    APP_CONFIG?.maxHistoryItems ?? LIMITS?.maxHistoryItems ?? DEFAULT_MAX);
  return Number.isFinite(value) && value >= 1 ? Math.floor(value) : DEFAULT_MAX;
}

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return dbPromise;
}

/* Jalankan operasi dalam satu transaksi; selesai setelah commit. */
async function withStore(mode, work) {
  const db = await openDb();
  if (!db) throw new Error('IndexedDB tidak tersedia');
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
    try {
      work(tx.objectStore(STORE), (value) => { result = value; });
    } catch (err) {
      try { tx.abort(); } catch (_) { /* sudah batal */ }
      reject(err);
    }
  });
}

const newestFirst = (a, b) =>
  (b.createdAt - a.createdAt) || (Number(b.id) - Number(a.id));

/* Cadangan ringan di localStorage; kurangi isinya bila kuota penuh. */
function persistFallback() {
  let rows = [...memorySessions.values()].sort(newestFirst).slice(0, FALLBACK_MAX);
  try {
    while (rows.length) {
      try {
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(rows));
        return;
      } catch (_) {
        rows = rows.slice(0, -1);
      }
    }
    localStorage.removeItem(FALLBACK_KEY);
  } catch (_) { /* cukup di memori */ }
}

try {
  const rows = JSON.parse(localStorage.getItem(FALLBACK_KEY) || '[]');
  rows.forEach((row) => { if (row && row.id !== undefined) memorySessions.set(row.id, row); });
} catch (_) { /* abaikan data rusak / diblokir */ }

function trimMemory() {
  [...memorySessions.values()]
    .sort(newestFirst)
    .slice(maxItems())
    .forEach((item) => memorySessions.delete(item.id));
}

export async function saveSessionHistory(record) {
  const now = Date.now();
  lastId = Math.max(now, lastId + 1);
  const entry = { ...record };
  entry.id = entry.id ?? lastId;
  entry.createdAt = entry.createdAt ?? now;
  entry.image = entry.image ?? entry.thumbnail;
  try {
    await withStore('readwrite', (store) => {
      store.put(entry);
      const all = store.getAll();
      all.onsuccess = () => {
        all.result.sort(newestFirst)
          .slice(maxItems())
          .forEach((old) => store.delete(old.id));
      };
    });
    if (memorySessions.delete(entry.id)) persistFallback();
  } catch (err) {
    console.warn('[storage] riwayat disimpan di cadangan', err);
    memorySessions.set(entry.id, entry);
    trimMemory();
    persistFallback();
    emit('toast:show', { message: 'Riwayat disimpan sementara / History saved temporarily', type: 'info' });
  }
  return entry;
}

export async function listSessionHistory() {
  const merged = new Map();
  try {
    const rows = await withStore('readonly', (store, done) => {
      const request = store.getAll();
      request.onsuccess = () => done(request.result);
    });
    rows.forEach((row) => merged.set(row.id, row));
  } catch (_) { /* pakai memori */ }
  memorySessions.forEach((value, key) => merged.set(key, value));
  return [...merged.values()].sort(newestFirst).slice(0, maxItems());
}

/* id bisa tersimpan sebagai string (app.js) atau angka: hapus dua bentuknya. */
const idForms = (id) => {
  if (typeof id === 'number') return [id, String(id)];
  if (typeof id === 'string' && /^\d+$/.test(id)) return [id, Number(id)];
  return [id];
};

export async function deleteSessionHistory(id) {
  if (id === undefined || id === null || id === '') return false;
  const keys = idForms(id);
  const inMemory = keys.map((key) => memorySessions.delete(key)).includes(true);
  if (inMemory) persistFallback();
  try {
    await withStore('readwrite', (store) => { keys.forEach((key) => store.delete(key)); });
    return true;
  } catch (_) {
    return inMemory;
  }
}

export async function clearSessionHistory() {
  memorySessions.clear();
  persistFallback();
  try {
    await withStore('readwrite', (store) => { store.clear(); });
  } catch (_) {
    // Memori sudah kosong; gagal hanya jika DB memang tak bisa dipakai.
    return (await openDb()) === null;
  }
  return true;
}
