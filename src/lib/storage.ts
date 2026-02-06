// Offline-first persistence with localStorage

const STORAGE_KEY = 'smart-timetable-v1';

export function loadState(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveState(json: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, json);
  } catch (e) {
    console.warn('Failed to save state', e);
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}
