import { useCallback, useEffect, useState } from "react";
import { CloudOff, RefreshCw, Reply, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingMessageForm } from "./ShoppingForms";
import { fetchShoppingComments, type ShoppingChat, type ShoppingComment } from "@/lib/shopping";
import { readCache, writeCache } from "@/lib/offline";
import { submitOrQueue, useOnOutboxSent, useOutbox } from "@/lib/outbox";

export function ShoppingWaiting() {
  return <span className="inline-flex items-center gap-1 rounded-full bg-sun/25 px-2 py-0.5 text-[10px] font-semibold text-sun-foreground"><CloudOff className="size-3" />အင်တာနက်ရရင် တင်မည်</span>;
}

export function ShoppingComments({ postId, admin = false }: { postId: string; admin?: boolean }) {
  const cacheKey = `shopping-comments:${postId}`;
  const [rows, setRows] = useState<ShoppingComment[]>(() => readCache<ShoppingComment[]>(cacheKey) ?? []); const [reply, setReply] = useState<ShoppingComment | null>(null); const [error, setError] = useState("");
  const pending = useOutbox(["shopping_comment"]).filter((i) => i.payload.postId === postId);
  const load = useCallback(async () => {
    try { const fresh = await fetchShoppingComments(postId); setRows(fresh); writeCache(cacheKey, fresh); setError(""); }
    catch { setError(readCache(cacheKey) ? "" : "မှတ်ချက်များ ရယူမရပါ။"); }
  }, [postId, cacheKey]);
  useOnOutboxSent(load);
  useEffect(() => { void load(); const timer = setInterval(() => { if (navigator.onLine) void load(); }, 10000); return () => clearInterval(timer); }, [load]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h3 className="font-bold">Comments</h3><Button variant="ghost" size="icon" aria-label="မှတ်ချက် အသစ်ရယူရန်" onClick={load}><RefreshCw /></Button></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {rows.map((row) => (
        <article key={row.id} className="space-y-2 border-b border-border py-2">
          <div className="flex items-center gap-2">
            <strong className="min-w-0 flex-1 break-words text-sm">{row.name}</strong>
            <Button size="icon" variant="ghost" aria-label={`${row.name} ကို ပြန်ဖြေမည်`} onClick={() => setReply(row)}><Reply /></Button>
            {admin && <Button size="icon" variant="ghost" aria-label="မှတ်ချက် ဖျက်မည်" onClick={async () => { if (!confirm("မှတ်ချက် ဖျက်မလား။")) return; const { error } = await supabase.from("shopping_comments").delete().eq("id", row.id); if (error) setError("ဖျက်မရပါ။"); else await load(); }}><Trash2 className="text-destructive" /></Button>}
          </div>
          {row.parent_id && <p className="text-xs text-primary">↳ {rows.find((p) => p.id === row.parent_id)?.name}</p>}
          <p className="whitespace-pre-wrap break-words text-sm">{row.body}</p>
        </article>
      ))}
      {pending.map((item) => (
        <article key={item.id} className="space-y-1 border-b border-dashed border-border py-2 opacity-80">
          <div className="flex items-center gap-2"><strong className="min-w-0 flex-1 break-words text-sm">{String(item.payload.name)}</strong><ShoppingWaiting /></div>
          <p className="whitespace-pre-wrap break-words text-sm">{String(item.payload.body)}</p>
        </article>
      ))}
      {reply && <Button variant="outline" size="sm" onClick={() => setReply(null)}>{reply.name} ကို ပြန်ဖြေမည် · ပယ်ဖျက်ရန်</Button>}
      <ShoppingMessageForm requireName label="မှတ်ချက်ပို့မည်" onSend={async (name, body) => { const r = await submitOrQueue("shopping_comment", { postId, name: name.trim(), body: body.trim(), parentId: reply?.id ?? null }); setReply(null); if (r === "sent") await load(); return r; }} />
    </div>
  );
}

