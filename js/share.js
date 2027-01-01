import { emit } from './events.js';

export function canNativeShareFiles() {
  if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) return false;
  try {
    const probe = new File(['x'], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch (error) {
    return false;
  }
}

export async function shareResultBlob(blob, filename, meta = {}) {
  if (!blob) return { ok: false, reason: 'INVALID_BLOB' };
  if (!navigator.share || !navigator.canShare) return { ok: false, reason: 'FALLBACK_DOWNLOAD' };
  try {
    const name = filename || 'snaploop-booth.png';
    const file = new File([blob], name, { type: blob.type });
    let shareable = false;
    try {
      shareable = navigator.canShare({ files: [file] });
    } catch (error) {
      shareable = false;
    }
    if (!shareable) return { ok: false, reason: 'FALLBACK_DOWNLOAD' };
    await navigator.share({
      files: [file],
      title: meta.title || 'SnapLoop Booth',
      text: meta.text || ''
    });
    emit('export:done', { filename: name, type: blob.type, size: blob.size, shared: true });
    return { ok: true };
  } catch (error) {
    if (error && error.name === 'AbortError') return { ok: true, aborted: true, reason: 'ABORTED' };
    if (error && error.name === 'InvalidStateError') return { ok: true, busy: true, reason: 'BUSY' };
    return { ok: false, reason: 'FALLBACK_DOWNLOAD' };
  }
}

export async function copySummaryCaption(text) {
  const value = String(text ?? '');
  if (!value) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch (error) {
    // Lanjut ke execCommand di bawah.
  }
  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(area);
  try {
    area.focus();
    area.select();
    area.setSelectionRange(0, value.length);
    return document.execCommand('copy');
  } catch (error) {
    return false;
  } finally {
    area.remove();
  }
}
