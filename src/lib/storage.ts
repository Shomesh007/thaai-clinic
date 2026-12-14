import { DEMO_IDS } from '../mockData';

/**
 * Reads a list saved in localStorage. Falls back to `fallback` when nothing is
 * saved, storage is blocked (some private modes) or the value is corrupted, so
 * one bad value can't leave the app on a blank screen. Demo entries that older
 * versions of the site seeded are dropped.
 */
export function loadList<T extends { id: string }>(key: string, fallback: T[]): T[] {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return fallback;
    return parsed.filter(
      (item): item is T => !!item && typeof item === 'object' && typeof item.id === 'string' && !DEMO_IDS.has(item.id),
    );
  } catch {
    return fallback;
  }
}

/** Saves a value to localStorage, ignoring blocked or full storage. */
export function saveValue(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Nothing to do: the app keeps working for this visit without saving.
  }
}

/** Reads a plain string from localStorage, or null if unavailable. */
export function loadValue(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
