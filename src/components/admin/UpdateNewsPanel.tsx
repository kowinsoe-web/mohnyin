import { useCallback, useEffect, useState } from "react";
import {
  Flame,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { readCache, writeCache } from "@/lib/offline";
import type { UpdateNewsItem } from "@/components/app/UpdateNewsPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const CACHE_KEY = "admin-update-news-v3";

const COLOR_OPTIONS = [
  { value: "fuchsia", label: "အနီရဲရောင်" },
  { value: "amber", label: "ရွှေဝါရောင်" },
  { value: "blue", label: "အပြာရောင်" },
  { value: "emerald", label: "အစိမ်းရောင်" },
  { value: "rainbow", label: "သက်တံရောင်" },
];

function sortBreakingNews(list: UpdateNewsItem[]): UpdateNewsItem[] {
  return [...list].sort((a, b) => {
    const aStar = (a.sort_order ?? 0) > 0 ? 1 : 0;
    const bStar = (b.sort_order ?? 0) > 0 ? 1 : 0;
    if (aStar !== bStar) return bStar - aStar; // 🌟 ပြထားတာ အပေါ်ဆုံး
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime; // နောက်ဆုံးတင်တာ အပေါ်ဆုံး
  });
}

export function UpdateNewsPanel() {
  const [rows, setRows] = useState<UpdateNewsItem[]>(() =>
    sortBreakingNews(readCache<UpdateNewsItem[]>(CACHE_KEY) ?? [])
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [titleColor, setTitleColor] = useState("fuchsia");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase
        .from("update_news" as never)
        .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible, created_at")
        .order("sort_order", { ascending: false })
        .order("created_at", { ascending: false }) as unknown as Promise<{
        data: UpdateNewsItem[] | null;
        error: unknown;
      }>);
      if (!error && Array.isArray(data)) {
        const sorted = sortBreakingNews(data);
        setRows(sorted);
        writeCache(CACHE_KEY, sorted);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setTitleColor("fuchsia");
    setWebsiteUrl("");
    setAudioUrl("");
    setContent("");
    setIsPinned(false);
  }

  async function handleAudioUpload(file: File | undefined) {
    if (!file) return;
    setUploadingAudio(true);
    try {
      const ext = file.name.split(".").pop() || "mp3";
      const path = `breaking-news/${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("media")
        .upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("media").getPublicUrl(path);
      setAudioUrl(data.publicUrl);
      toast.success("အသံဖိုင် တင်ပြီးပါပြီ။");
    } catch {
      toast.error("အသံဖိုင် တင်၍ မရပါ။ လင့်ခ်တိုက်ရိုက် ထည့်နိုင်ပါသည်။");
    } finally {
      setUploadingAudio(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("သတင်းခေါင်းစဉ် ထည့်ပါ။");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        title_color: titleColor,
        website_url: websiteUrl.trim(),
        audio_url: audioUrl.trim(),
        content: content.trim(),
        sort_order: isPinned ? 1 : 0,
        is_visible: true,
      };

      if (editingId) {
        const { error } = await (supabase
          .from("update_news" as never)
          .update(payload as never)
          .eq("id", editingId) as unknown as Promise<{ error: { message?: string } | null }>);
        if (error) throw new Error(error.message || "ပြင်ဆင်မှု မအောင်မြင်ပါ။");
        toast.success("✅ သတင်း ပြင်ဆင်ပြီးပါပြီ။");
      } else {
        const { error } = await (supabase
          .from("update_news" as never)
          .insert(payload as never) as unknown as Promise<{ error: { message?: string } | null }>);
        if (error) throw new Error(error.message || "တင်၍ မရပါ။");
        toast.success("✅ BREAKING NEWS အသစ် တင်ပြီးပါပြီ (အပေါ်ဆုံးမှာ ပြပါမည်)။");
      }

      resetForm();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Database ချိတ်ဆက်မှု မအောင်မြင်ပါ။");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStar(row: UpdateNewsItem) {
    const nextPinned = !((row.sort_order ?? 0) > 0);
    const { error } = await (supabase
      .from("update_news" as never)
      .update({ sort_order: nextPinned ? 1 : 0 } as never)
      .eq("id", row.id) as unknown as Promise<{ error: { message?: string } | null }>);

    if (error) {
      toast.error("ပြောင်းလဲ၍ မရပါ။");
      return;
    }

    toast.success(
      nextPinned
        ? "🌟 ကြယ်ပွင့်ပြပြီး အပေါ်ဆုံးမှာ ထားပေးပါပြီ။"
        : "ကြယ်ပွင့် ဖြုတ်လိုက်ပါပြီ။"
    );
    await load();
  }

  async function handleDelete(id: string) {
    const { error } = await (supabase
      .from("update_news" as never)
      .delete()
      .eq("id", id) as unknown as Promise<{ error: { message?: string } | null }>);
    if (error) {
      toast.error("ဖျက်၍ မရပါ။");
      return;
    }
    toast.success("ဖျက်ပြီးပါပြီ။");
    await load();
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSave}
        className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-600">
            <Flame className="size-5" />
            <h2 className="text-base font-extrabold">
              {editingId ? "BREAKING NEWS ပြင်ဆင်ရန်" : "BREAKING NEWS အသစ်တင်ရန်"}
            </h2>
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        <p className="rounded-xl bg-muted/70 px-3 py-2 text-xs text-muted-foreground">
          နောက်ဆုံးတင်သည့် သတင်းသည် အပေါ်ဆုံးတွင် အလိုအလျောက် ပေါ်ပါမည်။ 🌟 ကြယ်ပွင့် နှိပ်ထားသည့် သတင်းကိုသာ အပေါ်ဆုံးတွင် အမြဲဦးစားပေး ပြပါမည်။
        </p>

        {/* Title */}
        <div className="space-y-1">
          <Label>ခေါင်းစဉ် (User မှာ ခေါင်းစဉ် ရောင်စုံ အရင်ပြပါမည်) *</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="သတင်းခေါင်းစဉ် ရေးထည့်ပါ"
          />
        </div>

        {/* Title Color */}
        <div className="space-y-1">
          <Label>ခေါင်းစဉ် စာသားအရောင်</Label>
          <select
            value={titleColor}
            onChange={(e) => setTitleColor(e.target.value)}
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-bold"
          >
            {COLOR_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Star Pin Toggle */}
        <button
          type="button"
          onClick={() => setIsPinned((v) => !v)}
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
            isPinned
              ? "border-amber-400 bg-amber-500/15 text-amber-800 dark:text-amber-300"
              : "border-border bg-muted/40 text-muted-foreground"
          }`}
        >
          <span className="flex items-center gap-2">
            <Star
              className={`size-4 ${
                isPinned ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
              }`}
            />
            🌟 အပေါ်ဆုံးတွင် ဦးစားပေး ပြထားမည်
          </span>
          <span>{isPinned ? "ဖွင့်ထားသည်" : "ပိတ်ထားသည်"}</span>
        </button>

        {/* Website Link */}
        <div className="space-y-1">
          <Label>
            Website လင့်ခ် (လင့်ခ်ပဲ သီးသန့် ထည့်လိုပါက အောက်ကစာသားကွက် ချန်ထားနိုင်သည်)
          </Label>
          <Input
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://example.com"
          />
        </div>

        {/* Audio File / Link */}
        <div className="space-y-1">
          <Label>အသံဖိုင် (MP3 / Audio ဖိုင် တင်ရန် သို့မဟုတ် လင့်ခ်ထည့်ရန်)</Label>
          <div className="flex items-center gap-2">
            <Input
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder="https://... (သို့မဟုတ် ဘေးခလုတ်ဖြင့် MP3 တင်ပါ)"
            />
            <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-input bg-secondary px-3 text-xs font-extrabold text-secondary-foreground hover:opacity-90">
              <Upload className="size-4" />
              {uploadingAudio ? "တင်နေ..." : "MP3"}
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => void handleAudioUpload(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-1">
          <Label>သတင်း အပြည့်အစုံ (ရှိလျှင် ရေးထည့်ရန်)</Label>
          <Textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="သတင်း အကြောင်းအရာ အပြည့်အစုံ..."
          />
        </div>

        <div className="flex gap-2 pt-1">
          <Button
            type="submit"
            disabled={saving}
            className="flex-1 gap-1.5 bg-red-600 font-extrabold text-white hover:bg-red-700"
          >
            <Plus className="size-4" />
            {editingId ? "ပြင်ဆင်မှု သိမ်းမည်" : "သတင်း တင်မည်"}
          </Button>
          {editingId ? (
            <Button type="button" variant="outline" onClick={resetForm}>
              မလုပ်တော့ပါ
            </Button>
          ) : null}
        </div>
      </form>

      {/* Posted News List */}
      <div className="space-y-2 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-foreground">
            တင်ထားသော သတင်းများ ({rows.length} ခု)
          </h3>
          <span className="text-[11px] font-semibold text-muted-foreground">
            🌟 နှိပ်၍ အပေါ်တင်ပါ
          </span>
        </div>

        <div className="divide-y divide-border">
          {rows.map((r) => {
            const starred = (r.sort_order ?? 0) > 0;
            return (
              <div
                key={r.id}
                className={`flex items-start justify-between gap-2 py-3 text-xs ${
                  starred ? "rounded-xl bg-amber-500/10 px-2" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    {starred ? (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                        🌟 အပေါ်ဆုံး
                      </span>
                    ) : null}
                    <p className="font-extrabold text-foreground">{r.title}</p>
                  </div>
                  {r.content ? (
                    <p className="line-clamp-2 text-[11px] text-muted-foreground">
                      {r.content}
                    </p>
                  ) : null}
                  {r.website_url ? (
                    <p className="truncate text-[11px] text-blue-600">{r.website_url}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={starred ? "ကြယ်ပွင့် ဖြုတ်ရန်" : "အပေါ်ဆုံးတင်ရန် ကြယ်ပွင့်ပြမည်"}
                    onClick={() => void handleToggleStar(r)}
                  >
                    <Star
                      className={`size-4 ${
                        starred
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground"
                      }`}
                    />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      setEditingId(r.id);
                      setTitle(r.title);
                      setTitleColor(r.title_color ?? "fuchsia");
                      setWebsiteUrl(r.website_url ?? "");
                      setAudioUrl(r.audio_url ?? "");
                      setContent(r.content ?? "");
                      setIsPinned((r.sort_order ?? 0) > 0);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <Pencil className="size-4 text-blue-600" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => void handleDelete(r.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
