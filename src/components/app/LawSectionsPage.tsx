import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Copy,
  MessageSquare,
  RefreshCw,
  Scale,
  Search,
  Send,
  Share2,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

export type LawSectionItem = {
  id: string;
  section_no: string;
  title: string;
  content: string;
  sort_order: number;
  is_active: boolean;
};

export type LawCommentItem = {
  id: string;
  law_section_id: string;
  author_name: string;
  comment_text: string;
  created_at: string;
};

const LAW_CACHE_KEY = "law-sections-cache-v1";
const AUTHOR_NAME_CACHE_KEY = "law-comment-author-name-v1";

function formatCommentTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${mmNum(`${y}-${m}-${day}`)} · ${mmNum(`${hh}:${mm}`)}`;
  } catch {
    return "";
  }
}

export function LawSectionsPage() {
  const goHome = useGoHome();
  const [items, setItems] = useState<LawSectionItem[]>(
    () => readCache<LawSectionItem[]>(LAW_CACHE_KEY) ?? []
  );
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Comments states for currently opened law section
  const [comments, setComments] = useState<LawCommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [authorName, setAuthorName] = useState<string>(
    () => readCache<string>(AUTHOR_NAME_CACHE_KEY) ?? ""
  );
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const loadLaws = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase.from("law_sections" as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: boolean) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: LawSectionItem[] | null;
              error: unknown;
            }>;
          };
        };
      })
        .select("id, section_no, title, content, sort_order, is_active")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(data);
        writeCache(LAW_CACHE_KEY, data);
      }
    } catch {
      // Keep offline cached items
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLaws();
  }, [loadLaws]);

  const loadComments = useCallback(async (lawSectionId: string) => {
    setLoadingComments(true);
    try {
      const { data, error } = await (supabase.from("law_section_comments" as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: LawCommentItem[] | null;
              error: unknown;
            }>;
          };
        };
      })
        .select("id, law_section_id, author_name, comment_text, created_at")
        .eq("law_section_id", lawSectionId)
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        setComments(data);
      } else {
        setComments([]);
      }
    } catch {
      setComments([]);
    } finally {
      setLoadingComments(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setComments([]);
      return;
    }
    void loadComments(selectedId);
  }, [selectedId, loadComments]);

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;

    const cleanComment = commentText.trim();
    if (!cleanComment) {
      toast.info("Comment စာသား ရိုက်ထည့်ပါ။");
      return;
    }

    const cleanAuthor = authorName.trim() || "အမည်မဖော်လိုသူ";
    if (authorName.trim()) {
      writeCache(AUTHOR_NAME_CACHE_KEY, authorName.trim());
    }

    setSubmittingComment(true);
    try {
      const { error } = await (supabase.from("law_section_comments" as never) as unknown as {
        insert: (row: Record<string, unknown>) => Promise<{ error: { message?: string } | null }>;
      }).insert({
        law_section_id: selectedId,
        author_name: cleanAuthor,
        comment_text: cleanComment,
      });

      if (error) {
        toast.error("Comment တင်မရပါ (အင်တာနက် စစ်ဆေးပါ)။");
        return;
      }

      setCommentText("");
      toast.success("Comment တင်ပြီးပါပြီ။");
      await loadComments(selectedId);
    } finally {
      setSubmittingComment(false);
    }
  }

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.section_no.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId]
  );

  function buildShareText(item: LawSectionItem) {
    return [
      `⚖️ ဥပဒေရေးရာ — ${item.section_no}`,
      item.title ? `ခေါင်းစဉ်: ${item.title}` : null,
      "",
      item.content,
    ]
      .filter((v) => v !== null)
      .join("\n");
  }

  async function handleCopy(item: LawSectionItem) {
    try {
      await navigator.clipboard.writeText(buildShareText(item));
      toast.success("ပုဒ်မအကြောင်းအရာကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare(item: LawSectionItem) {
    const text = buildShareText(item);
    if (navigator.share) {
      try {
        await navigator.share({ title: `⚖️ ${item.section_no}`, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy(item);
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Scale className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">ဥပဒေရေးရာ</h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="ပြန်လည်ရယူရန်"
            onClick={() => void loadLaws()}
            disabled={loading}
          >
            <RefreshCw className={`size-4 text-primary-foreground ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-3.5 py-5">
        <PageBanner />

        {/* Search Bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ပုဒ်မနံပါတ် သို့မဟုတ် အကြောင်းအရာ ရှာဖွေရန်..."
            className="h-11 rounded-2xl bg-card pl-10 pr-9 text-sm font-semibold shadow-sm"
          />
          {searchQuery ? (
            <button
              type="button"
              aria-label="ရှင်းလင်းမည်"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>

        {/* Instruction Hint */}
        <p className="text-xs font-semibold text-muted-foreground">
          ဖတ်ရှုလိုသော ပုဒ်မနံပါတ်ကို ထိကြည့်ပါက အကြောင်းအရာ အပြည့်အစုံ ပေါ်လာပါမည် ({mmNum(String(filteredItems.length))} ခု)။
        </p>

        {/* 2-Column / 3-Column Grid of Section Numbers */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {items.length === 0
              ? "လက်ရှိတွင် ဥပဒေပုဒ်မများ မထည့်သွင်းရသေးပါ။"
              : "ရှာဖွေသော ပုဒ်မ မတွေ့ပါ။"}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {filteredItems.map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(isSelected ? null : item.id)}
                  className={`flex min-h-[68px] flex-col items-center justify-center rounded-2xl border px-2.5 py-3 text-center shadow-card transition active:scale-[0.98] ${
                    isSelected
                      ? "border-amber-500 bg-gradient-to-br from-amber-600 to-yellow-600 text-white ring-2 ring-amber-400/50"
                      : "border-border bg-card text-foreground hover:border-amber-500/50"
                  }`}
                >
                  <span className="text-sm font-extrabold leading-snug">{item.section_no}</span>
                  {item.title ? (
                    <span
                      className={`mt-1 line-clamp-1 w-full text-[11px] font-medium ${
                        isSelected ? "text-white/90" : "text-muted-foreground"
                      }`}
                    >
                      {item.title}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Section Content Reader Box + Public Comments */}
        {selectedItem ? (
          <section className="space-y-4 rounded-2xl border-2 border-amber-500/40 bg-card p-4 shadow-card">
            <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                  <BookOpen className="size-3.5" /> {selectedItem.section_no}
                </span>
                {selectedItem.title ? (
                  <h2 className="text-base font-extrabold text-foreground">{selectedItem.title}</h2>
                ) : null}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="ပိတ်မည်"
                onClick={() => setSelectedId(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {selectedItem.content}
            </div>

            <div className="grid grid-cols-2 gap-2 border-b border-border pb-4 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs font-bold"
                onClick={() => void handleCopy(selectedItem)}
              >
                <Copy className="size-3.5" /> Copy ကူးမည်
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs font-bold"
                onClick={() => void handleShare(selectedItem)}
              >
                <Share2 className="size-3.5" /> မျှဝေမည်
              </Button>
            </div>

            {/* Public Comments Section (No Account Required) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-primary">
                  <MessageSquare className="size-4" />
                  အများပြည်သူ မှတ်ချက်များ ({mmNum(String(comments.length))})
                </h3>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  အကောင့်မလိုပါ · အများမြင်နိုင်သည်
                </span>
              </div>

              {/* Write Comment Form */}
              <form
                onSubmit={(e) => void handlePostComment(e)}
                className="space-y-2.5 rounded-2xl border border-border bg-muted/35 p-3"
              >
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="သင့်အမည် (မထည့်ပါက အမည်မဖော်လိုသူ ဟု ပြပါမည်)"
                    className="h-9 rounded-xl bg-background pl-8 text-xs font-bold"
                  />
                </div>

                <Textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="ဤပုဒ်မနှင့် ပတ်သက်၍ သိလိုသည်များ / မှတ်ချက် ရေးသားပါ..."
                  className="rounded-xl bg-background text-sm"
                />

                <Button
                  type="submit"
                  disabled={submittingComment}
                  className="h-10 w-full gap-1.5 rounded-xl text-xs font-extrabold"
                >
                  <Send className="size-3.5" />
                  {submittingComment ? "တင်နေပါသည်..." : "Comment တင်မည်"}
                </Button>
              </form>

              {/* Public Comments List */}
              {loadingComments ? (
                <p className="py-3 text-center text-xs text-muted-foreground">
                  မှတ်ချက်များ ရယူနေပါသည်...
                </p>
              ) : comments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  မှတ်ချက် မရှိသေးပါ။ ပထမဆုံး Comment ရေးသားနိုင်ပါသည်။
                </p>
              ) : (
                <div className="space-y-2">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="space-y-1 rounded-xl border border-border/80 bg-background p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-primary">{c.author_name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatCommentTime(c.created_at)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">
                        {c.comment_text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
