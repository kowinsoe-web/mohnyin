import { PageBanner } from "@/components/app/PageBanner";
import { Fragment, useCallback, useEffect, useState } from "react";
import { Bus, Clock, CloudOff, MessageCircle, Phone, Plus, RefreshCw, Reply, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubPage, useSectionLabel } from "@/components/app/SubPage";
import {
  BUS_MAX, EMPTY_BUS, busLength, deleteBusComment, fetchBusComments, fetchBusHistory, fetchBusPosts, latinDigits, validateBus,
  type BusChat, type BusComment, type BusDraft, type BusHistory, type BusPost,
} from "@/lib/bus-lines";
import { readCache, writeCache, useOnline } from "@/lib/offline";
import { QUEUED_MESSAGE, submitOrQueue, useOnOutboxSent, useOutbox } from "@/lib/outbox";

const fmt = (d: string) => new Date(d).toLocaleString("my-MM");
type SendResult = void | "sent" | "queued";
const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message && !err.message.startsWith("[") ? err.message : fallback);
const tel = (n: string) => latinDigits(n).replace(/[^0-9+]/g, "");
const viberLink = (n: string) => `viber://chat?number=${encodeURIComponent(tel(n).replace(/^0/, "+95"))}`;

/**
 * Only matches real URLs and real Myanmar phone numbers (09..., ၀၉..., +959..., +၉၅၉...)
 * so prices like (၄၂၀၀၀၀) or times stay plain text.
 */
const URL_TEST_REGEX =
  /^(?:https?:\/\/|www\.|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|t\.me|youtu\.be|youtube\.com)\/)/i;

const PHONE_TEST_REGEX =
  /^(?:\+?95[\s\-–.]?9|\+?၉၅[\s\-–.]?၉|0[\s\-–.]?9|၀[\s\-–.]?၉)(?:[\s\-–.]?[0-9၀-၉]){6,9}$/;

const SPLIT_LINK_OR_PHONE_REGEX =
  /((?:https?:\/\/|www\.|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|t\.me|youtu\.be|youtube\.com)\/)[^\s<>()]+|(?:\+?95[\s\-–.]?9|\+?၉၅[\s\-–.]?၉|0[\s\-–.]?9|၀[\s\-–.]?၉)(?:[\s\-–.]?[0-9၀-၉]){6,9})/gi;

export function RichBusText({ text }: { text: string }) {
  const parts = text.split(SPLIT_LINK_OR_PHONE_REGEX);
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
      {parts.map((part, idx) => {
        if (!part) return null;

        if (URL_TEST_REGEX.test(part)) {
          const href = /^https?:\/\//i.test(part) ? part : `https://${part}`;
          return (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline decoration-primary/70 underline-offset-2 hover:opacity-80"
            >
              {part}
            </a>
          );
        }

        if (PHONE_TEST_REGEX.test(part)) {
          const digitsOnly = tel(part);
          if (digitsOnly.length >= 8 && digitsOnly.length <= 13) {
            return (
              <a
                key={idx}
                href={`tel:${digitsOnly}`}
                className="inline-flex items-center gap-0.5 rounded bg-leaf-soft px-1.5 py-0.5 font-bold text-leaf underline decoration-leaf/70 underline-offset-2 hover:opacity-80"
              >
                <Phone className="inline size-3" />
                {part}
              </a>
            );
          }
        }

        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </p>
  );
}

function Waiting() {
  return <span className="inline-flex items-center gap-1 rounded-full bg-sun/25 px-2 py-0.5 text-[10px] font-semibold text-sun-foreground"><CloudOff className="size-3" />အင်တာနက်ရရင် တင်မည်</span>;
}

export function BusForm({ initial = EMPTY_BUS, label = "တင်မည်", onSave }: { initial?: BusDraft; label?: string; onSave: (d: BusDraft) => Promise<SendResult> }) {
  const [d, setD] = useState<BusDraft>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          const validated = validateBus(d);
          setBusy(true);
          const r = await onSave(validated);
          if (r === "queued") toast.info(QUEUED_MESSAGE);
          setD(EMPTY_BUS);
        } catch (err) {
          setError(errorText(err, "မတင်နိုင်ပါ။"));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="bus-body">ယာဉ်လိုင်း အချက်အလက် စာသား</Label>
        <Textarea
          id="bus-body"
          rows={8}
          required
          placeholder={"ကားဂိတ်နာမည်၊ ထွက်ခွာမည့်အချိန်၊ ဖုန်းနံပါတ်များ၊ Facebook / Website လင့်ခ်များကို တစ်ခါတည်း ရောရေးတင်နိုင်ပါသည်။\n\nဥပမာ -\nရွှေမန္တလာ အဝေးပြေးယာဉ်လိုင်း\nမနက် ၆:၀၀ / ညနေ ၅:၀၀\nဖုန်း - 09123456789, 09987654321\nhttps://facebook.com/..."}
          value={d.body}
          onChange={(e) => {
            if (busLength(e.target.value) <= BUS_MAX) {
              setD({ ...d, body: e.target.value });
            }
          }}
        />
        <p className="text-right text-xs text-muted-foreground">{busLength(d.body)} / {BUS_MAX}</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="min-h-11 w-full" disabled={busy || !d.body.trim()}>
        <Send className="size-4" />{busy ? "တင်နေသည်…" : label}
      </Button>
    </form>
  );
}

function MsgForm({ onSend, requireName = false, label = "စာပို့မည်" }: { onSend: (name: string, body: string) => Promise<SendResult>; requireName?: boolean; label?: string }) {
  const [name, setName] = useState(""); const [body, setBody] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  return (
    <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); try { const r = await onSend(name, body); if (r === "queued") toast.info(QUEUED_MESSAGE); setBody(""); } catch (err) { setError(errorText(err, "မပို့နိုင်ပါ။ ပြန်ကြိုးစားပါ။")); } finally { setBusy(false); } }}>
      {requireName && <Input aria-label="သင့်နာမည်" placeholder="သင့်နာမည်" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />}
      <Textarea aria-label="စာသား" placeholder="စာသား" rows={3} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || !body.trim() || (requireName && !name.trim())}><Send className="size-4" />{busy ? "ပို့နေသည်…" : label}</Button>
    </form>
  );
}

