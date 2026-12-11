import { PageBanner } from "@/components/app/PageBanner";
import { Fragment, useCallback, useEffect, useState } from "react";
import { ArrowLeft, ClipboardPaste, CloudOff, Megaphone, Phone, Plus, RefreshCw, Reply, RotateCcw, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  fetchVoiceComments, fetchVoiceHistory, fetchVoicePosts, fetchVoiceVisible,
  validateVoice, type VoiceChat, type VoiceComment, type VoiceHistory, type VoicePost,
} from "@/lib/public-voice";
import { readCache, writeCache, useOnline } from "@/lib/offline";
import { QUEUED_MESSAGE, submitOrQueue, useOnOutboxSent, useOutbox } from "@/lib/outbox";
import { useGoHome } from "@/lib/native-back";

const MAX_VOICE_CHARS = 20000;
const charCount = (s: string) => Array.from(s).length;
const sliceChars = (s: string, max: number) => Array.from(s).slice(0, max).join("");

const fmt = (d: string) => new Date(d).toLocaleString("my-MM");
type SendResult = void | "sent" | "queued";
const errorText = (err: unknown, fallback: string) => {
  if (err && typeof err === "object") {
    const e = err as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const msg = typeof e.message === "string" ? e.message.trim() : "";
    const details = typeof e.details === "string" ? e.details.trim() : "";
    const code = typeof e.code === "string" ? e.code.trim() : "";
    const combined = [msg, details, code ? `(${code})` : ""].filter(Boolean).join(" ");
    if (combined) return combined;
  }
  return fallback;
};

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const toLatinDigits = (s: string) => s.replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)));
const cleanTel = (n: string) => toLatinDigits(n).replace(/[^0-9+]/g, "");

/**
 * Strictly matches ONLY real URLs (Website, Facebook, TikTok) and real Myanmar Phone numbers (09..., +959..., ၀၉...).
 */
const LINK_OR_PHONE_REGEX =
  /(https?:\/\/[^\s<>"'）】」]+|www\.[^\s<>"'）】」]+|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/[^\s<>"'）】」]+|(?:\+?959|09|\+?၉၅၉|၀၉)[0-9၀-၉\-\s]{6,13})/g;

