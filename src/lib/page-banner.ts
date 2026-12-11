import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { readCache, writeCache } from "@/lib/offline";
import { normalizeBanner, type PageBannerData } from "@/lib/page-banner-rules";

const CACHE = "page-banner";

export async function fetchPageBanner(): Promise<PageBannerData> {
  const { data, error } = await supabase.from("page_banner").select("text,style,is_visible,audios").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  return normalizeBanner(data);
}

/** Admin only — the database refuses everyone else. */
export async function savePageBanner(b: PageBannerData) {
  const values = { id: 1, text: b.text, style: b.style, is_visible: b.is_visible, audios: b.audios, updated_at: new Date().toISOString() };
  const { error } = await supabase.from("page_banner").upsert(values);
  if (error) throw new Error(error.message);
  writeCache(CACHE, b);
}

/** Last saved copy right away (works offline), refreshed whenever internet is available. */
export function usePageBanner() {
  const [banner, setBanner] = useState<PageBannerData>(() => normalizeBanner(readCache<PageBannerData>(CACHE)));
  const load = useCallback(async () => {
    try {
      const fresh = await fetchPageBanner();
      setBanner(fresh);
      writeCache(CACHE, fresh);
    } catch {
      /* offline — keep the saved copy */
    }
  }, []);
  useEffect(() => {
    void load();
    window.addEventListener("online", load);
    return () => window.removeEventListener("online", load);
  }, [load]);
  return banner;
}
