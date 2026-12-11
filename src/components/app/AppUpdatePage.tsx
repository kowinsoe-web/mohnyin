import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, RefreshCw, Rocket, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";

export type AppUpdateLinkItem = {
  id: string;
  title: string;
  url: string;
  sort_order: number;
  is_active: boolean;
};

const UPDATE_LINKS_CACHE_KEY = "app-update-links-v1";

const CARD_GRADIENTS = [
  "from-fuchsia-600 via-purple-600 to-indigo-600",
  "from-rose-500 via-orange-500 to-amber-500",
  "from-emerald-600 via-teal-500 to-cyan-500",
  "from-blue-600 via-indigo-500 to-violet-600",
];

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function AppUpdatePage() {
  const goHome = useGoHome();
  const [items, setItems] = useState<AppUpdateLinkItem[]>(
    () => readCache<AppUpdateLinkItem[]>(UPDATE_LINKS_CACHE_KEY) ?? []
  );
  const [loading, setLoading] = useState(false);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase.from("app_update_links" as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: boolean) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: AppUpdateLinkItem[] | null;
              error: unknown;
            }>;
          };
        };
      })
        .select("id, title, url, sort_order, is_active")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(data);
        writeCache(UPDATE_LINKS_CACHE_KEY, data);
      }
    } catch {
      // Keep offline cached items
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  function handleOpenLink(url: string) {
    const target = normalizeExternalUrl(url);
    if (!target) {
      toast.info("လင့်ခ် မထည့်သွင်းရသေးပါ။");
      return;
    }
    window.open(target, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Rocket className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">
            ဗားရှင်းအသစ်ရယူပါ
          </h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="ပြန်လည်ရယူရန်"
            onClick={() => void loadLinks()}
            disabled={loading}
          >
            <RefreshCw className={`size-4 text-primary-foreground ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Colorful Title Banner */}
        <section className="rounded-2xl border border-fuchsia-300/60 bg-gradient-to-br from-fuchsia-500/15 via-amber-500/10 to-cyan-500/15 p-5 text-center shadow-card">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 text-white shadow">
            <Sparkles className="size-6" />
          </div>
          <h2 className="bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-600 bg-clip-text text-xl font-extrabold text-transparent">
            ဗားရှင်းအသစ် ရယူရန်
          </h2>
          <p className="mt-1.5 text-xs font-semibold text-muted-foreground">
            အောက်ပါ စာသားကို ထိလိုက်ရုံဖြင့် ဗားရှင်းအသစ် ဒေါင်းလုဒ်စာမျက်နှာသို့ တိုက်ရိုက် ရောက်ရှိပါမည်။
          </p>
        </section>

        {/* Text-Only Tappable Colorful Cards (URL hidden, opens website on tap) */}
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            လက်ရှိတွင် ဗားရှင်းအသစ် လင့်ခ် မတင်ရသေးပါ။
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((item, idx) => {
              const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenLink(item.url)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-2xl bg-gradient-to-r ${grad} px-5 py-4 text-left text-white shadow-card transition active:scale-[0.98] hover:opacity-95`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                      <Rocket className="size-5" />
                    </span>
                    <span className="break-words text-base font-extrabold leading-snug drop-shadow-sm">
                      {item.title}
                    </span>
                  </div>
                  <ExternalLink className="size-5 shrink-0 opacity-90 transition-transform group-hover:translate-x-0.5" />
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
