import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Flame,
  RefreshCw,
  Share2,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

export type UpdateNewsItem = {
  id: string;
  title: string;
  title_color: string;
  content: string;
  website_url: string;
  audio_url: string;
  sort_order: number;
  is_visible: boolean;
  created_at?: string;
};

const UPDATE_NEWS_CACHE_KEY = "update-news-items-v1";

const TITLE_COLOR_STYLES: Record<string, { textClass: string; badgeClass: string; borderClass: string }> = {
  fuchsia: {
    textClass: "bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 bg-clip-text text-transparent",
    badgeClass: "bg-red-500/15 text-red-700 dark:text-red-300",
    borderClass: "border-red-400/50",
  },
  emerald: {
    textClass: "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    borderClass: "border-emerald-400/50",
  },
  amber: {
    textClass: "bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 bg-clip-text text-transparent",
    badgeClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    borderClass: "border-amber-400/50",
  },
  blue: {
    textClass: "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    borderClass: "border-blue-400/50",
  },
  rainbow: {
    textClass: "bg-gradient-to-r from-rose-600 via-amber-500 to-emerald-600 bg-clip-text text-transparent",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    borderClass: "border-rose-400/50",
  },
};

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function UpdateNewsPage() {
  const goHome = useGoHome();
  const [items, setItems] = useState<UpdateNewsItem[]>(
    () => readCache<UpdateNewsItem[]>(UPDATE_NEWS_CACHE_KEY) ?? []
  );
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadNews = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase.from("update_news" as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: boolean) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: UpdateNewsItem[] | null;
              error: unknown;
            }>;
          };
        };
      })
        .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible, created_at")
        .eq("is_visible", true)
        .order("sort_order", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(data);
        writeCache(UPDATE_NEWS_CACHE_KEY, data);
      }
    } catch {
      // Keep offline cache
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const visibleItems = useMemo(() => items.filter((i) => i.is_visible), [items]);

  function openWebsite(url: string) {
    const target = normalizeExternalUrl(url);
    if (!target) {
      toast.info("Website လင့်ခ် မရှိပါ။");
      return;
    }
    window.open(target, "_blank", "noopener,noreferrer");
  }

  function handleCardClick(item: UpdateNewsItem) {
    const hasContent = Boolean(item.content?.trim());
    const hasAudio = Boolean(item.audio_url?.trim());
    const hasUrl = Boolean(item.website_url?.trim());

    if (hasUrl && !hasContent && !hasAudio) {
      openWebsite(item.website_url);
      return;
    }

    setExpandedId((prev) => (prev === item.id ? null : item.id));
  }

  async function handleCopy(item: UpdateNewsItem) {
    const text = [
      `🚨 BREAKING NEWS — ${item.title}`,
      item.content?.trim() ? `\n${item.content.trim()}` : null,
      item.website_url?.trim() ? `\n🔗 ${normalizeExternalUrl(item.website_url)}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("စာသားကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare(item: UpdateNewsItem) {
    const text = [
      `🚨 BREAKING NEWS — ${item.title}`,
      item.content?.trim() ? `\n${item.content.trim()}` : null,
      item.website_url?.trim() ? `\n🔗 ${normalizeExternalUrl(item.website_url)}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy(item);
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="sticky top-0 z-30 bg-gradient-to-r from-red-700 via-red-600 to-rose-600 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-white" />
          </Button>
          <Flame className="size-5 text-white" />
          <h1 className="flex-1 text-base font-extrabold tracking-wide text-white">BREAKING NEWS</h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="ပြန်လည်ရယူရန်"
            onClick={() => void loadNews()}
            disabled={loading}
          >
            <RefreshCw className={`size-4 text-white ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-3.5 py-5">
        <p className="text-xs font-semibold text-muted-foreground">
          ဖတ်ရှုလိုသော သတင်းခေါင်းစဉ်ကို ထိကြည့်ပါ ({mmNum(String(visibleItems.length))} ခု)။
        </p>

        {visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            လက်ရှိတွင် BREAKING NEWS မတင်ရသေးပါ။
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item, idx) => {
              const colorStyle =
                TITLE_COLOR_STYLES[item.title_color] ??
                Object.values(TITLE_COLOR_STYLES)[idx % Object.values(TITLE_COLOR_STYLES).length];
              const hasContent = Boolean(item.content?.trim());
              const hasAudio = Boolean(item.audio_url?.trim());
              const hasUrl = Boolean(item.website_url?.trim());
              const isLinkOnly = hasUrl && !hasContent && !hasAudio;
              const isExpanded = expandedId === item.id;

              return (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border-2 bg-card shadow-card transition ${colorStyle.borderClass}`}
                >
                  <button
                    type="button"
                    onClick={() => handleCardClick(item)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition active:bg-muted/40"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${colorStyle.badgeClass}`}>
                          #{mmNum(String(idx + 1))}
                        </span>
                        {hasAudio ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                            <Volume2 className="size-3" /> အသံဖိုင်ပါသည်
                          </span>
                        ) : null}
                        {isLinkOnly ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <ExternalLink className="size-3" /> လင့်ခ်ဖွင့်ရန်
                          </span>
                        ) : null}
                      </div>

                      <h2 className={`break-words text-base font-extrabold leading-snug ${colorStyle.textClass}`}>
                        {item.title}
                      </h2>
                    </div>

                    <div className="shrink-0 text-muted-foreground">
                      {isLinkOnly ? (
                        <ExternalLink className="size-5 text-emerald-600" />
                      ) : isExpanded ? (
                        <ChevronUp className="size-5" />
                      ) : (
                        <ChevronDown className="size-5" />
                      )}
                    </div>
                  </button>

                  {!isLinkOnly && isExpanded ? (
                    <div className="space-y-3 border-t border-border bg-muted/20 px-4 py-4">
                      {hasAudio ? (
                        <div className="space-y-1.5 rounded-xl border border-border bg-background p-3">
                          <p className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
                            <Volume2 className="size-4" /> အသံဖိုင် နားဆင်ရန်
                          </p>
                          <audio controls preload="none" src={item.audio_url} className="w-full" />
                        </div>
                      ) : null}

                      {hasContent ? (
                        <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                          {item.content}
                        </div>
                      ) : null}

                      {hasUrl ? (
                        <Button
                          type="button"
                          onClick={() => openWebsite(item.website_url)}
                          className="h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-sm font-extrabold text-white"
                        >
                          <ExternalLink className="size-4" /> Website / လင့်ခ်သို့ ဝင်ရောက်ကြည့်ရှုရန်
                        </Button>
                      ) : null}

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-xs font-bold"
                          onClick={() => void handleCopy(item)}
                        >
                          <Copy className="size-3.5" /> Copy ကူးမည်
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-xs font-bold"
                          onClick={() => void handleShare(item)}
                        >
                          <Share2 className="size-3.5" /> မျှဝေမည်
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
