import { PageBanner } from "@/components/app/PageBanner";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, MessageCircle, Phone, Plus, RefreshCw, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingForm } from "./ShoppingForms";
import { ShoppingContact, ShoppingInbox, ShoppingWaiting } from "./ShoppingConversation";
import { fetchShoppingHistory, fetchShoppingPosts, type ShoppingHistory, type ShoppingPost } from "@/lib/shopping";
import { phoneLink } from "@/lib/travel-rules";
import { toLatinDigits } from "@/lib/shopping-rules";
import { readCache, writeCache, useOnline } from "@/lib/offline";
import { submitOrQueue, useOnOutboxSent, useOutbox } from "@/lib/outbox";
import { rememberPhotos, withSavedPhotos } from "@/lib/photo-cache";
import { useGoHome } from "@/lib/native-back";

const cleanTel = (n: string) => toLatinDigits(n).replace(/[^0-9+]/g, "");

/** Extract the first non-empty line of description as the short title */
export function getShoppingTitle(description: string): string {
  const firstLine = description
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  return firstLine || "Shopping ပစ္စည်း";
}

/**
 * Strictly matches:
 * 1) Website / Facebook / TikTok URLs
 * 2) Real Myanmar Phone numbers (09..., +959..., ၀၉...)
 * 3) Explicit Price amounts with currency unit (e.g. 820,000 Ks, ၂၀၀၀ကျပ်)
 */
const RICH_TOKEN_REGEX =
  /(https?:\/\/[^\s<>"'）】」]+|www\.[^\s<>"'）】」]+|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/[^\s<>"'）】」]+|(?:\+?959|09|\+?၉၅၉|၀၉)[0-9၀-၉\-\s]{6,13}|[0-9၀-၉][0-9၀-၉,，.]*\s*(?:ကျပ်|ks|kyats?|mmk))/gi;

