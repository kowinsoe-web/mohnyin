import { Fragment, useCallback, useEffect, useState } from "react";
import { ChevronRight, Compass, MessageCircle, Phone, Plus, RefreshCw, Reply, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { readCache, writeCache, useCached, useOnline } from "@/lib/offline";
import { fetchTravelPosts, fetchTravelComments, type TravelPost, type TravelComment } from "@/lib/travel";
import { QUEUED_MESSAGE, submitOrQueue, useOnOutboxSent, useOutbox } from "@/lib/outbox";
import {
  OTHER_TOWN,
  TRAVEL_TOWNS,
  townOf,
  EMPTY_TRAVEL_DRAFT,
  mergeTravelCache,
  normalizeTravelDraft,
  phoneLink,
  textLength,
  validateTravel,
  validTravelComment,
  type TravelDraft,
} from "@/lib/travel-rules";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const toLatinDigits = (s: string) => s.replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)));
const cleanTel = (n: string) => toLatinDigits(n).replace(/[^0-9+]/g, "");

/**
 * Strictly matches ONLY real URLs (Website, Facebook, TikTok) and real Myanmar Phone numbers (09..., +959..., ၀၉...).
 * Never matches ordinary Burmese text.
 */
const LINK_OR_PHONE_REGEX =
  /(https?:\/\/[^\s<>"'）】」]+|www\.[^\s<>"'）】」]+|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/[^\s<>"'）】」]+|(?:\+?959|09|\+?၉၅၉|၀၉)[0-9၀-၉\-\s]{6,13})/g;

