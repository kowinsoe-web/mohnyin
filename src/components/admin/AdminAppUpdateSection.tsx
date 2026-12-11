import { useCallback, useEffect, useState } from "react";
import { Plus, Rocket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AppUpdateLinkItem } from "@/components/app/AppUpdatePage";

export function AdminAppUpdateSection() {
  const [items, setItems] = useState<AppUpdateLinkItem[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    const { data, error } = await (supabase.from("app_update_links" as never) as unknown as {
      select: (cols: string) => {
        order: (col: string, opts: { ascending: boolean }) => Promise<{
          data: AppUpdateLinkItem[] | null;
          error: unknown;
        }>;
      };
    })
      .select("id, title, url, sort_order, is_active")
      .order("sort_order", { ascending: true });

    if (!error && Array.isArray(data)) {
      setItems(data);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanUrl = url.trim();
    if (!cleanTitle) {
      toast.info("App တွင် ပြသမည့် စာသား ထည့်သွင်းပါ။");
      return;
    }
    if (!cleanUrl) {
      toast.info("Download / Website လင့်ခ် ထည့်သွင်းပါ။");
      return;
    }

    setSaving(true);
    try {
      const { error } = await (supabase.from("app_update_links" as never) as unknown as {
        insert: (row: Record<string, unknown>) => Promise<{ error: { message?: string } | null }>;
      }).insert({
        title: cleanTitle,
        url: cleanUrl,
        sort_order: items.length + 1,
        is_active: true,
      });

      if (error) {
        toast.error(error.message ?? "သိမ်းဆည်းမရပါ။");
        return;
      }

      setTitle("");
      setUrl("");
      toast.success("ဗားရှင်းအသစ် စာသားနှင့် လင့်ခ် သိမ်းဆည်းပြီးပါပြီ။");
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const { error } = await (supabase.from("app_update_links" as never) as unknown as {
      delete: () => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
    })
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("ဖျက်မရပါ။");
      return;
    }
    toast.info("ဖျက်ပြီးပါပြီ။");
    await loadAll();
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <Rocket className="size-5 text-fuchsia-600" />
        <h2 className="text-base font-extrabold text-foreground">
          ဗားရှင်းအသစ်ရယူပါ (စာသားနှင့် Download လင့်ခ်)
        </h2>
      </div>

      <form onSubmit={(e) => void handleAdd(e)} className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="upd-title" className="text-xs font-bold">
            App တွင် User မြင်ရမည့် စာသား
          </Label>
          <Input
            id="upd-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ဥပမာ - ဗားရှင်းအသစ် (v2.5) ဒေါင်းလုဒ်ရယူရန် ဤနေရာကိုနှိပ်ပါ"
            className="h-11 rounded-xl text-sm font-bold"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="upd-url" className="text-xs font-bold">
            Download / Website လင့်ခ် (User ထိလိုက်ပါက ဤလင့်ခ်သို့ သွားပါမည်)
          </Label>
          <Input
            id="upd-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/app-download"
            className="h-11 rounded-xl text-sm"
          />
        </div>

        <Button type="submit" disabled={saving} className="h-11 w-full gap-1.5 rounded-xl font-extrabold">
          <Plus className="size-4" /> {saving ? "သိမ်းနေပါသည်..." : "စာသားနှင့် လင့်ခ် ထည့်သွင်းမည်"}
        </Button>
      </form>

      {items.length > 0 ? (
        <div className="space-y-2 pt-2">
          <p className="text-xs font-bold text-muted-foreground">လက်ရှိ ထည့်သွင်းထားသော စာရင်းများ</p>
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-foreground">{item.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{item.url}</p>
              </div>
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
          ))}
        </div>
      ) : null}
    </section>
  );
}