export function BusComments({ postId, admin = false }: { postId: string; admin?: boolean }) {
  const cacheKey = `bus-comments:${postId}`;
  const [rows, setRows] = useState<BusComment[]>(() => readCache<BusComment[]>(cacheKey) ?? []); const [reply, setReply] = useState<BusComment | null>(null); const [error, setError] = useState("");
  const pending = useOutbox(["bus_comment"]).filter((i) => i.payload.postId === postId);
  const load = useCallback(async () => {
    try { const fresh = await fetchBusComments(postId); setRows(fresh); writeCache(cacheKey, fresh); setError(""); }
    catch { setError(readCache(cacheKey) ? "" : "မှတ်ချက်များ ရယူမရပါ။"); }
  }, [postId, cacheKey]);
  useOnOutboxSent(load);
  useEffect(() => { void load(); const t = setInterval(() => { if (navigator.onLine) void load(); }, 10000); return () => clearInterval(t); }, [load]);
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {rows.map((row) => (
        <article key={row.id} className="space-y-1 border-b border-border py-2">
          <div className="flex items-center gap-2">
            <strong className="min-w-0 flex-1 break-words text-sm">{row.name}</strong>
            <Button size="icon" variant="ghost" aria-label={`${row.name} ကို ပြန်ဖြေမည်`} onClick={() => setReply(row)}><Reply /></Button>
            {admin && <Button size="icon" variant="ghost" aria-label="မှတ်ချက် ဖျက်မည်" onClick={async () => { if (!confirm("မှတ်ချက် ဖျက်မလား။")) return; try { await deleteBusComment(row.id); await load(); } catch { setError("ဖျက်မရပါ။"); } }}><Trash2 className="text-destructive" /></Button>}
          </div>
          {row.parent_id && <p className="text-xs text-primary">↳ {rows.find((p) => p.id === row.parent_id)?.name}</p>}
          <RichBusText text={row.body} />
        </article>
      ))}
      {pending.map((item) => (
        <article key={item.id} className="space-y-1 border-b border-dashed border-border py-2 opacity-80">
          <div className="flex items-center gap-2"><strong className="min-w-0 flex-1 break-words text-sm">{String(item.payload.name)}</strong><Waiting /></div>
          <p className="whitespace-pre-wrap break-words text-sm">{String(item.payload.body)}</p>
        </article>
      ))}
      {!rows.length && !pending.length && <p className="text-sm text-muted-foreground">မှတ်ချက် မရှိသေးပါ။</p>}
      {reply && <Button variant="outline" size="sm" onClick={() => setReply(null)}>{reply.name} ကို ပြန်ဖြေမည် · ပယ်ဖျက်ရန်</Button>}
      <MsgForm requireName label="မှတ်ချက်ရေးမည်" onSend={async (n, b) => { const r = await submitOrQueue("bus_comment", { postId, name: n.trim(), body: b.trim(), parentId: reply?.id ?? null }); setReply(null); if (r === "sent") await load(); return r; }} />
    </div>
  );
}

