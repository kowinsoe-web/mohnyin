/** Keeps Shopping photos the phone has already shown, so they still appear without internet. */
const CACHE = "mohnyin-shopping-photos";
const MAX_NEW_PER_LOAD = 40;
const key = (path: string) => `/__shopping-photo/${encodeURIComponent(path)}`;
const hasCache = () => typeof window !== "undefined" && "caches" in window;

export async function rememberPhotos(rows: { image_path: string; image_url?: string }[]) {
  if (!hasCache()) return;
  try {
    const cache = await caches.open(CACHE);
    let added = 0;
    for (const row of rows) {
      if (!row.image_url || added >= MAX_NEW_PER_LOAD) continue;
      if (await cache.match(key(row.image_path))) continue;
      const res = await fetch(row.image_url);
      if (res.ok) { await cache.put(key(row.image_path), res); added++; }
    }
  } catch { /* best effort */ }
}

const objectUrls = new Map<string, string>();
/** Swaps expired online photo links for the copies saved on the phone. */
export async function withSavedPhotos<T extends { image_path: string; image_url?: string }>(rows: T[]): Promise<T[]> {
  if (!hasCache()) return rows.map((r) => ({ ...r, image_url: undefined }));
  try {
    const cache = await caches.open(CACHE);
    return Promise.all(rows.map(async (r) => {
      let url = objectUrls.get(r.image_path);
      if (!url) {
        const hit = await cache.match(key(r.image_path));
        if (hit) { url = URL.createObjectURL(await hit.blob()); objectUrls.set(r.image_path, url); }
      }
      return { ...r, image_url: url };
    }));
  } catch {
    return rows.map((r) => ({ ...r, image_url: undefined }));
  }
}
