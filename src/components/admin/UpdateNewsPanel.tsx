import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Flame,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { enqueueAdminAction } from "@/lib/admin-offline-queue";
import { readCache, writeCache } from "@/lib/offline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { UpdateNewsItem } from "@/components/app/UpdateNewsPage";

const MAX_CONTENT_CHARS = 25000;
const ADMIN_UPDATE_NEWS_CACHE = "admin-update-news-cache-v1";

const COLOR_OPTIONS = [
  { key: "fuchsia", label: "အနီရဲရောင်" },
  { key: "emerald", label: "မြစိမ်းရောင်" },
  { key: "amber", label: "ရွှေလိမ္မော်ရောင်" },
  { key: "blue", label: "နီလာပြာရောင်" },
  { key: "rainbow", label: "သက်တံရောင်စုံ" },
];

export function UpdateNewsPanel() {
  const [items, setItems] = useState<UpdateNewsItem[]>(
    () => readCache<UpdateNewsItem[]>(ADMIN_UPDATE_NEWS_CACHE) ?? []
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [titleColor, setTitleColor] = useState("fuchsia");
  const [content, setContent] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [isVisible, setIsVisible] = useState(true);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const { data, error } = await (supabase.from("update_news" as never) as unknown as {
        select: (cols: string) => {
          order: (col: string, opts: { ascending: boolean }) => Promise<{
            data: UpdateNewsItem[] | null;
            error: unknown;
          }>;
        };
      })
        .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible")
        .order("sort_order", { ascending: true });

      if (!error && Array.isArray(data)) {
        setItems(data);
        writeCache(ADMIN_UPDATE_NEWS_CACHE, data);
        if (!editingId) {
          setSortOrder(String(data.length + 1));
        }
      }
    } catch {
      // Offline cache will be used
    }
  }, [editingId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function resetForm(nextOrder?: number) {
    setEditingId(null);
    setTitle("");
    setTitleColor("fuchsia");
    setContent("");
    setWebsiteUrl("");
    setAudioUrl("");
    setIsVisible(true);
    setSortOrder(String(nextOrder ?? items.length + 1));
  }

  function startEdit(item: UpdateNewsItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setTitleColor(item.title_color || "fuchsia");
    setContent(item.content || "");
    setWebsiteUrl(item.website_url || "");
    setAudioUrl(item.audio_url || "");
    setSortOrder(String(item.sort_order));
    setIsVisible(item.is_visible);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleAudioFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!navigator.onLine) {
      toast.info("အသံဖိုင် Upload တင်ရန် အင်တာနက် ချိတ်ဆက်ထားရန် လိုအပ်ပါသည်။");
      return;
    }
    setUploadingAudio(true);
    try {
      const ext = file.name.split(".").pop() || "mp3";
      const filePath = `update-news/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        toast.error(`အသံဖိုင် တင်မရပါ: ${uploadError.message}`);
        return;
      }

      const { data: pub } = supabase.storage.from("media").getPublicUrl(filePath);
      if (pub?.publicUrl) {
        setAudioUrl(pub.publicUrl);
        toast.success("အသံဖိုင် တင်ပြီးပါပြီ။");
      }
    } finally {
      setUploadingAudio(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const cleanUrl = websiteUrl.trim();
    const cleanAudio = audioUrl.trim();
    const orderNum = Number(sortOrder) || items.length + 1;

    if (!cleanTitle) {
      toast.info("ခေါင်းစဉ် ထည့်သွင်းပါ။");
      return;
    }

    if (!cleanContent && !cleanUrl && !cleanAudio) {
      toast.info("စာသား၊ Website လင့်ခ် သို့မဟုတ် အသံဖိုင် တစ်ခုခု ထည့်သွင်းပါ။");
      return;
    }

    const payload = {
      title: cleanTitle,
      title_color: titleColor,
      content: cleanContent,
      website_url: cleanUrl,
      audio_url: cleanAudio,
      sort_order: orderNum,
      is_visible: isVisible,
      updated_at: new Date().toISOString(),
    };

    // Offline Mode Handling
    if (!navigator.onLine) {
      if (editingId) {
        enqueueAdminAction({
          table: "update_news",
          action: "update",
          recordId: editingId,
          payload,
          label: `BREAKING NEWS ပြင်ဆင်မှု: ${cleanTitle}`,
        });
        const nextItems = items.map((it) =>
          it.id === editingId ? { ...it, ...payload } : it
        );
        setItems(nextItems);
        writeCache(ADMIN_UPDATE_NEWS_CACHE, nextItems);
        toast.success("📴 Offline ဖြင့် သိမ်းဆည်းပြီးပါပြီ။ အင်တာနက်ရလျှင် Auto တင်ပေးပါမည်။");
      } else {
        enqueueAdminAction({
          table: "update_news",
          action: "insert",
          payload,
          label: `BREAKING NEWS အသစ်: ${cleanTitle}`,
        });
        const tempItem: UpdateNewsItem = {
          id: `offline-${Date.now()}`,
          ...payload,
        };
        const nextItems = [...items, tempItem];
        setItems(nextItems);
        writeCache(ADMIN_UPDATE_NEWS_CACHE, nextItems);
        toast.success("📴 Offline ဖြင့် သိမ်းဆည်းပြီးပါပြီ။ အင်တာနက်ရလျှင် Auto တင်ပေးပါမည်။");
      }
      resetForm(items.length + (editingId ? 1 : 2));
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { error } = await (supabase.from("update_news" as never) as unknown as {
          update: (row: Record<string, unknown>) => {
            eq: (col: string, val: string) => Promise<{ error: { message?: string } | null }>;
          };
        })
          .update(payload)
          .eq("id", editingId);

        if (error) {
          toast.error(error.message ?? "ပြင်ဆင်မရပါ။");
          return;
        }
        toast.success("BREAKING NEWS ပြင်ဆင်ပြီးပါပြီ။");
      } else {
        const { error } = await (supabase.from("update_news" as never) as unknown as {
          insert: (row: Record<string, unknown>) => Promise<{ error: { message?: string } | null }>;
        }).insert(payload);

        if (error) {
          toast.error(error.message ?? "တင်မရပါ။");
          return;
        }
        toast.success("BREAKING NEWS အသစ်တင်ပြီးပါပြီ။");
      }

      resetForm(items.length + (editingId ? 1 : 2));
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVisibility(item: UpdateNewsItem) {
    const nextVisible = !item.is_visible;

    if (!navigator.onLine) {
      enqueueAdminAction({
        table: "update_news",
        action: "update",
        recordId: item.id,
        payload: { is_visible: nextVisible, updated_at: new Date().toISOString() },
        label: `BREAKING NEWS ပြ/ဖျောက်: ${item.title}`,
      });
      const nextItems = items.map((it) =>
        it.id === item.id ? { ...it, is_visible: nextVisible } : it
      );
      setItems(nextItems);
      writeCache(ADMIN_UPDATE_NEWS_CACHE, nextItems);
      toast.success("📴 Offline ဖြင့် မှတ်ထားပြီးပါပြီ။ အင်တာနက်ရလျှင် Auto ပြောင်းပေးပါမည်။");
      return;
    }

    const { error } = await (supabase.from("update_news" as never) as unknown as {
      update: (row: Record<string, unknown>) => {
        eq: (col: string, val: string) => Promise<{ error: unknown }>;
      };
    })
      .update({ is_visible: nextVisible, updated_at: new Date().toISOString() })
      .eq("id", item.id);

    if (error) {
      toast.error("ပြောင်းလဲမရပါ။");
      return;
    }
    toast.success(nextVisible ? "App မှာ ပြသရန် ဖွင့်လိုက်ပါပြီ။" : "App မှာ မပြရန် ပိတ်လိုက်ပါပြီ။");
    await loadAll();
  }

  async function handleDelete(id: string) {
    if (!navigator.onLine) {
      enqueueAdminAction({
        table: "update_news",
        action: "delete",
        recordId: id,
        label: "BREAKING NEWS ဖျက်ရန်",
      });
      const nextItems = items.filter((it) => it.id !== id);
      setItems(nextItems);
      writeCache(ADMIN_UPDATE_NEWS_CACHE, nextItems);
      if (editingId === id) resetForm(nextItems.length + 1);
      toast.info("📴 Offline ဖြင့် ဖျက်ရန် မှတ်ထားပြီးပါပြီ။");
      return;
    }

    const { error } = await (supabase.from("update_news" as never) as unknown as {
      delete: () => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
    })
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("ဖျက်မရပါ။");
      return;
    }
    if (editingId === id) {
      resetForm(items.length);
    }
    toast.info("ဖျက်ပြီးပါပြီ။");
    await loadAll();
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="size-5 text-red-600" />
            <h2 className="text-base font-extrabold text-foreground">
              {editingId ? "BREAKING NEWS ပြင်ဆင်ရန်" : "BREAKING NEWS အသစ်တင်ရန်"}
            </h2>
          </div>

          {editingId ? (
            <Button type="button" variant="outline" size="sm" onClick={() => resetForm()}>
              <X className="size-3.5" /> မပြင်တော့ပါ
            </Button>
          ) : null}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 p-3">
            <div>
              <p className="text-xs font-extrabold text-foreground">App မှာ ပြမယ် / မပြဘူး</p>
              <p className="text-[11px] text-muted-foreground">
                ဖွင့်ထားမှသာ User များ၏ App တွင် မြင်ရပါမည်။
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant={isVisible ? "default" : "outline"}
              onClick={() => setIsVisible((v) => !v)}
              className="gap-1.5 font-extrabold"
            >
              {isVisible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              {isVisible ? "App မှာ ပြမယ်" : "မပြဘူး (ပိတ်ထားသည်)"}
            </Button>
          </div>

          <div className="space-y-1">
            <Label htmlFor="un-title" className="text-xs font-bold">
              ခေါင်းစဉ် (User မှာ ခေါင်းစဉ်ရောင်စုံ အရင်ပြပါမည်) *
            </Label>
            <Input
              id="un-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="သတင်းခေါင်းစဉ် ရေးထည့်ပါ..."
              className="h-11 rounded-xl text-sm font-bold"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="un-color" className="text-xs font-bold">
                ခေါင်းစဉ် စာသားအရောင်
              </Label>
              <select
                id="un-color"
                value={titleColor}
                onChange={(e) => setTitleColor(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-bold"
              >
                {COLOR_OPTIONS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="un-order" className="text-xs font-bold">
                အစဉ်လိုက် နံပါတ် (1, 2, 3...)
              </Label>
              <Input
                id="un-order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-10 rounded-xl text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="un-url" className="text-xs font-bold">
              Website လင့်ခ် (လင့်ခ်ပဲ သီးသန့်ထည့်လိုပါက အောက်ကစာသားကွက် ချန်ထားနိုင်သည်)
            </Label>
            <Input
              id="un-url"
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example.com"
              className="h-10 rounded-xl text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="un-audio" className="text-xs font-bold">
              အသံဖိုင် (MP3 / Audio ဖိုင် တင်ရန် သို့မဟုတ် လင့်ခ်ထည့်ရန်)
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="un-audio"
                type="url"
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="https://... (သို့မဟုတ် ဘေးခလုတ်မှ အသံဖိုင်ရွေးတင်ပါ)"
                className="h-10 flex-1 rounded-xl text-sm"
              />
              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-input bg-secondary px-3.5 text-xs font-extrabold text-secondary-foreground hover:opacity-90">
                <Upload className="size-4" />
                {uploadingAudio ? "တင်နေသည်..." : "အသံဖိုင်ရွေးမည်"}
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  disabled={uploadingAudio}
                  onChange={(e) => void handleAudioFileUpload(e)}
                />
              </label>
            </div>
            {audioUrl ? (
              <div className="flex items-center gap-2 pt-1">
                <Volume2 className="size-4 shrink-0 text-primary" />
                <audio controls src={audioUrl} className="h-9 flex-1" />
                <Button type="button" variant="ghost" size="sm" onClick={() => setAudioUrl("")}>
                  ဖြုတ်မည်
                </Button>
              </div>
            ) : null}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="un-content" className="font-bold">
                စာသား အပြည့်အစုံ (စာလုံး ၂၀,၀၀၀ အထိ ထည့်နိုင်သည်)
              </Label>
              <span className="font-semibold text-muted-foreground">
                {content.length.toLocaleString("en-US")} / {MAX_CONTENT_CHARS.toLocaleString("en-US")}
              </span>
            </div>
            <Textarea
              id="un-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={MAX_CONTENT_CHARS}
              rows={10}
              placeholder="အကြောင်းအရာ စာသား အပြည့်အစုံကို ဤနေရာတွင် ထည့်သွင်းပါ..."
              className="rounded-xl text-sm leading-relaxed"
            />
          </div>

          <Button type="submit" disabled={saving || uploadingAudio} className="h-11 w-full gap-1.5 rounded-xl font-extrabold">
            <Plus className="size-4" />
            {saving
              ? "သိမ်းဆည်းနေပါသည်..."
              : editingId
                ? "ပြင်ဆင်ချက်ကို သိမ်းမည်"
                : "တင်မည်"}
          </Button>
        </form>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h3 className="text-sm font-extrabold text-foreground">
          တင်ထားပြီးသော BREAKING NEWS များ ({items.length} ခု)
        </h3>

        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">သတင်း မရှိသေးပါ။</p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-red-500/15 px-2 py-0.5 text-[11px] font-extrabold text-red-700 dark:text-red-300">
                      #{item.sort_order}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-extrabold ${
                        item.is_visible
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {item.is_visible ? "App မှာ ပြနေသည်" : "ပိတ်ထားသည်"}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-foreground">{item.title}</p>
                  {item.website_url ? (
                    <p className="truncate text-[11px] text-blue-600">{item.website_url}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={item.is_visible ? "secondary" : "outline"}
                    onClick={() => void handleToggleVisibility(item)}
                    className="h-8 gap-1 text-[11px] font-bold"
                  >
                    {item.is_visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                    {item.is_visible ? "ပြမယ်" : "မပြဘူး"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="ပြင်မည်"
                    onClick={() => startEdit(item)}
                  >
                    <Pencil className="size-4 text-primary" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="ဖျက်မည်"
                    onClick={() => void handleDelete(item.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