export function BusInbox({ chats, refresh }: { chats: BusChat[]; refresh: () => Promise<void> }) {
  const [sel, setSel] = useState<string | null>(null);
  const chat = chats.find((c) => c.id === sel);
  const pending = useOutbox(["bus_message", "bus_chat"]);
  const who = (s: string) => (s === "owner" ? "ကားလိုင်းပိုင်ရှင်" : s === "guest" ? "စာပို့သူ" : "Admin");
  const newChats = pending.filter((i) => i.kind === "bus_chat");
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-bold">စကားပြော ({chats.length})</h2><Button variant="outline" size="icon" aria-label="အသစ်ရယူရန်" onClick={refresh}><RefreshCw /></Button></div>
      {newChats.map((i) => (
        <div key={i.id} className="space-y-1 rounded-lg border border-dashed border-border p-3 text-sm"><Waiting /><p className="whitespace-pre-wrap break-words">{String(i.payload.body)}</p></div>
      ))}
      {chats.map((c) => (
        <Button key={c.id} variant={c.id === sel ? "secondary" : "outline"} className="h-auto w-full flex-col items-start gap-1 whitespace-normal p-3 text-left" onClick={() => setSel(c.id)}>
          <strong className="break-words">{c.name} · {c.station}</strong>
          <span className="line-clamp-1 text-xs">{c.messages.at(-1)?.body}</span>
        </Button>
      ))}
      {!chats.length && !newChats.length && <p className="text-sm text-muted-foreground">စကားပြော မရှိသေးပါ။</p>}
      {chat && (
        <div className="space-y-2 border-t border-border pt-3">
          {chat.messages.map((m) => (
            <article key={m.id} className={`max-w-[90%] space-y-1 rounded-lg p-3 ${m.sender === chat.role ? "ml-auto bg-leaf-soft" : "bg-muted"}`}>
              <p className="text-xs font-semibold">{m.sender === "guest" ? chat.name : who(m.sender)}</p>
              <RichBusText text={m.body} />
              <time className="text-xs text-muted-foreground">{fmt(m.created_at)}</time>
            </article>
          ))}
          {pending.filter((i) => i.kind === "bus_message" && i.payload.chatId === chat.id).map((i) => (
            <article key={i.id} className="ml-auto max-w-[90%] space-y-1 rounded-lg border border-dashed border-border bg-leaf-soft p-3">
              <p className="whitespace-pre-wrap break-words text-sm">{String(i.payload.body)}</p><Waiting />
            </article>
          ))}
          <MsgForm label="စာပြန်မည်" onSend={async (_, b) => { const r = await submitOrQueue("bus_message", { chatId: chat.id, body: b.trim() }); if (r === "sent") await refresh(); return r; }} />
        </div>
      )}
    </div>
  );
}

