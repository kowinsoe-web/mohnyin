import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { updateTravelPost, type TravelPost } from "@/lib/travel";
import { TRAVEL_TOWNS, textLength, validateTravel, type TravelDraft } from "@/lib/travel-rules";

export function TravelPostEditor({ post, onClose, onSaved }: { post: TravelPost; onClose: () => void; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<TravelDraft>({ town: post.town, name: post.name, category: post.category, description: post.description, phone: post.phone, viber: post.viber, facebook_url: post.facebook_url });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const issue = validateTravel(draft);
    if (issue) { setError(issue); return; }
    setBusy(true); setError("");
    try {
      await updateTravelPost(post.id, draft);
      await onSaved();
      toast.success("ကြော်ငြာ ပြင်ဆင်ပြီးပါပြီ။");
      onClose();
    } catch { setError("ကြော်ငြာ ပြင်ဆင်မရပါ။ ပြန်ကြိုးစားပါ။"); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>လမ်းညွှန်ကြော်ငြာ ပြင်မည်</DialogTitle><DialogDescription className="break-words">{post.name}</DialogDescription></DialogHeader><form onSubmit={save} className="space-y-4"><div className="space-y-2"><Label htmlFor="edit-travel-town">မြို့အမည်</Label><select id="edit-travel-town" required disabled={busy} value={draft.town} onChange={e => setDraft({ ...draft, town: e.target.value })} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">မြို့ရွေးပါ</option>{TRAVEL_TOWNS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
    {([{ key: "name", label: "အမည်", type: "text", required: true }, { key: "category", label: "အမျိုးအစား", type: "text", required: true }, { key: "phone", label: "ဆက်သွယ်ရန် ဖုန်း", type: "tel", required: true }, { key: "viber", label: "Viber", type: "tel" }, { key: "facebook_url", label: "Facebook URL", type: "url" }] as const).map(field => <div key={field.key} className="space-y-2"><Label htmlFor={`edit-travel-${field.key}`}>{field.label}</Label><Input id={`edit-travel-${field.key}`} type={field.type} required={"required" in field && field.required} disabled={busy} maxLength={field.key === "facebook_url" ? 500 : 100} value={draft[field.key]} onChange={e => setDraft({ ...draft, [field.key]: e.target.value })} /></div>)}
    <div className="space-y-2"><Label htmlFor="edit-travel-description">ကြော်ငြာစာသား</Label><Textarea id="edit-travel-description" rows={6} required disabled={busy} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /><p className="text-right text-xs text-muted-foreground">{textLength(draft.description)} / ၁၀၀၀</p></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>ပယ်ဖျက်မည်</Button><Button type="submit" disabled={busy}><Save className="size-4" />{busy ? "သိမ်းနေသည်…" : "သိမ်းမည်"}</Button></div>
  </form></DialogContent></Dialog>;
}