export function RichShoppingText({ text }: { text: string }) {
  const parts = text.split(RICH_TOKEN_REGEX);
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
      {parts.map((part, idx) => {
        if (!part) return null;

        // 1. Website / Facebook / TikTok URL
        const isUrl =
          !/\s/.test(part) &&
          /^(?:https?:\/\/|www\.|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/)/i.test(part);
        if (isUrl) {
          const href = /^https?:\/\//i.test(part) ? part : `https://${part}`;
          return (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-semibold text-primary underline decoration-primary/70 underline-offset-2 hover:opacity-80"
            >
              {part}
            </a>
          );
        }

        // 2. Real Phone number only
        const isOnlyPhoneChars = /^(?:\+?959|09|\+?၉၅၉|၀၉)[0-9၀-၉\-\s]+$/.test(part.trim());
        const digitsOnly = cleanTel(part);
        if (isOnlyPhoneChars && digitsOnly.length >= 9 && digitsOnly.length <= 13) {
          return (
            <a
              key={idx}
              href={`tel:${digitsOnly}`}
              className="inline-flex items-center gap-0.5 rounded bg-leaf-soft px-1.5 py-0.5 font-bold text-leaf underline decoration-leaf/70 underline-offset-2 hover:opacity-80"
            >
              <Phone className="inline size-3" />
              {part.trim()}
            </a>
          );
        }

        // 3. Explicit Price / Amount with currency unit (e.g. 820,000 Ks, ၂၀၀၀ ကျပ်)
        const isPriceWithUnit = /^[0-9၀-၉][0-9၀-၉,，.]*\s*(?:ကျပ်|ks|kyats?|mmk)$/i.test(part.trim());
        if (isPriceWithUnit) {
          return (
            <span
              key={idx}
              className="inline-block rounded bg-sun/35 px-1.5 py-0.5 font-extrabold text-primary"
            >
              {part}
            </span>
          );
        }

        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </p>
  );
}

/** 2-column / 3-column grid showing only the image and short title */
export function ShoppingCards({ posts, onSelect }: { posts: ShoppingPost[]; onSelect: (post: ShoppingPost) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {posts.map((post) => {
        const shortTitle = getShoppingTitle(post.description);
        return (
          <Button
            key={post.id}
            variant="outline"
            className="h-auto min-w-0 flex-col items-stretch justify-start gap-0 overflow-hidden whitespace-normal rounded-xl bg-card p-0 text-left shadow-card transition hover:border-primary"
            onClick={() => onSelect(post)}
          >
            {post.image_url ? (
              <img src={post.image_url} alt={shortTitle} className="aspect-square w-full bg-muted object-cover" />
            ) : (
              <span className="flex aspect-square items-center justify-center bg-muted">
                <ShoppingBag className="size-8 text-muted-foreground" />
              </span>
            )}
            <span className="p-2.5">
              <strong className="line-clamp-2 block break-words text-xs font-bold leading-snug text-foreground">
                {shortTitle}
              </strong>
            </span>
          </Button>
        );
      })}
    </div>
  );
}

/** Posts written without internet, shown with their photo and short title until they upload. */
function PendingShoppingCards() {
  const items = useOutbox(["shopping_post"]);
  const previews = useMemo(() => items.map((i) => ({ item: i, url: i.file ? URL.createObjectURL(i.file) : undefined })), [items]);
  useEffect(() => () => previews.forEach((p) => p.url && URL.revokeObjectURL(p.url)), [previews]);
  if (!previews.length) return null;
  return (
    <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {previews.map(({ item, url }) => {
        const shortTitle = getShoppingTitle(String(item.payload.description ?? ""));
        return (
          <div key={item.id} className="overflow-hidden rounded-xl border border-dashed border-border bg-card opacity-80">
            {url ? (
              <img src={url} alt="တင်ရန်စောင့်နေသော ပုံ" className="aspect-square w-full bg-muted object-cover" />
            ) : (
              <span className="flex aspect-square items-center justify-center bg-muted">
                <ShoppingBag className="size-8 text-muted-foreground" />
              </span>
            )}
            <div className="space-y-1 p-2.5">
              <strong className="line-clamp-2 block break-words text-xs font-bold leading-snug text-foreground">
                {shortTitle}
              </strong>
              <ShoppingWaiting />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const EMPTY_HISTORY: ShoppingHistory = { own_posts: [], chats: [] };
// Online photo links expire, so cached posts are stored without them.
const stripUrls = (rows: ShoppingPost[]) => rows.map(({ image_url: _u, ...r }) => r as ShoppingPost);

export function ShoppingPage() {
  const goHome = useGoHome();
  const online = useOnline();
  const [posts, setPosts] = useState<ShoppingPost[]>([]);
  const [history, setHistory] = useState<ShoppingHistory>(() => readCache<ShoppingHistory>("shopping-history") ?? EMPTY_HISTORY);
  const [tab, setTab] = useState("browse");
  const [selected, setSelected] = useState<ShoppingPost | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  const showSaved = useCallback(async () => {
    const cached = readCache<ShoppingPost[]>("shopping-posts");
    if (!cached) return false;
    setPosts(await withSavedPhotos(cached));
    return true;
  }, []);

  const load = useCallback(async () => {
    try {
      const [rows, privateRows] = await Promise.all([fetchShoppingPosts(), fetchShoppingHistory()]);
      setPosts(rows);
      setHistory(privateRows);
      setError("");
      setSaved(false);
      writeCache("shopping-posts", stripUrls(rows));
      writeCache("shopping-history", { ...privateRows, own_posts: stripUrls(privateRows.own_posts) });
      void rememberPhotos(rows);
    } catch {
      if (await showSaved()) {
        setSaved(true);
        setError("");
      } else setError("Shopping ရယူမရပါ။ အင်တာနက်စစ်ပြီး ပြန်ကြိုးစားပါ။");
    } finally {
      setLoading(false);
    }
  }, [showSaved]);

  useOnOutboxSent(load);
  useEffect(() => {
    void showSaved();
    void load();
    const timer = setInterval(() => { if (navigator.onLine) void load(); }, 15000);
    const focus = () => void load();
    window.addEventListener("focus", focus);
    window.addEventListener("online", focus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", focus);
      window.removeEventListener("online", focus);
    };
  }, [load, showSaved]);

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="surface-header sticky top-0 z-20">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft />
          </Button>
          <ShoppingBag />
          <h1 className="flex-1 text-xl font-bold">Shopping</h1>
          <Button variant="ghost" size="icon" aria-label="Shopping အသစ်ရယူရန်" onClick={load}>
            <RefreshCw />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        <PageBanner />
        {(!online || saved) && (
          <p className="rounded-xl bg-sun/25 p-3 text-xs text-sun-foreground">
            အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားတာကို ပြနေပါသည်။ စာ/ပို့စ်တင်ရင် အင်တာနက်ရချိန် အလိုအလျောက် တင်ပါမည်။
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid h-auto w-full grid-cols-3">
            <TabsTrigger value="browse" className="min-h-11 whitespace-normal">ပို့စ်များ</TabsTrigger>
            <TabsTrigger value="post" className="min-h-11 gap-1 whitespace-normal"><Plus className="size-4" />တင်မယ်</TabsTrigger>
            <TabsTrigger value="inbox" className="min-h-11 whitespace-normal">စာပုံး ({history.chats.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="browse">
            <PendingShoppingCards />
            <ShoppingCards posts={posts} onSelect={setSelected} />
            {!posts.length && <p className="py-10 text-center text-sm text-muted-foreground">{loading ? "ရယူနေသည်…" : "ပို့စ် မရှိသေးပါ။"}</p>}
          </TabsContent>
          <TabsContent value="post">
            <ShoppingForm
              onSave={async (draft, file) => {
                if (!file) throw new Error("ဓာတ်ပုံ ထည့်ပါ။");
                const r = await submitOrQueue("shopping_post", { ...draft }, file);
                if (r === "sent") await load();
                setTab("browse");
                return r;
              }}
            />
          </TabsContent>
          <TabsContent value="inbox">
            <ShoppingInbox chats={history.chats} refresh={load} />
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader>
            <DialogTitle className="break-words">
              {selected ? getShoppingTitle(selected.description) : "Shopping"}
            </DialogTitle>
            <DialogDescription>ပစ္စည်းအကြောင်းအရာ</DialogDescription>
          </DialogHeader>
          {selected && (
            <>
              {selected.image_url && <img src={selected.image_url} alt="ပစ္စည်းပုံ" className="max-h-80 w-full rounded-lg bg-muted object-contain" />}
              <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
                <RichShoppingText text={selected.description} />
              </div>

              {(selected.phone && selected.phone !== "00000") || selected.viber ? (
                <div className="flex flex-wrap gap-2">
                  {selected.phone && selected.phone !== "00000" ? (
                    <Button asChild variant="outline">
                      <a href={phoneLink(selected.phone)}><Phone className="size-4" />{selected.phone}</a>
                    </Button>
                  ) : null}
                  {selected.viber ? (
                    <Button asChild variant="outline">
                      <a href={phoneLink(selected.viber, true)}><MessageCircle className="size-4" />Viber · {selected.viber}</a>
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <ShoppingContact
                postId={selected.id}
                own={history.own_posts.some((p) => p.id === selected.id)}
                onChat={async () => {
                  await load();
                  setSelected(null);
                  setTab("inbox");
                }}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
