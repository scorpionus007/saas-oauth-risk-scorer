/** Client-side per-app alert suppresslist stored in localStorage.
 *  Separate from the hardcoded approved-allowlist.json — lets users suppress
 *  noisy alerts from the UI without redeploying.
 */

const STORAGE_KEY = "oauth_suppressed_apps";

export function suppressKey(appName: string, platform: string): string {
  return `${appName.toLowerCase()}::${platform}`;
}

export function getSuppressedApps(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveSuppressedApps(set: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // storage quota — ignore
  }
}

export function addSuppressed(appName: string, platform: string): void {
  const set = getSuppressedApps();
  set.add(suppressKey(appName, platform));
  saveSuppressedApps(set);
}

export function removeSuppressed(appName: string, platform: string): void {
  const set = getSuppressedApps();
  set.delete(suppressKey(appName, platform));
  saveSuppressedApps(set);
}

export function isLocallySuppressed(appName: string, platform: string): boolean {
  return getSuppressedApps().has(suppressKey(appName, platform));
}
