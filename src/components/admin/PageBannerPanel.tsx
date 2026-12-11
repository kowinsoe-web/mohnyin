import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Music, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { uploadMedia } from "@/lib/admin-auth";
import { fetchPageBanner, savePageBanner } from "@/lib/page-banner";
import { EMPTY_BANNER, audioDisplayName, isAudioFile, MAX_BANNER_AUDIOS, MAX_BANNER_TEXT, validateBanner, type PageBannerData } from "@/lib/page-banner-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const PAGES = "အဝေးပြေး ယာဉ်လိုင်း၊ ပြည်သူ့အသံ၊ ခရီးသွားလမ်းညွှန်၊ Shopping၊ ဖုန်းနံပတ်များ";

/** Admin: one message bar + up to 5 MP3s, shown together on every guest page. */
export function PageBannerPanel() {
  const [draft, setDraft] = useState<PageBannerData>(EMPTY_BANNER);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"upload" | "save" | null>(null);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    fetchPageBanner()
      .then(setDraft)
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  /** Sound list changes are saved right away so the app gets them without a separate tap. */
  async function persistAudios(audios: PageBannerData["audios"], done: string) {
    const next = { ...draft, text: draft.text.trim(), audios };
    setDraft(next);
    const problem = validateBanner(next);
    if (problem) return toast.error(problem);
    try {
      await savePageBanner(next);
      toast.success(done);
    } catch (e) {
      toast.error(`သိမ်းမရပါ — ${(e as Error).message}`);
    }
  }

  async function upload(file: File) {
    if (draft.audios.length >= MAX_BANNER_AUDIOS) return toast.error(`MP3 ဖိုင် ${MAX_BANNER_AUDIOS} ခုအထိသာ ထည့်နိုင်ပါသည်။`);
    if (!isAudioFile(file)) return toast.error(`"${file.name}" က အသံဖိုင် မဟုတ်ပါ။ MP3 (သို့) အသံဖိုင်သာ ထည့်နိုင်ပါသည်။`);
    setBusy("upload");
    try {
      const url = await uploadMedia(file, "page-audio");
      const name = newName.trim() || audioDisplayName(file.name);
      await persistAudios([...draft.audios, { name, url }].slice(0, MAX_BANNER_AUDIOS), "အသံဖိုင် တင်ပြီး သိမ်းပြီးပါပြီ။");
      setNewName("");
    } catch (e) {
      toast.error(`အသံဖိုင် တင်မရပါ — ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  function move(i: number, dir: -1 | 1) {
    const a = [...draft.audios];
    const j = i + dir;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    void persistAudios(a, "နေရာ ရွှေ့ပြီးပါပြီ။");
  }

  function remove(i: number) {
    if (!window.confirm(`"${draft.audios[i].name}" ကို ဖျက်မလား?`)) return;
    void persistAudios(draft.audios.filter((_, k) => k !== i), "ဖျက်ပြီးပါပြီ။");
  }

  async function save() {
    const clean = { ...draft, text: draft.text.trim() };
    const problem = validateBanner(clean);
    if (problem) return toast.error(problem);
    setBusy("save");
    try {
      await savePageBanner(clean);
      setDraft(clean);
      toast.success("သိမ်းဆည်းပြီးပါပြီ။ စာမျက်နှာအားလုံးမှာ ပြပါမည်။");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">ရယူနေသည်…</p>;

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="font-bold">စာမျက်နှာများ၏ စာတန်း နှင့် MP3</h2>
        <p className="text-xs text-muted-foreground">{PAGES} — စာမျက်နှာအားလုံးမှာ တူတူ ပြပါမည်။</p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="pb-visible">App မှာ ပြမည်</Label>
        <Switch id="pb-visible" checked={draft.is_visible} onCheckedChange={(v) => setDraft({ ...draft, is_visible: v })} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pb-text">စာတန်း</Label>
        <Textarea id="pb-text" rows={4} maxLength={MAX_BANNER_TEXT} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value.slice(0, MAX_BANNER_TEXT) })} placeholder="User တွေကို ပြမည့် စာ" />
        <p className="text-right text-xs text-muted-foreground">{draft.text.length}/{MAX_BANNER_TEXT}</p>
      </div>

      <div className="space-y-1.5">
        <Label>ပြပုံ</Label>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant={draft.style === "marquee" ? "default" : "outline"} onClick={() => setDraft({ ...draft, style: "marquee" })}>စာတန်းပြေး</Button>
          <Button type="button" variant={draft.style === "plain" ? "default" : "outline"} onClick={() => setDraft({ ...draft, style: "plain" })}>ရိုးရိုးပြ</Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label>MP3 ဖိုင်များ ({draft.audios.length}/{MAX_BANNER_AUDIOS})</Label>
        {draft.audios.map((a, i) => (
          <div key={a.url} className="flex items-center gap-1.5 rounded-lg border border-border p-2">
            <Music className="size-4 shrink-0 text-primary" />
            <Input aria-label={`MP3 ${i + 1} နာမည်`} value={a.name} maxLength={80} onChange={(e) => setDraft({ ...draft, audios: draft.audios.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })}
              onBlur={() => void persistAudios(draft.audios.map((x) => ({ ...x, name: x.name.trim() || "MP3" })), "နာမည် ပြင်ပြီးပါပြီ။")} />
            <Button type="button" size="icon" variant="ghost" aria-label="အပေါ်ရွှေ့" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
            <Button type="button" size="icon" variant="ghost" aria-label="အောက်ရွှေ့" disabled={i === draft.audios.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
            <Button type="button" size="icon" variant="ghost" aria-label="ဖယ်ရှားရန်" onClick={() => remove(i)}><Trash2 className="size-4 text-destructive" /></Button>
          </div>
        ))}
        {draft.audios.length < MAX_BANNER_AUDIOS && (
          <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
            <Label htmlFor="pb-new-name">MP3 အသစ် တင်ရန်</Label>
            <Input id="pb-new-name" value={newName} maxLength={80} onChange={(e) => setNewName(e.target.value)} placeholder="နာမည် (မထည့်လဲရ)" />
            <Input id="pb-new-file" aria-label="MP3 / အသံဖိုင် ရွေးရန်" type="file" accept="audio/*" disabled={busy !== null}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
            {busy === "upload" && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" />တင်နေသည်…</p>}
          </div>
        )}
      </div>

      <Button className="w-full" onClick={save} disabled={busy !== null}>
        {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} သိမ်းမည်
      </Button>
    </div>
  );
}
