export const STORAGE_KEY = 'frameforge_studio_v1';
export const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024; // ~5 MB standard browser quota

export function loadStudioState(fallbackFactory) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallbackFactory();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.projects)) {
      return fallbackFactory();
    }
    return parsed;
  } catch (err) {
    console.warn('FRAMEFORGE: LocalStorage unavailable or corrupted, using sample state.', err);
    return fallbackFactory();
  }
}

export function saveStudioState(state) {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, bytes: serialized.length * 2 };
  } catch (err) {
    console.error('FRAMEFORGE: Failed to save state to LocalStorage:', err);
    return { ok: false, error: err?.message || 'Storage quota exceeded' };
  }
}

export function clearStudioState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function getStorageStats(state) {
  try {
    const raw = JSON.stringify(state);
    const usedBytes = new Blob([raw]).size;
    const pct = Math.min(100, Math.round((usedBytes / STORAGE_LIMIT_BYTES) * 100));
    return {
      usedBytes,
      usedKB: (usedBytes / 1024).toFixed(1),
      usedMB: (usedBytes / (1024 * 1024)).toFixed(2),
      limitMB: (STORAGE_LIMIT_BYTES / (1024 * 1024)).toFixed(0),
      pct,
    };
  } catch {
    return { usedBytes: 0, usedKB: '0.0', usedMB: '0.00', limitMB: '5', pct: 0 };
  }
}

export function compressImageFile(file, maxWidth = 720, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode image.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function validateBackupPayload(data) {
  if (!data || typeof data !== 'object') return false;
  const requiredArrays = [
    'projects',
    'scenes',
    'storyboardBoards',
    'storyboardFrames',
    'shots',
    'crew',
    'calendarEvents',
    'expenses',
    'callSheets',
    'assets',
  ];
  return requiredArrays.every((key) => Array.isArray(data[key]));
}
