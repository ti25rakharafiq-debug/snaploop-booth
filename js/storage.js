/**
 * SnapLoop Booth - preferensi dan riwayat offline (Layer 1).
 */
import { APP_CONFIG, LIMITS } from './config.js';
import { emit } from './events.js';

const KEYS = { theme: 'pb_theme', lang: 'pb_lang', settings: 'pb_settings' };
const THEMES = ['cute', 'minimal', 'dark', 'retro'];
const LANGS = ['id', 'en'];
const DB_NAME = 'pb_offline_db';
const DB_VERSION = 1;
const STORE = 'sessions';
const DEFAULT_MAX = 20;

const memoryPrefs = new Map();
const memorySessions = new Map();
let dbPromise = null;
let lastId = 0;

function readItem(key) {
  try {
    const value = localStorage.getItem(key);
    if (value !== null) return value;
  } catch (_) { /* diblokir */ }
  return memoryPrefs.has(key) ? memoryPrefs.get(key) : null;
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
  return {
    theme: THEMES.includes(theme) ? theme : 'cute',
    lang: LANGS.includes(lang) ? lang : 'id',
    settings: parseSettings(readItem(KEYS.settings))
  };
}

export function savePreferences(prefs) {
  if (!prefs || typeof prefs !== 'object') return loadPreferences();
  if (THEMES.includes(prefs.theme)) writeItem(KEYS.theme, prefs.theme);
  if (LANGS.includes(prefs.lang)) writeItem(KEYS.lang, prefs.lang);
  if (prefs.settings && typeof prefs.settings === 'object') {
    const merged = { ...parseSettings(readItem(KEYS.settings)), ...prefs.settings };
    try {
      writeItem(KEYS.settings, JSON.stringify(merged));
    } catch (err) {
      console.warn('[storage] settings tidak bisa disimpan', err);
    }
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
    memorySessions.delete(entry.id);
  } catch (err) {
    console.warn('[storage] riwayat disimpan sementara di memori', err);
    memorySessions.set(entry.id, entry);
    trimMemory();
    emit('toast:show', { key: 'toast.error', type: 'warn' });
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

/* id dari atribut data-* berupa string angka. */
const normalizeId = (id) =>
  typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : id;

export async function deleteSessionHistory(id) {
  const key = normalizeId(id);
  if (key === undefined || key === null) return false;
  const inMemory = memorySessions.delete(key);
  try {
    await withStore('readwrite', (store) => { store.delete(key); });
    return true;
  } catch (_) {
    return inMemory;
  }
}

export async function clearSessionHistory() {
  memorySessions.clear();
  try {
    await withStore('readwrite', (store) => { store.clear(); });
  } catch (_) {
    // Memori sudah kosong; gagal hanya jika DB memang tak bisa dipakai.
    return (await openDb()) === null;
  }
  return true;
}