export function ShoppingContact({ postId, own, onChat }: { postId: string; own: boolean; onChat: () => Promise<void> }) {
  return (
    <Tabs defaultValue="comments">
      <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="comments">Comments</TabsTrigger><TabsTrigger value="private">သီးသန့်စာပို့ရန်</TabsTrigger></TabsList>
      <TabsContent value="comments"><ShoppingComments postId={postId} /></TabsContent>
      <TabsContent value="private">
        {own ? <p className="text-sm text-muted-foreground">သင့်ထံပို့ထားသော စာများကို စာပုံးတွင် ကြည့်ပါ။</p>
          : <ShoppingMessageForm requireName onSend={async (name, body) => { const r = await submitOrQueue("shopping_chat", { postId, name: name.trim(), body: body.trim() }); await onChat(); return r; }} />}
      </TabsContent>
    </Tabs>
  );
}

export function ShoppingInbox({ chats, refresh }: { chats: ShoppingChat[]; refresh: () => Promise<void> }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = chats.find((c) => c.id === selectedId);
  const pending = useOutbox(["shopping_chat", "shopping_message"]);
  const newChats = pending.filter((i) => i.kind === "shopping_chat");
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="font-bold">စာပုံး ({chats.length})</h2><Button variant="outline" size="icon" aria-label="စာပုံး အသစ်ရယူရန်" onClick={refresh}><RefreshCw /></Button></div>
      {newChats.map((i) => (
        <div key={i.id} className="space-y-1 rounded-lg border border-dashed border-border p-3 text-sm"><ShoppingWaiting /><p className="whitespace-pre-wrap break-words">{String(i.payload.body)}</p></div>
      ))}
      {chats.map((chat) => (
        <Button key={chat.id} className="h-auto w-full flex-col items-start gap-1 whitespace-normal p-3 text-left" variant={chat.id === selectedId ? "secondary" : "outline"} onClick={() => setSelectedId(chat.id)}>
          <strong className="break-words">{chat.name} · {chat.role === "seller" ? "ရောင်းသူ" : chat.role === "buyer" ? "ဝယ်သူ" : "Admin"}</strong>
          <span className="line-clamp-1 break-all text-xs">{chat.description}</span>
          <span className="line-clamp-1 text-xs">{chat.messages.at(-1)?.body}</span>
        </Button>
      ))}
      {!chats.length && !newChats.length && <p className="py-4 text-sm text-muted-foreground">စာမရှိသေးပါ။</p>}
      {selected && (
        <div className="space-y-3 border-t border-border pt-4">
          <h3 className="font-semibold">{selected.name}</h3>
          {selected.messages.map((message) => (
            <article key={message.id} className={`max-w-[90%] space-y-1 rounded-lg p-3 ${message.sender === selected.role ? "ml-auto bg-leaf-soft" : "bg-muted"}`}>
              <p className="text-xs font-semibold">{message.sender === "seller" ? "ရောင်းသူ" : message.sender === "buyer" ? "ဝယ်သူ" : "Admin"}</p>
              <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
              <time className="text-xs text-muted-foreground">{new Date(message.created_at).toLocaleString("my-MM")}</time>
            </article>
          ))}
          {pending.filter((i) => i.kind === "shopping_message" && i.payload.chatId === selected.id).map((i) => (
            <article key={i.id} className="ml-auto max-w-[90%] space-y-1 rounded-lg border border-dashed border-border bg-leaf-soft p-3">
              <p className="whitespace-pre-wrap break-words text-sm">{String(i.payload.body)}</p><ShoppingWaiting />
            </article>
          ))}
          <ShoppingMessageForm onSend={async (_, body) => { const r = await submitOrQueue("shopping_message", { chatId: selected.id, body: body.trim() }); if (r === "sent") await refresh(); return r; }} />
        </div>
      )}
    </div>
  );
}