/** Three-across card grid of bus lines. */
export function BusGrid({ posts, onSelect, pending = [] }: { posts: BusPost[]; onSelect: (p: BusPost) => void; pending?: { id: string; station: string; depart_time: string; body: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {pending.map((p) => (
        <div key={p.id} className="flex min-h-32 flex-col gap-1 overflow-hidden rounded-lg border border-dashed border-border bg-card p-2 text-left opacity-80">
          <strong className="line-clamp-2 break-words text-xs text-primary">{p.station}</strong>
          <span className="line-clamp-3 flex-1 break-words text-[11px] text-muted-foreground">{p.body}</span>
          <Waiting />
        </div>
      ))}
      {posts.map((p) => (
        <button key={p.id} type="button" onClick={() => onSelect(p)} className="flex min-h-32 flex-col gap-1 overflow-hidden rounded-lg border border-border bg-card p-2 text-left shadow-card transition hover:border-primary">
          <Bus className="size-4 text-primary" />
          <strong className="line-clamp-2 break-words text-xs text-primary">{p.station}</strong>
          {p.depart_time && p.depart_time !== "-" ? (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-foreground"><Clock className="size-3 shrink-0" /><span className="line-clamp-1">{p.depart_time}</span></span>
          ) : null}
          <span className="line-clamp-4 flex-1 break-words text-[11px] text-muted-foreground">{p.body}</span>
        </button>
      ))}
    </div>
  );
}

/** Contact buttons (for legacy posts) + full clickable text (phone numbers & web/Facebook links) of one bus line. */
export function BusDetails({ post }: { post: BusPost }) {
  const hasLegacyPhone = post.phone && post.phone !== "00000";
  const hasLegacyTime = post.depart_time && post.depart_time !== "-";

  return (
    <div className="space-y-3">
      {hasLegacyTime ? (
        <p className="flex items-center gap-2 text-sm font-semibold"><Clock className="size-4 text-primary" />ကားထွက်ချိန် — {post.depart_time}</p>
      ) : null}
      {hasLegacyPhone || post.viber ? (
        <div className="grid grid-cols-2 gap-2">
          {hasLegacyPhone ? (
            <Button asChild variant="outline" className="min-h-11"><a href={`tel:${tel(post.phone)}`}><Phone className="size-4" />{post.phone}</a></Button>
          ) : null}
          {post.viber ? (
            <Button asChild variant="outline" className="min-h-11"><a href={viberLink(post.viber)}><MessageCircle className="size-4" />Viber</a></Button>
          ) : null}
        </div>
      ) : null}
      <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
        <RichBusText text={post.body} />
      </div>
    </div>
  );
}

export function BusLinesPage() {
  const online = useOnline();
  const title = useSectionLabel("bus", "🚌 အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား");
  const [posts, setPosts] = useState<BusPost[]>(() => readCache<BusPost[]>("bus-posts") ?? []);
  const [history, setHistory] = useState<BusHistory>(() => readCache<BusHistory>("bus-history") ?? { own_ids: [], chats: [] });
  const [sel, setSel] = useState<BusPost | null>(null); const [creating, setCreating] = useState(false); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  const pendingPosts = useOutbox(["bus_post"]).map((i) => ({ id: i.id, station: String(i.payload.station), depart_time: String(i.payload.depart_time), body: String(i.payload.body) }));
  const { chats, own_ids: own } = history;
  const load = useCallback(async () => {
    try {
      const [rows, h] = await Promise.all([fetchBusPosts(), fetchBusHistory()]);
      setPosts(rows); setHistory(h); setError(""); setSaved(false);
      writeCache("bus-posts", rows); writeCache("bus-history", h);
    } catch {
      if (readCache("bus-posts")) { setSaved(true); setError(""); }
      else setError("ရယူမရပါ။ အင်တာနက်စစ်ပြီး ပြန်ကြိုးစားပါ။");
    }
  }, []);
  useOnOutboxSent(load);
  useEffect(() => { void load(); const t = setInterval(() => { if (navigator.onLine) void load(); }, 15000); window.addEventListener("online", load); return () => { clearInterval(t); window.removeEventListener("online", load); }; }, [load]);

  return (
    <SubPage title={title} actions={<Button variant="ghost" size="icon" aria-label="အသစ်ရယူရန်" onClick={load}><RefreshCw /></Button>}>
      <PageBanner />
      {(!online || saved) && <p className="rounded-xl bg-sun/25 p-3 text-xs text-sun-foreground">အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားတာကို ပြနေပါသည်။ တင်ထားတာတွေကို အင်တာနက်ရချိန် အလိုအလျောက် တင်ပါမည်။</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Tabs defaultValue="posts">
        <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="posts">ယာဉ်လိုင်းများ ({posts.length})</TabsTrigger><TabsTrigger value="chats">စကားပြော ({chats.length})</TabsTrigger></TabsList>
        <TabsContent value="posts" className="space-y-3">
          <Button className="min-h-11 w-full" onClick={() => setCreating(true)}><Plus className="size-4" />ယာဉ်လိုင်း အသစ်တင်မည်</Button>
          <BusGrid posts={posts} onSelect={setSel} pending={pendingPosts} />
          {!posts.length && !pendingPosts.length && <p className="py-6 text-center text-sm text-muted-foreground">ယာဉ်လိုင်း မရှိသေးပါ။</p>}
        </TabsContent>
        <TabsContent value="chats"><BusInbox chats={chats} refresh={load} /></TabsContent>
      </Tabs>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader><DialogTitle>ယာဉ်လိုင်း တင်ရန်</DialogTitle><DialogDescription>စာသား စာလုံး ၅၀၀ အထိ ရေးနိုင်ပါသည်။ ဖုန်းနံပါတ်နှင့် Website / Facebook လင့်ခ်များ ထည့်ရေးပါက အလိုအလျောက် နှိပ်သုံးနိုင်ပါမည်။</DialogDescription></DialogHeader>
          <BusForm onSave={async (d) => { const r = await submitOrQueue("bus_post", { ...d }); setCreating(false); if (r === "sent") await load(); return r; }} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!sel} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          {sel && (
            <>
              <DialogHeader><DialogTitle className="break-words">{sel.station}</DialogTitle><DialogDescription>{fmt(sel.created_at)}</DialogDescription></DialogHeader>
              <BusDetails post={sel} />
              <Tabs defaultValue="comments">
                <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="comments">Comments</TabsTrigger><TabsTrigger value="chat">စကားပြော</TabsTrigger></TabsList>
                <TabsContent value="comments"><BusComments postId={sel.id} /></TabsContent>
                <TabsContent value="chat">
                  {own.includes(sel.id) ? <p className="text-sm text-muted-foreground">သင့်ထံ ပို့ထားသောစာများကို "စကားပြော" တွင် ကြည့်ပါ။</p>
                    : <MsgForm requireName label="ကားလိုင်းပိုင်ရှင်ထံ စာပို့မည်" onSend={async (n, b) => { const r = await submitOrQueue("bus_chat", { postId: sel.id, name: n.trim(), body: b.trim() }); if (r === "sent") await load(); return r; }} />}
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SubPage>
  );
}
