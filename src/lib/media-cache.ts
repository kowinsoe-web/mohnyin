import { useEffect, useState } from "react";

/**
 * Keeps the app's photos and sound files (notifications, announcement board, audio list) on the phone,
 * so they still show and play without internet.
 */
const CACHE = "mohnyin-notification-media";
const MAX_NEW_PER_LOAD = 60;
const key = (url: string) => `/__notification-media/${encodeURIComponent(url)}`;
const hasCache = () => typeof window !== "undefined" && "caches" in window;

export async function rememberMedia(urls: (string | null | undefined)[]) {
  if (!hasCache()) return;
  let cache: Cache;
  try {
    cache = await caches.open(CACHE);
  } catch {
    return;
  }
  let added = 0;
  for (const url of new Set(urls)) {
    if (!url || added >= MAX_NEW_PER_LOAD || url.startsWith("blob:")) continue;
    try {
      if (await cache.match(key(url))) continue;
      const res = await fetch(url);
      if (res.ok) {
        await cache.put(key(url), res);
        added++;
      }
    } catch {
      /* offline or file unavailable — tried again when internet returns */
    }
  }
}

const objectUrls = new Map<string, string>();
/** Returns a phone-saved copy of the file when there is one, otherwise the online link. */
export async function savedMediaUrl(url: string): Promise<string> {
  const known = objectUrls.get(url);
  if (known) return known;
  if (!hasCache()) return url;
  try {
    const hit = await (await caches.open(CACHE)).match(key(url));
    if (!hit) return url;
    const local = URL.createObjectURL(await hit.blob());
    objectUrls.set(url, local);
    return local;
  } catch {
    return url;
  }
}

/** Saves these files on the phone now, and again whenever internet comes back. */
export function useRememberMedia(urls: (string | null | undefined)[]) {
  const list = urls.filter((u): u is string => !!u).join("\n");
  useEffect(() => {
    if (!list) return;
    const items = list.split("\n");
    const run = () => void rememberMedia(items);
    run();
    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, [list]);
}

/** Uses the phone-saved copy of a file when there is one. */
export function useSavedMediaUrl(url: string | null | undefined) {
  const [src, setSrc] = useState<string | null>(url ?? null);
  useEffect(() => {
    let alive = true;
    setSrc(url ?? null);
    if (url) void savedMediaUrl(url).then((u) => alive && setSrc(u));
    return () => {
      alive = false;
    };
  }, [url]);
  return src;
}

/** Like useSavedMediaUrl, but gives nothing until the phone copy has been looked up, so sound never starts twice. */
export function useResolvedMediaUrl(url: string | null | undefined) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setSrc(null);
    if (url) void savedMediaUrl(url).then((u) => alive && setSrc(u));
    return () => {
      alive = false;
    };
  }, [url]);
  return src;
}
