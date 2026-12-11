import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { VoiceComments, VoiceForm, VoiceGrid, VoiceInbox } from "@/components/app/PublicVoice";
import { deleteVoice, fetchVoiceHistory, fetchVoicePosts, fetchVoiceVisible, setVoiceVisible, updateVoice, type VoiceChat, type VoicePost } from "@/lib/public-voice";

export function PublicVoicePanel() {
  const [visible, setVisible] = useState(true); const [posts, setPosts] = useState<VoicePost[]>([]); const [chats, setChats] = useState<VoiceChat[]>([]);
  const [sel, setSel] = useState<VoicePost | null>(null); const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { const [v, rows, h] = await Promise.all([fetchVoiceVisible(), fetchVoicePosts(), fetchVoiceHistory()]); setVisible(v); setPosts(rows); setChats(h.chats); setError(""); }
    catch { setError("ပြည်သူ့အသံ ရယူမရပါ။"); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-primary">ပြည်သူ့အသံ ({posts.length})</h2><Button variant="outline" size="icon" aria-label="အသစ်ရယူရန်" onClick={load}><RefreshCw /></Button></div>
      <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3">
        <Label htmlFor="voice-visible">App မှာ ပြမည် {visible ? "(ပြနေသည်)" : "(မပြပါ)"}</Label>
        <Switch id="voice-visible" checked={visible} onCheckedChange={async (v) => { try { await setVoiceVisible(v); await supabase.from("sections").update({ is_visible: v }).eq("key", "voice"); setVisible(v); toast.success(v ? "App မှာ ပြပါပြီ" : "App မှာ ဖျောက်ထားပါပြီ"); } catch { toast.error("မသိမ်းနိုင်ပါ။"); } }} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Tabs defaultValue="posts">
        <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="posts">ပို့စ်များ</TabsTrigger><TabsTrigger value="chats">စကားပြော ({chats.length})</TabsTrigger></TabsList>
        <TabsContent value="posts"><VoiceGrid posts={posts} onSelect={setSel} />{!posts.length && <p className="py-6 text-center text-sm text-muted-foreground">ပို့စ် မရှိသေးပါ။</p>}</TabsContent>
        <TabsContent value="chats"><VoiceInbox chats={chats} refresh={load} /></TabsContent>
      </Tabs>
      <Dialog open={!!sel} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader><DialogTitle>ပို့စ် ပြင်မည်</DialogTitle><DialogDescription>ပို့စ်နှင့် မှတ်ချက်များ</DialogDescription></DialogHeader>
          {sel && (
            <>
              <VoiceForm key={sel.id} label="ပြင်ဆင်ချက် သိမ်းမည်" initial={{ title: sel.title, name: sel.name, body: sel.body }} onSave={async (d) => { await updateVoice(sel.id, d); toast.success("သိမ်းပြီးပါပြီ"); setSel(null); await load(); }} />
              <Button variant="destructive" onClick={async () => { if (!confirm("ဒီပို့စ်ကို ဖျက်မလား။")) return; try { await deleteVoice(sel.id); setSel(null); await load(); } catch { toast.error("ဖျက်မရပါ။"); } }}><Trash2 className="size-4" />ပို့စ်ဖျက်မည်</Button>
              <VoiceComments postId={sel.id} admin />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
