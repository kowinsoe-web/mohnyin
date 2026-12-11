import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Pencil, Plus, Scale, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { enqueueAdminAction } from "@/lib/admin-offline-queue";
import { readCache, writeCache } from "@/lib/offline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { LawCommentItem, LawSectionItem } from "@/components/app/LawSectionsPage";

const MAX_CONTENT_CHARS = 25000;
const ADMIN_LAW_CACHE = "admin-law-sections-cache-v1";

export function LawSectionsPanel() {
  const [items, setItems] = useState<LawSectionItem[]>(
    () => readCache<LawSectionItem[]>(ADMIN_LAW_CACHE) ?? []
  );
  const [comments, setComments] = useState<LawCommentItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sectionNo, setSectionNo] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [secRes, comRes] = await Promise.all([
        (supabase.from("law_sections" as never) as unknown as {
          select: (cols: string) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: LawSectionItem[] | null;
              error: unknown;
            }>;
          };
        })
          .select("id, section_no, title, content, sort_order, is_active")
          .order("sort_order", { ascending: true }),
        (supabase.from("law_section_comments" as never) as unknown as {
          select: (cols: string) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: LawCommentItem[] | null;
              error: unknown;
            }>;
          };
        })
          .select("id, law_section_id, author_name, comment_text, created_at")
          .order("created_at", { ascending: false }),
      ]);

      if (!secRes.error && Array.isArray(secRes.data)) {
        setItems(secRes.data);
        writeCache(ADMIN_LAW_CACHE, secRes.data);
        if (!editingId) {
          setSortOrder(String(secRes.data.length + 1));
        }
      }
      if (!comRes.error && Array.isArray(comRes.data)) {
        setComments(comRes.data);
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
    setSectionNo("");
    setTitle("");
    setContent("");
    setSortOrder(String(nextOrder ?? items.length + 1));
  }

  function startEdit(item: LawSectionItem) {
    setEditingId(item.id);
    setSectionNo(item.section_no);
    setTitle(item.title ?? "");
    setContent(item.content);
    setSortOrder(String(item.sort_order));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanNo = sectionNo.trim();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const orderNum = Number(sortOrder) || items.length + 1;

    if (!cleanNo) {
      toast.info("ပုဒ်မနံပါတ် ထည့်သွင်းပါ။");
      return;
    }
    if (!cleanContent) {
      toast.info("အကြောင်းအရာ ထည့်သွင်းပါ။");
      return;
    }

    if (!navigator.onLine) {
      if (editingId) {
        enqueueAdminAction({
          table: "law_sections",
          action: "update",
          recordId: editingId,
          payload: {
            section_no: cleanNo,
            title: cleanTitle,
            content: cleanContent,
            sort_order: orderNum,
            updated_at: new Date().toISOString(),
          },
          label: `ဥပဒေပုဒ်မ ပြင်ဆင်မှု: ${cleanNo}`,
        });
        const nextItems = items.map((it) =>
          it.id === editingId
            ? { ...it, section_no: cleanNo, title: cleanTitle, content: cleanContent, sort_order: orderNum }
            : it
        );
        setItems(nextItems);
        writeCache(ADMIN_LAW_CACHE, nextItems);
        toast.success("📴 Offline ဖြင့် သိမ်းဆည်းပြီးပါပြီ။ အင်တာနက်ရလျှင် Auto တင်ပေးပါမည်။");
      } else {
        enqueueAdminAction({
          table: "law_sections",
          action: "insert",
          payload: {
            section_no: cleanNo,
            title: cleanTitle,
            content: cleanContent,
            sort_order: orderNum,
            is_active: true,
          },
          label: `ဥပဒေပုဒ်မ အသစ်: ${cleanNo}`,
        });
        const tempItem: LawSectionItem = {
          id: `offline-${Date.now()}`,
          section_no: cleanNo,
          title: cleanTitle,
          content: cleanContent,
          sort_order: orderNum,
          is_active: true,
        };
        const nextItems = [...items, tempItem];
        setItems(nextItems);
        writeCache(ADMIN_LAW_CACHE, nextItems);
        toast.success("📴 Offline ဖြင့် သိမ်းဆည်းပြီးပါပြီ။ အင်တာနက်ရလျှင် Auto တင်ပေးပါမည်။");
      }
      resetForm(items.length + (editingId ? 1 : 2));
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { error } = await (supabase.from("law_sections" as never) as unknown as {
          update: (row: Record<string, unknown>) => {
            eq: (col: string, val: string) => Promise<{ error: { message?: string } | null }>;
          };
        })
          .update({
            section_no: cleanNo,
            title: cleanTitle,
            content: cleanContent,
            sort_order: orderNum,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId);

        if (error) {
          toast.error(error.message ?? "ပြင်ဆင်မရပါ။");
          return;
        }
        toast.success("ပြင်ဆင်ပြီးပါပြီ။");
      } else {
        const { error } = await (supabase.from("law_sections" as never) as unknown as {
          insert: (row: Record<string, unknown>) => Promise<{ error: { message?: string } | null }>;
        }).insert({
          section_no: cleanNo,
          title: cleanTitle,
          content: cleanContent,
          sort_order: orderNum,
          is_active: true,
        });

        if (error) {
          toast.error(error.message ?? "တင်မရပါ။");
          return;
        }
        toast.success("တင်ပြီးပါပြီ။");
      }

      resetForm(items.length + (editingId ? 1 : 2));
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!navigator.onLine) {
      enqueueAdminAction({
        table: "law_sections",
        action: "delete",
        recordId: id,
        label: "ဥပဒေပုဒ်မ ဖျက်ရန်",
      });
      const nextItems = items.filter((it) => it.id !== id);
      setItems(nextItems);
      writeCache(ADMIN_LAW_CACHE, nextItems);
      if (editingId === id) resetForm(nextItems.length + 1);
      toast.info("📴 Offline ဖြင့် ဖျက်ရန် မှတ်ထားပြီးပါပြီ။");
      return;
    }

    const { error } = await (supabase.from("law_sections" as never) as unknown as {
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

  async function handleDeleteComment(commentId: string) {
    if (!navigator.onLine) {
      enqueueAdminAction({
        table: "law_section_comments",
        action: "delete",
        recordId: commentId,
        label: "ဥပဒေ Comment ဖျက်ရန်",
      });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.info("📴 Offline ဖြင့် ဖျက်ရန် မှတ်ထားပြီးပါပြီ။");
      return;
    }

    const { error } = await (supabase.from("law_section_comments" as never) as unknown as {
      delete: () => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
    })
      .delete()
      .eq("id", commentId);

    if (error) {
      toast.error("Comment ဖျက်မရပါ။");
      return;
    }
    toast.info("Comment ဖျက်ပြီးပါပြီ။");
    await loadAll();
  }

  const sectionTitleById = new Map(items.map((i) => [i.id, i.section_no]));

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="size-5 text-amber-600" />
            <h2 className="text-base font-extrabold text-foreground">
              {editingId ? "ဥပဒေပုဒ်မ ပြင်ဆင်ရန်" : "ဥပဒေရေးရာ ပုဒ်မအသစ်တင်ရန်"}
            </h2>
          </div>

          {editingId ? (
            <Button type="button" variant="outline" size="sm" onClick={() => resetForm()}>
              <X className="size-3.5" /> မပြင်တော့ပါ
            </Button>
          ) : null}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="law-no" className="text-xs font-bold">
                ပုဒ်မနံပါတ်အစဉ် *
              </Label>
              <Input
                id="law-no"
                type="text"
                value={sectionNo}
                onChange={(e) => setSectionNo(e.target.value)}
                placeholder="ဥပမာ - ပုဒ်မ (၁)"
                className="h-10 rounded-xl text-sm font-bold"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="law-title" className="text-xs font-bold">
                ခေါင်းစဉ်တို (စိတ်ကြိုက်)
              </Label>
              <Input
                id="law-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ဥပမာ - အကြောင်းအရာ ခေါင်းစဉ်"
                className="h-10 rounded-xl text-sm"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="law-order" className="text-xs font-bold">
                အစဉ်လိုက် နံပါတ် (1, 2, 3...)
              </Label>
              <Input
                id="law-order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-10 rounded-xl text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="law-content" className="font-bold">
                အကြောင်းအရာ (စာလုံး ၂၀,၀၀၀ အထိ ထည့်နိုင်သည်) *
              </Label>
              <span className="font-semibold text-muted-foreground">
                {content.length.toLocaleString("en-US")} / {MAX_CONTENT_CHARS.toLocaleString("en-US")}
              </span>
            </div>
            <Textarea
              id="law-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={MAX_CONTENT_CHARS}
              rows={12}
              placeholder="အကြောင်းအရာ အပြည့်အစုံကို ဤနေရာတွင် ထည့်သွင်းပါ..."
              className="rounded-xl text-sm leading-relaxed"
            />
          </div>

          <Button type="submit" disabled={saving} className="h-11 w-full gap-1.5 rounded-xl font-extrabold">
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
          တင်ထားပြီးသော ဥပဒေပုဒ်မများ ({items.length} ခု)
        </h3>

        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">ပုဒ်မ မရှိသေးပါ။</p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-border bg-background p-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                      #{item.sort_order} · {item.section_no}
                    </span>
                    {item.title ? (
                      <span className="text-xs font-bold text-foreground">{item.title}</span>
                    ) : null}
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{item.content}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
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

      <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">
          <MessageSquare className="size-4 text-primary" />
          User များ၏ Comment များ ({comments.length} ခု)
        </h3>

        {comments.length === 0 ? (
          <p className="text-xs text-muted-foreground">Comment မရှိသေးပါ။</p>
        ) : (
          <div className="space-y-2">
            {comments.map((c) => (
              <div
                key={c.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-border bg-background p-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-extrabold text-primary">
                      {sectionTitleById.get(c.law_section_id) ?? "ပုဒ်မ"}
                    </span>
                    <span className="text-xs font-bold text-foreground">{c.author_name}</span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">
                    {c.comment_text}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Comment ဖျက်မည်"
                  onClick={() => void handleDeleteComment(c.id)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
