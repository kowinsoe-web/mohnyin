import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Bot, ChevronDown, ChevronUp, ExternalLink, Newspaper, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LinkifiedText } from "@/lib/linkify";
import { readCache, useOnline, writeCache } from "@/lib/offline";
import { answerFromPhone, type KnowledgeRow } from "@/lib/local-answer";
import { fetchAiInfo, type AppBundle } from "@/lib/data";

type Item = { id: string; question: string; answer: string | null; created_at: string };
const CACHE = "ai_qa_history_v1";
const SUGGESTIONS = ["မိုးညှင်းကနေ မြစ်ကြီးနား ဘယ်ရထားတွေရှိလဲ?", "အထက်တန်း လက်မှတ်ခ ဘယ်လောက်လဲ?", "မီးသတင်း ဘာရှိလဲ?"];

const TITLE_COLORS = [
  "border-sky-300 bg-sky-50/90 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100",
  "border-emerald-300 bg-emerald-50/90 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100",
  "border-amber-300 bg-amber-50/90 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100",
  "border-violet-300 bg-violet-50/90 text-violet-900 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-100",
  "border-rose-300 bg-rose-50/90 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100",
];

/** Checks if content is purely a single Website / Facebook / TikTok URL with no extra text. */
function extractDirectLink(content: string): string | null {
  const trimmed = content.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const isUrl = /^(?:https?:\/\/|www\.|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/)[^\s<>()]+$/i.test(trimmed);
  if (!isUrl) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function AskAI() {
  const navigate = useNavigate();
  const online = useOnline();
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [bundle, setBundle] = useState<AppBundle | null>(() => readCache<AppBundle>("app-bundle"));
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const cachedBundle = readCache<AppBundle>("app-bundle");
    setBundle(cachedBundle);

    // Fetch latest AI news when online so newly added titles/links show immediately
    if (navigator.onLine) {
      void fetchAiInfo()
        .then((latest) => {
          setBundle((prev) => {
            const updated: AppBundle | null = prev
              ? { ...prev, aiInfo: latest, fetchedAt: new Date().toISOString() }
              : null;
            if (updated) writeCache("app-bundle", updated);
            return updated ?? ({ aiInfo: latest, fetchedAt: new Date().toISOString() } as AppBundle);
          });
        })
        .catch(() => { /* keep cached bundle */ });
    }

    try {
      const cached: unknown = JSON.parse(localStorage.getItem(CACHE) ?? "[]");
      if (Array.isArray(cached)) setItems(cached.filter((x) => x && typeof x.question === "string" && typeof x.id === "string"));
    } catch { /* empty local history */ }
  }, []);

  const save = (next: Item[]) => {
    setItems(next);
    try { localStorage.setItem(CACHE, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };

  const ask = (question: string) => {
    const q = question.trim().slice(0, 500);
    if (!q) return;
    const current = bundle ?? readCache<AppBundle>("app-bundle");
    save([...items, { id: crypto.randomUUID(), question: q, answer: answerFromPhone(q, current), created_at: new Date().toISOString() }]);
    setText("");
  };

  const aiNews: KnowledgeRow[] = (bundle?.aiInfo ?? []).filter((r) => r.is_visible && (r.title?.trim() || r.content?.trim()));

  const toggleNews = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void navigate({ to: "/", replace: true })} aria-label="ပင်မစာမျက်နှာသို့ ပြန်ထွက်ရန်">
            <ArrowLeft className="size-4" /> ပြန်ထွက်မည်
          </Button>
          <Bot className="size-5" />
          <h1 className="flex-1 text-lg font-bold">AI မေးရန်</h1>
          <span className="text-xs">{online ? "Online" : "Offline"}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        <p className="text-xs text-muted-foreground">
          {bundle?.fetchedAt
            ? `သိမ်းဆည်းချိန် ${new Date(bundle.fetchedAt).toLocaleString()}`
            : "ဖုန်းထဲတွင် အချက်အလက် မရှိသေးပါ။ အင်တာနက်ရချိန် ပင်မစာမျက်နှာကို ဖွင့်ပေးပါ။"}
        </p>

        {/* Admin တင်ထားသော AI သတင်းခေါင်းစဉ်များ (အရောင်ဖြင့် ပြသပြီး ထိလိုက်မှ စာသား သို့မဟုတ် လင့်ခ်ပွင့်မည်) */}
        {aiNews.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-primary">
              <Newspaper className="size-4" />
              <span>AI သတင်းနှင့် အချက်အလက်များ</span>
            </div>
            <div className="space-y-2">
              {aiNews.map((row, idx) => {
                const directUrl = extractDirectLink(row.content ?? "");
                const colorCls = TITLE_COLORS[idx % TITLE_COLORS.length];
                const displayTitle = row.title?.trim() || row.content.trim();
                const isOpen = !!openIds[row.id];

                // စာသားမပါဘဲ Website / Facebook / TikTok လင့်ခ်သာ ပါဝင်ပါက ခေါင်းစဉ်ထိလိုက်သည်နှင့် တိုက်ရိုက် ပွင့်မည်
                if (directUrl) {
                  return (
                    <a
                      key={row.id}
                      href={directUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3.5 text-left font-bold shadow-sm transition active:scale-[0.99] ${colorCls}`}
                    >
                      <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{displayTitle}</span>
                      <ExternalLink className="size-4 shrink-0 opacity-80" />
                    </a>
                  );
                }

                // စာသားပါဝင်ပါက ခေါင်းစဉ်ကို ထိလိုက်မှ စာသားနှင့် အထဲပါ လင့်ခ်များ ပွင့်လာမည်
                return (
                  <div key={row.id} className={`overflow-hidden rounded-xl border shadow-sm transition ${colorCls}`}>
                    <button
                      type="button"
                      onClick={() => toggleNews(row.id)}
                      className="flex w-full items-center justify-between gap-2 p-3.5 text-left font-bold active:opacity-80"
                    >
                      <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{displayTitle}</span>
                      {isOpen ? (
                        <ChevronUp className="size-4 shrink-0 opacity-80" />
                      ) : (
                        <ChevronDown className="size-4 shrink-0 opacity-80" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="border-t border-black/10 bg-background/95 p-3.5 text-foreground dark:border-white/10">
                        <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          <LinkifiedText text={row.content} />
                        </div>
                        {row.updated_at && (
                          <p className="mt-2 text-[11px] text-muted-foreground">
                            {new Date(row.updated_at).toLocaleDateString("my-MM")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {items.length === 0 && (
          <div className="flex flex-col gap-2">
            {SUGGESTIONS.map((s) => (
              <Button key={s} variant="outline" className="h-auto min-h-10 justify-start whitespace-normal text-left" onClick={() => ask(s)}>
                {s}
              </Button>
            ))}
          </div>
        )}

        {items.map((m) => (
          <article key={m.id} className="space-y-2 border-b border-border pb-4">
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words font-semibold text-primary">{m.question}</p>
              <Button variant="ghost" size="icon" aria-label="မေးခွန်းမှတ်တမ်း ဖျက်မည်" onClick={() => save(items.filter((x) => x.id !== m.id))}>
                <Trash2 className="size-4" />
              </Button>
            </div>
            <div className="whitespace-pre-wrap break-words text-sm">
              <LinkifiedText text={m.answer ?? answerFromPhone(m.question, bundle)} />
            </div>
            <time className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString()}</time>
          </article>
        ))}

        <form className="sticky bottom-0 flex gap-2 border-t border-border bg-background py-3" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <Input aria-label="မေးခွန်း" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="မေးခွန်း ရိုက်ထည့်ပါ…" className="min-w-0 flex-1" />
          <Button type="submit" size="icon" disabled={!text.trim()} aria-label="ပို့ရန်">
            <Send className="size-4" />
          </Button>
        </form>
      </main>
    </div>
  );
}