export function RichVoiceText({ text }: { text: string }) {
  const parts = text.split(LINK_OR_PHONE_REGEX);
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
      {parts.map((part, idx) => {
        if (!part) return null;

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

function Waiting() {
  return <span className="inline-flex items-center gap-1 rounded-full bg-sun/25 px-2 py-0.5 text-[10px] font-semibold text-sun-foreground"><CloudOff className="size-3" />အင်တာနက်ရရင် တင်မည်</span>;
}

export function VoiceForm({ initial = { title: "", name: "", body: "" }, label = "တင်မည်", onSave }: { initial?: { title?: string; name?: string; body: string }; label?: string; onSave: (d: { title: string; name: string; body: string }) => Promise<SendResult> }) {
  const [body, setBody] = useState(initial.body ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handlePasteButton() {
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText) {
        toast.info("Clipboard ထဲတွင် ကူးယူထားသော စာသား မရှိပါ။");
        return;
      }
      const next = sliceChars(body ? `${body}\n${clipText}` : clipText, MAX_VOICE_CHARS);
      setBody(next);
      toast.success("စာသား ထည့်သွင်းပြီးပါပြီ။");
    } catch {
      toast.error("စာကွက်ထဲသို့ ဖိနှိပ်၍ Paste ချပေးပါခင်ဗျာ။");
    }
  }

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          const validated = validateVoice({ title: initial.title, name: initial.name, body: sliceChars(body, MAX_VOICE_CHARS) });
          setBusy(true);
          const r = await onSave(validated);
          if (r === "queued") toast.info(QUEUED_MESSAGE);
          setBody("");
        } catch (err) {
          setError(errorText(err, "မတင်နိုင်ပါ။"));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="voice-body">စာသား</Label>
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" className="h-8 px-2.5 text-xs font-bold" onClick={() => void handlePasteButton()}>
              <ClipboardPaste className="size-3.5" /> Paste ထည့်မည်
            </Button>
            {body ? (
              <Button type="button" size="sm" variant="ghost" className="h-8 px-2 text-xs text-destructive" onClick={() => setBody("")}>
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            ) : null}
          </div>
        </div>
        <Textarea
          id="voice-body"
          rows={8}
          required
          placeholder={"ပြောကြားလိုသော အကြောင်းအရာ၊ ဖုန်းနံပါတ်များ၊ Website နှင့် Facebook လင့်ခ်များကို Copy ကူးထည့် သို့မဟုတ် ရေးထည့်နိုင်ပါသည်။"}
          value={body}
          onChange={(e) => {
            setBody(sliceChars(e.target.value, MAX_VOICE_CHARS));
          }}
        />
        <p className="text-right text-xs text-muted-foreground">{charCount(body).toLocaleString("en-US")} / {MAX_VOICE_CHARS.toLocaleString("en-US")}</p>
      </div>
      {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
      <Button type="submit" className="min-h-11 w-full" disabled={busy || !body.trim()}>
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

export function VoiceComments({ postId, admin = false }: { postId: string; admin?: boolean }) {
  const cacheKey = `voice-comments:${postId}`;
  const [rows, setRows] = useState<VoiceComment[]>(() => readCache<VoiceComment[]>(cacheKey) ?? []); const [reply, setReply] = useState<VoiceComment | null>(null); const [error, setError] = useState("");
  const pending = useOutbox(["voice_comment"]).filter((i) => i.payload.postId === postId);
  const load = useCallback(async () => {
    try { const fresh = await fetchVoiceComments(postId); setRows(fresh); writeCache(cacheKey, fresh); setError(""); }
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
            {admin && <Button size="icon" variant="ghost" aria-label="မှတ်ချက် ဖျက်မည်" onClick={async () => { if (!confirm("မှတ်ချက် ဖျက်မလား။")) return; const { error } = await supabase.from("voice_comments").delete().eq("id", row.id); if (error) setError("ဖျက်မရပါ။"); else await load(); }}><Trash2 className="text-destructive" /></Button>}
          </div>
          {row.parent_id && <p className="text-xs text-primary">↳ {rows.find((p) => p.id === row.parent_id)?.name}</p>}
          <RichVoiceText text={row.body} />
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
      <MsgForm requireName label="မှတ်ချက်ရေးမည်" onSend={async (n, b) => { const r = await submitOrQueue("voice_comment", { postId, name: n.trim(), body: b.trim(), parentId: reply?.id ?? null }); setReply(null); if (r === "sent") await load(); return r; }} />
    </div>
  );
}

export function VoiceInbox({ chats, refresh }: { chats: VoiceChat[]; refresh: () => Promise<void> }) {
  const [sel, setSel] = useState<string | null>(null);
  const chat = chats.find((c) => c.id === sel);
  const pending = useOutbox(["voice_message", "voice_chat"]);
  const who = (s: string) => (s === "author" ? "ပို့စ်ပိုင်ရှင်" : s === "guest" ? "စာပို့သူ" : "Admin");
  const newChats = pending.filter((i) => i.kind === "voice_chat");
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-bold">စကားပြော ({chats.length})</h2><Button variant="outline" size="icon" aria-label="အသစ်ရယူရန်" onClick={refresh}><RefreshCw /></Button></div>
      {newChats.map((i) => (
        <div key={i.id} className="space-y-1 rounded-lg border border-dashed border-border p-3 text-sm"><Waiting /><p className="whitespace-pre-wrap break-words">{String(i.payload.body)}</p></div>
      ))}
      {chats.map((c) => (
        <Button key={c.id} variant={c.id === sel ? "secondary" : "outline"} className="h-auto w-full flex-col items-start gap-1 whitespace-normal p-3 text-left" onClick={() => setSel(c.id)}>
          <strong className="break-words">{c.role === "author" ? c.name : c.author} · {c.title}</strong>
          <span className="line-clamp-1 text-xs">{c.messages.at(-1)?.body}</span>
        </Button>
      ))}
      {!chats.length && !newChats.length && <p className="text-sm text-muted-foreground">စကားပြော မရှိသေးပါ။</p>}
      {chat && (
        <div className="space-y-2 border-t border-border pt-3">
          {chat.messages.map((m) => (
            <article key={m.id} className={`max-w-[90%] space-y-1 rounded-lg p-3 ${m.sender === chat.role ? "ml-auto bg-leaf-soft" : "bg-muted"}`}>
              <p className="text-xs font-semibold">{m.sender === "guest" ? chat.name : who(m.sender)}</p>
              <RichVoiceText text={m.body} />
              <time className="text-xs text-muted-foreground">{fmt(m.created_at)}</time>
            </article>
          ))}
          {pending.filter((i) => i.kind === "voice_message" && i.payload.chatId === chat.id).map((i) => (
            <article key={i.id} className="ml-auto max-w-[90%] space-y-1 rounded-lg border border-dashed border-border bg-leaf-soft p-3">
              <p className="whitespace-pre-wrap break-words text-sm">{String(i.payload.body)}</p><Waiting />
            </article>
          ))}
          <MsgForm label="စာပြန်မည်" onSend={async (_, b) => { const r = await submitOrQueue("voice_message", { chatId: chat.id, body: b.trim() }); if (r === "sent") await refresh(); return r; }} />
        </div>
      )}
    </div>
  );
}

export function VoiceGrid({ posts, onSelect, pending = [] }: { posts: VoicePost[]; onSelect: (p: VoicePost) => void; pending?: { id: string; title: string; name: string; body: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {pending.map((p) => (
        <div key={p.id} className="flex min-h-32 flex-col gap-1 overflow-hidden rounded-lg border border-dashed border-border bg-card p-2 text-left opacity-80">
          <strong className="line-clamp-2 break-words text-xs text-primary">{p.title}</strong>
          <span className="line-clamp-3 flex-1 break-words text-[11px] text-foreground">{p.body}</span>
          <Waiting />
        </div>
      ))}
      {posts.map((p) => (
        <button key={p.id} type="button" onClick={() => onSelect(p)} className="flex min-h-32 flex-col gap-1 overflow-hidden rounded-lg border border-border bg-card p-2 text-left shadow-card transition hover:border-primary">
          <strong className="line-clamp-2 break-words text-xs text-primary">{p.title}</strong>
          <span className="line-clamp-4 flex-1 break-words text-[11px] text-foreground">{p.body}</span>
          {p.name && p.name !== "ပြည်သူ" ? (
            <span className="truncate text-[10px] text-muted-foreground">{p.name}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function PublicVoicePage() {
  const goHome = useGoHome();
  const online = useOnline();
  const [visible, setVisible] = useState<boolean | null>(() => readCache<boolean>("voice-visible"));
  const [posts, setPosts] = useState<VoicePost[]>(() => readCache<VoicePost[]>("voice-posts") ?? []);
  const [history, setHistory] = useState<VoiceHistory>(() => readCache<VoiceHistory>("voice-history") ?? { own_ids: [], chats: [] });
  const [sel, setSel] = useState<VoicePost | null>(null); const [creating, setCreating] = useState(false); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  const pendingPosts = useOutbox(["voice_post"]).map((i) => ({ id: i.id, title: String(i.payload.title), name: String(i.payload.name), body: String(i.payload.body) }));
  const { chats, own_ids: own } = history;
  const load = useCallback(async () => {
    try {
      const [v, rows, h] = await Promise.all([fetchVoiceVisible(), fetchVoicePosts(), fetchVoiceHistory()]);
      setVisible(v); setPosts(rows); setHistory(h); setError(""); setSaved(false);
      writeCache("voice-visible", v); writeCache("voice-posts", rows); writeCache("voice-history", h);
    } catch {
      if (readCache("voice-posts")) { setSaved(true); setError(""); }
      else setError("ရယူမရပါ။ အင်တာနက်စစ်ပြီး ပြန်ကြိုးစားပါ။");
    }
  }, []);
  useOnOutboxSent(load);
  useEffect(() => { void load(); const t = setInterval(() => { if (navigator.onLine) void load(); }, 15000); window.addEventListener("online", load); return () => { clearInterval(t); window.removeEventListener("online", load); }; }, [load]);

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}><ArrowLeft className="text-primary-foreground" /></Button>
          <Megaphone className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">ပြည်သူ့အသံ</h1>
          <Button variant="ghost" size="icon" aria-label="အသစ်ရယူရန်" onClick={load}><RefreshCw className="text-primary-foreground" /></Button>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        <PageBanner />
        {(!online || saved) && <p className="rounded-xl bg-sun/25 p-3 text-xs text-sun-foreground">အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားတာကို ပြနေပါသည်။ စာတင်ရင် အင်တာနက်ရချိန် အလိုအလျောက် တင်ပါမည်။</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {visible === false ? (
          <p className="rounded-lg bg-muted p-4 text-center text-sm text-muted-foreground">ပြည်သူ့အသံ ကို ယခု ပိတ်ထားပါသည်။</p>
        ) : (
          <Tabs defaultValue="posts">
            <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="posts">ပို့စ်များ ({posts.length})</TabsTrigger><TabsTrigger value="chats">စကားပြော ({chats.length})</TabsTrigger></TabsList>
            <TabsContent value="posts" className="space-y-3">
              <Button className="min-h-11 w-full" onClick={() => setCreating(true)}><Plus className="size-4" />ပို့စ်အသစ်တင်မည်</Button>
              <VoiceGrid posts={posts} onSelect={setSel} pending={pendingPosts} />
              {!posts.length && !pendingPosts.length && <p className="py-6 text-center text-sm text-muted-foreground">ပို့စ် မရှိသေးပါ။</p>}
            </TabsContent>
            <TabsContent value="chats"><VoiceInbox chats={chats} refresh={load} /></TabsContent>
          </Tabs>
        )}
      </main>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader><DialogTitle>ပြည်သူ့အသံ ပို့စ်တင်ရန်</DialogTitle><DialogDescription>စာလုံး ၂၀,၀၀၀ အထိ Copy ကူးထည့် သို့မဟုတ် ရေးနိုင်ပါသည်။ ဖုန်းနံပါတ်နှင့် Website / Facebook လင့်ခ်များ ထည့်ရေးပါက အလိုအလျောက် နှိပ်သုံးနိုင်ပါမည်။</DialogDescription></DialogHeader>
          <VoiceForm onSave={async (d) => { const r = await submitOrQueue("voice_post", { title: d.title.trim(), name: d.name.trim(), body: d.body.trim() }); setCreating(false); if (r === "sent") await load(); return r; }} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!sel} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          {sel && (
            <>
              <DialogHeader>
                <DialogTitle className="break-words">{sel.title}</DialogTitle>
                <DialogDescription>{sel.name && sel.name !== "ပြည်သူ" ? `${sel.name} · ` : ""}{fmt(sel.created_at)}</DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
                <RichVoiceText text={sel.body} />
              </div>
              <Tabs defaultValue="comments">
                <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="comments">Comments</TabsTrigger><TabsTrigger value="chat">စာပြန်/စကားပြော</TabsTrigger></TabsList>
                <TabsContent value="comments"><VoiceComments postId={sel.id} /></TabsContent>
                <TabsContent value="chat">
                  {own.includes(sel.id) ? <p className="text-sm text-muted-foreground">သင့်ထံ ပို့ထားသောစာများကို "စကားပြော" တွင် ကြည့်ပါ။</p>
                    : <MsgForm requireName label={`${sel.name} ထံ စာပို့မည်`} onSend={async (n, b) => { const r = await submitOrQueue("voice_chat", { postId: sel.id, name: n.trim(), body: b.trim() }); if (r === "sent") await load(); return r; }} />}
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
