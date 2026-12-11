import { useEffect, useState } from "react";
import { ImagePlus, Send } from "lucide-react";
import { toast } from "sonner";
import { QUEUED_MESSAGE } from "@/lib/outbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_SHOPPING_DRAFT, extractPriceFromText, shoppingLength, shoppingValues, validateShoppingPhoto, type ShoppingDraft } from "@/lib/shopping-rules";

export function ShoppingForm({ initial = EMPTY_SHOPPING_DRAFT, imageUrl, editing = false, onSave }: { initial?: ShoppingDraft; imageUrl?: string; editing?: boolean; onSave: (draft: ShoppingDraft, file: File | null) => Promise<unknown> }) {
  const [draft, setDraft] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(imageUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const parsed = shoppingValues(draft);
      if (!editing && !file) throw new Error("ဓာတ်ပုံ ထည့်ပါ။");
      setBusy(true);
      const nextDraft: ShoppingDraft = {
        ...draft,
        price: String(parsed.price || extractPriceFromText(draft.description)),
        phone: parsed.phone,
        viber: parsed.viber,
        description: parsed.description,
      };
      if ((await onSave(nextDraft, file)) === "queued") toast.info(QUEUED_MESSAGE);
      if (!editing) {
        setDraft(EMPTY_SHOPPING_DRAFT);
        setFile(null);
        setPreview(undefined);
      }
    } catch (err) {
      setError(err instanceof Error && !err.message.startsWith("[") ? err.message : "မသိမ်းနိုင်ပါ။ အချက်အလက်နဲ့ အင်တာနက်ကို စစ်ပြီး ပြန်ကြိုးစားပါ။");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {preview && <img src={preview} alt="Shopping ပုံ" className="max-h-64 w-full rounded-lg bg-muted object-contain" />}
      <div className="space-y-2">
        <Label htmlFor="shopping-photo" className="flex items-center gap-2">
          <ImagePlus className="size-4" />ဓာတ်ပုံ
        </Label>
        <Input
          id="shopping-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const next = e.target.files?.[0];
            if (!next) return;
            try {
              validateShoppingPhoto(next);
              setFile(next);
              setError("");
            } catch (err) {
              setError(err instanceof Error ? err.message : "ပုံ စစ်ဆေးပါ။");
              e.target.value = "";
            }
          }}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="shopping-description">အကြောင်းအရာ</Label>
        <Textarea
          id="shopping-description"
          rows={7}
          required
          placeholder={"ပစ္စည်းအမည်၊ ဈေးနှုန်း (ဥပမာ - ၂၀၀၀ကျပ်၊ ၉၅၀၀၊ 89000)၊ ဖုန်းနံပါတ်နှင့် Website / Facebook လင့်ခ်များကို တစ်ခါတည်း ရေးတင်နိုင်ပါသည်။"}
          value={draft.description}
          onChange={(e) => {
            if (shoppingLength(e.target.value) <= 500) setDraft({ ...draft, description: e.target.value });
          }}
        />
        <p className="text-right text-xs text-muted-foreground">{shoppingLength(draft.description)} / ၅၀၀</p>
      </div>

      {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
      <Button className="min-h-11 w-full" type="submit" disabled={busy}>
        <Send className="size-4" />{busy ? "သိမ်းနေသည်…" : editing ? "ပြင်ဆင်ချက် သိမ်းမည်" : "ပို့စ်တင်မယ်"}
      </Button>
    </form>
  );
}

export function ShoppingMessageForm({ onSend, requireName = false, label = "စာပို့မည်" }: { onSend: (name: string, body: string) => Promise<unknown>; requireName?: boolean; label?: string }) {
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          if ((await onSend(name, body)) === "queued") toast.info(QUEUED_MESSAGE);
          setBody("");
        } catch (err) {
          setError(err instanceof Error && err.message && !err.message.startsWith("[") ? err.message : "စာမပို့နိုင်ပါ။ ပြန်ကြိုးစားပါ။");
        } finally {
          setBusy(false);
        }
      }}
    >
      {requireName && (
        <Label>
          သင့်အမည်
          <Input aria-label="သင့်အမည်" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </Label>
      )}
      <Label>
        စာသား
        <Textarea aria-label="စာသား" required rows={3} value={body} onChange={(e) => { if (shoppingLength(e.target.value) <= 500) setBody(e.target.value); }} />
      </Label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy || !body.trim() || (requireName && !name.trim())}>
        <Send className="size-4" />{busy ? "ပို့နေသည်…" : label}
      </Button>
    </form>
  );
}
