/**
 * Published web address used by the Android (Capacitor) build, which has no
 * server of its own. Update this after publishing the migrated app.
 */
export const PUBLISHED_ORIGIN = "https://port-to-possibility.lovable.app";

/** Returns "" on the web (same-origin API routes) and the published origin inside the native app. */
export function apiOrigin(): string {
  if (typeof window === "undefined") return "";
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  const native = Boolean(cap?.isNativePlatform?.()) || window.location.protocol === "capacitor:" || window.location.protocol === "file:";
  return native ? PUBLISHED_ORIGIN : "";
}