function RichTravelText({ text }: { text: string }) {
  const parts = text.split(LINK_OR_PHONE_REGEX);
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
      {parts.map((part, idx) => {
        if (!part) return null;

        // 1. Strict URL check (must contain a dot and no spaces/Burmese words)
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

        // 2. Strict Phone check (must consist ONLY of digits, +, spaces, or hyphens — no letters)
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

        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </p>
  );
}

/** Travel-guide page body (opened from the home page as its own page). */
export function TravelContent() {
  const online = useOnline();
  const waiting = useOutbox(["travel_post", "travel_comment"]);
  const posts = useCached("travel-posts", fetchTravelPosts);
  const [archive, setArchive] = useState<TravelPost[]>(() => readCache("travel-viewed-posts") ?? []);
  const [selected, setSelected] = useState<TravelPost | null>(null);
  const [draft, setDraft] = useState<TravelDraft>(() => ({ ...EMPTY_TRAVEL_DRAFT, ...(readCache<TravelDraft>("travel-draft") ?? {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("browse");
  const [town, setTown] = useState<string | null>(null);
  const refresh = posts.refresh;
  useOnOutboxSent(refresh);

  useEffect(() => {
    const tick = () => { if (navigator.onLine) void refresh(); };
    const timer = setInterval(tick, 15000);
    window.addEventListener("online", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", tick);
      window.removeEventListener("focus", tick);
    };
  }, [refresh]);

  function select(post: TravelPost) {
    const next = mergeTravelCache(archive, [post]);
    setArchive(next);
    writeCache("travel-viewed-posts", next);
    setSelected(post);
  }

  function change(key: keyof TravelDraft, value: string) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    writeCache("travel-draft", next);
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const issue = validateTravel(draft);
    if (issue) {
      setError(issue);
      return;
    }
    const payload = normalizeTravelDraft(draft);
    setBusy(true);
    setError("");
    try {
      const result = await submitOrQueue("travel_post", payload);
      setDraft(EMPTY_TRAVEL_DRAFT);
      writeCache("travel-draft", EMPTY_TRAVEL_DRAFT);
      setTab("browse");
      setTown(payload.town || null);
      if (result === "queued") toast.info(QUEUED_MESSAGE);
      else {
        await refresh();
        toast.success("ကြော်ငြာတင်ပြီးပါပြီ။");
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "ကြော်ငြာမတင်နိုင်ပါ။ ပြန်ကြိုးစားပါ။");
    } finally {
      setBusy(false);
    }
  }

  const all = online ? posts.data ?? [] : mergeTravelCache(posts.data ?? [], archive);
  const towns = [...TRAVEL_TOWNS, ...(all.some(p => townOf(p) === OTHER_TOWN) ? [OTHER_TOWN] : [])];
  const visible = town ? all.filter(p => townOf(p) === town) : [];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="icon" title="အသစ်ရယူရန်" aria-label="လမ်းညွှန် အသစ်ရယူရန်" disabled={!online} onClick={refresh}>
          <RefreshCw />
        </Button>
      </div>

      {!online && (
        <p className="text-sm text-muted-foreground">
          အင်တာနက်မရှိပါ။ သိမ်းထားသော ကြော်ငြာများ။ ကြော်ငြာ/မှတ်ချက် ပို့ထားရင် အင်တာနက်ရမှ အလိုအလျောက် တင်ပါမည်။
        </p>
      )}
      {waiting.length > 0 && (
        <p className="rounded-lg bg-sun/25 p-3 text-xs text-sun-foreground">
          အင်တာနက်ရရင် တင်ရန် စောင့်နေသည် — {waiting.length.toLocaleString("my-MM")} ခု
        </p>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid h-auto w-full grid-cols-2">
          <TabsTrigger value="browse" className="min-h-11 whitespace-normal">ကြော်ငြာကြည့်ရန်</TabsTrigger>
          <TabsTrigger value="post" className="min-h-11 gap-1 whitespace-normal"><Plus className="size-4" />ကြော်ငြာတင်ရန်</TabsTrigger>
        </TabsList>

        <TabsContent value="browse">
          {!town ? (
            <div className="grid grid-cols-2 gap-3">
              {towns.map(t => (
                <Button key={t} variant="outline" onClick={() => setTown(t)} className="h-auto min-h-16 justify-between whitespace-normal rounded-lg bg-card p-3 text-left font-bold">
                  <span className="break-words">{t}</span>
                  <span className="text-xs text-muted-foreground">{all.filter(p => townOf(p) === t).length}</span>
                </Button>
              ))}
            </div>
          ) : (
            <>
              <Button variant="ghost" className="mb-2" onClick={() => setTown(null)}>← မြို့များ</Button>
              <h3 className="mb-3 font-bold text-primary">{town}</h3>
              <div className="grid grid-cols-2 gap-3">
                {visible.map(post => (
                  <Button key={post.id} variant="outline" onClick={() => select(post)} className="h-auto min-h-36 min-w-0 flex-col items-start justify-start gap-2 whitespace-normal rounded-lg bg-card p-3 text-left">
                    <span className="flex size-9 items-center justify-center rounded-md bg-leaf-soft text-secondary-foreground"><Compass /></span>
                    <span className="line-clamp-2 w-full break-words font-bold leading-relaxed">{post.name}</span>
                    {post.category && post.category !== "-" ? (
                      <span className="line-clamp-1 w-full break-all text-xs text-primary">{post.category}</span>
                    ) : null}
                    <span className="line-clamp-3 w-full break-words text-xs text-muted-foreground">{post.description}</span>
                    <ChevronRight className="self-end text-primary" />
                  </Button>
                ))}
              </div>
              {!visible.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {posts.loading ? "ရယူနေသည်…" : posts.stale ? "ရယူမရပါ။ ပြန်လည်ကြိုးစားပါ။" : "ကြော်ငြာ မရှိသေးပါ။"}
                </p>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="post">
          <form onSubmit={publish} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="travel-town">မြို့အမည်</Label>
              <select
                id="travel-town"
                required
                value={draft.town}
                onChange={e => change("town", e.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">မြို့ရွေးပါ</option>
                {TRAVEL_TOWNS.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="travel-description">ကြော်ငြာစာသား</Label>
              <Textarea
                id="travel-description"
                required
                rows={8}
                placeholder={"ဆိုင်/လုပ်ငန်းအမည်၊ ဝန်ဆောင်မှုအကြောင်း၊ ဖုန်းနံပါတ်များ၊ Website နှင့် Facebook လင့်ခ်များကို တစ်ခါတည်း ရေးတင်နိုင်ပါသည်။\n\nဥပမာ -\nရွှေတောင် ဟိုတယ်\nဖုန်း - 09123456789\nhttps://facebook.com/..."}
                value={draft.description}
                onChange={e => {
                  if (textLength(e.target.value) <= 1000) change("description", e.target.value);
                }}
              />
              <p className="text-right text-xs text-muted-foreground">{textLength(draft.description)} / ၁၀၀၀</p>
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="min-h-11 w-full" disabled={busy}>
              <Send />{busy ? "တင်နေသည်…" : "ကြော်ငြာတင်မယ်"}
            </Button>
          </form>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selected} onOpenChange={value => { if (!value) setSelected(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="break-words leading-relaxed">{selected?.name}</DialogTitle>
            {selected?.category && selected.category !== "-" ? (
              <DialogDescription className="break-words">{selected.category}</DialogDescription>
            ) : (
              <DialogDescription>{selected ? townOf(selected) : ""}</DialogDescription>
            )}
          </DialogHeader>
          {selected && (
            <>
              <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
                <RichTravelText text={selected.description} />
              </div>

              {(selected.phone && selected.phone !== "00000") || selected.viber || selected.facebook_url ? (
                <div className="flex flex-wrap gap-2">
                  {selected.phone && selected.phone !== "00000" ? (
                    <Button asChild variant="outline">
                      <a href={phoneLink(selected.phone)}><Phone />{selected.phone}</a>
                    </Button>
                  ) : null}
                  {selected.viber ? (
                    <Button asChild variant="outline">
                      <a href={phoneLink(selected.viber, true)}><MessageCircle />Viber</a>
                    </Button>
                  ) : null}
                  {selected.facebook_url ? (
                    <Button asChild variant="outline">
                      <a href={selected.facebook_url} target="_blank" rel="noopener noreferrer">Facebook</a>
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <TravelConversation key={selected.id} postId={selected.id} online={online} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TravelConversation({ postId, online }: { postId: string; online: boolean }) {
  const fetcher = useCallback(() => fetchTravelComments(postId), [postId]);
  const comments = useCached(`travel-comments:${postId}`, fetcher);
  const [name, setName] = useState(() => readCache<string>("travel-comment-name") ?? "");
  const [body, setBody] = useState("");
  const [reply, setReply] = useState<TravelComment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const tick = () => { if (navigator.onLine) void comments.refresh(); };
    const timer = setInterval(tick, 10000);
    window.addEventListener("online", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", tick);
    };
  }, [comments.refresh]);

  const rows = online
    ? comments.data ?? []
    : mergeTravelCache(readCache<TravelComment[]>(`travel-comments-history:${postId}`) ?? [], comments.data ?? []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!validTravelComment(name, body)) return;
    setBusy(true);
    setError("");
    try {
      const result = await submitOrQueue("travel_comment", { postId, name, body, parentId: reply?.id ?? null });
      writeCache("travel-comment-name", name);
      setBody("");
      setReply(null);
      if (result === "queued") toast.info(QUEUED_MESSAGE);
      else await comments.refresh();
    } catch {
      setError("မှတ်ချက်မပို့နိုင်ပါ။ ပြန်ကြိုးစားပါ။");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <h3 className="font-bold">မှတ်ချက် / မေးမြန်းရန်</h3>
      {rows.map(row => (
        <article key={row.id} className="space-y-1 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 break-words text-sm font-semibold">{row.name}</span>
            <Button variant="ghost" size="icon" title="ပြန်ဖြေမည်" aria-label={`${row.name} ကို ပြန်ဖြေမည်`} onClick={() => setReply(row)}>
              <Reply />
            </Button>
          </div>
          {row.parent_id && (
            <p className="break-words text-xs text-primary">↳ {rows.find(p => p.id === row.parent_id)?.name ?? "မှတ်ချက်"}</p>
          )}
          <RichTravelText text={row.body} />
          <p className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString("my-MM")}</p>
        </article>
      ))}
      <form onSubmit={send} className="space-y-3">
        {reply && (
          <div className="flex items-center gap-2 bg-accent p-2">
            <p className="min-w-0 flex-1 break-words text-xs">{reply.name} ကို ပြန်ဖြေမည်</p>
            <Button type="button" variant="ghost" size="icon" aria-label="ပြန်ဖြေမှု ပယ်ဖျက်မည်" onClick={() => setReply(null)}>
              <X />
            </Button>
          </div>
        )}
        <Label htmlFor="travel-comment-name">သင့်အမည်</Label>
        <Input id="travel-comment-name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
        <Label htmlFor="travel-comment-body">မှတ်ချက် / မေးခွန်း</Label>
        <Textarea id="travel-comment-body" required rows={3} value={body} onChange={e => { if (textLength(e.target.value) <= 1000) setBody(e.target.value); }} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy || !validTravelComment(name, body)}>
          <Send />{busy ? "ပို့နေသည်…" : "မှတ်ချက်ပို့မည်"}
        </Button>
      </form>
    </div>
  );
}
