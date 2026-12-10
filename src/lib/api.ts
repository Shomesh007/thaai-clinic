/**
 * Tiny client for the Cloudflare Worker backend (worker/src/index.ts).
 * Same origin by default; set VITE_API_BASE to point at another host.
 */
const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '').replace(/\/$/, '') + '/api';

export async function api<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: init.method ?? 'GET',
      credentials: 'include',
      headers: init.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new Error('Could not reach the clinic server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data && typeof data.error === 'string' && data.error) || 'Something went wrong. Please try again.');
  }
  return data as T;
}

/**
 * Online booking switch. Set VITE_BOOKING_DISABLED=true at build time to show
 * "call the clinic to book" instead (e.g. while moving data between servers).
 */
export const isBackendConfigured = import.meta.env.VITE_BOOKING_DISABLED !== 'true';
