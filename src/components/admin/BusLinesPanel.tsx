import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BusComments, BusForm, BusGrid, BusInbox } from "@/components/app/BusLines";
import { deleteBus, fetchBusHistory, fetchBusPosts, updateBus, type BusChat, type BusPost } from "@/lib/bus-lines";

/** Admin: edit/delete bus line posts, moderate comments, read conversations. */
export function BusLinesPanel() {
  const [posts, setPosts] = useState<BusPost[]>([]); const [chats, setChats] = useState<BusChat[]>([]);
  const [sel, setSel] = useState<BusPost | null>(null); const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { const [rows, h] = await Promise.all([fetchBusPosts(), fetchBusHistory()]); setPosts(rows); setChats(h.chats); setError(""); }
    catch { setError("ယာဉ်လိုင်းများ ရယူမရပါ။"); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-primary">🚌 အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား ({posts.length})</h2><Button variant="outline" size="icon" aria-label="အသစ်ရယူရန်" onClick={load}><RefreshCw /></Button></div>
      <p className="text-xs text-muted-foreground">App မှာ ပြ/မပြ၊ နေရာရွှေ့ခြင်းနှင့် ခေါင်းစဉ်ပြင်ခြင်းကို "ခေါင်းစဉ်များ" တွင် လုပ်နိုင်ပါသည်။</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Tabs defaultValue="posts">
        <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="posts">ယာဉ်လိုင်းများ</TabsTrigger><TabsTrigger value="chats">စကားပြော ({chats.length})</TabsTrigger></TabsList>
        <TabsContent value="posts"><BusGrid posts={posts} onSelect={setSel} />{!posts.length && <p className="py-6 text-center text-sm text-muted-foreground">ယာဉ်လိုင်း မရှိသေးပါ။</p>}</TabsContent>
        <TabsContent value="chats"><BusInbox chats={chats} refresh={load} /></TabsContent>
      </Tabs>
      <Dialog open={!!sel} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader><DialogTitle>ယာဉ်လိုင်း ပြင်မည်</DialogTitle><DialogDescription>အချက်အလက်နှင့် မှတ်ချက်များ</DialogDescription></DialogHeader>
          {sel && (
            <>
              <BusForm key={sel.id} label="ပြင်ဆင်ချက် သိမ်းမည်" initial={{ station: sel.station, depart_time: sel.depart_time, phone: sel.phone, viber: sel.viber, body: sel.body }} onSave={async (d) => { await updateBus(sel.id, d); toast.success("သိမ်းပြီးပါပြီ"); setSel(null); await load(); }} />
              <Button variant="destructive" onClick={async () => { if (!confirm("ဒီယာဉ်လိုင်းကို ဖျက်မလား။")) return; try { await deleteBus(sel.id); setSel(null); await load(); toast.success("ဖျက်ပြီးပါပြီ"); } catch { toast.error("ဖျက်မရပါ။"); } }}><Trash2 className="size-4" />ဖျက်မည်</Button>
              <BusComments postId={sel.id} admin />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
