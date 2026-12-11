import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AI_KNOWLEDGE_CHANGED } from "@/lib/admin-auto-answer";

type Row = { id: string; category: string; title: string; content: string; is_visible: boolean; sort_order: number };

const DEFAULT_CATS = [
  { v: "electricity", l: "လျှပ်စစ်မီးသတင်း" },
  { v: "road", l: "ကားလမ်းသတင်း" },
  { v: "phone", l: "ဖုန်းအင်တာနက်သတင်း" },
];

const NEW_CAT = "__new__";
const ALL = "__all__";
const sel = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";

const db = supabase as any;

const isPureUrl = (val: string) =>
  /^(?:https?:\/\/|www\.|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/)[^\s]+$/i.test(val.trim());

export function AiInfoPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [customCats, setCustomCats] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [cat, setCat] = useState("electricity");
  const [newCat, setNewCat] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [filter, setFilter] = useState(ALL);
  const [manage, setManage] = useState(false);
  const [moving, setMoving] = useState(false);

  const load = useCallback(async () => {
    const [{ data, error }, { data: catRow }] = await Promise.all([
      db.from("ai_info").select("*").order("sort_order", { ascending: true }).order("id", { ascending: true }),
      db.from("app_settings").select("value").eq("key", "ai_categories").maybeSingle(),
    ]);
    if (error) toast.error(error.message);
    setRows((data ?? []) as Row[]);
    const saved = (catRow?.value?.list as string[] | undefined) ?? [];
    setCustomCats(saved.filter((c) => typeof c === "string" && c.trim()));
    setHidden(((catRow?.value?.hidden as string[] | undefined) ?? []).filter((c) => typeof c === "string"));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cats = useMemo(() => {
    const labels = new Map<string, string>();
    for (const c of DEFAULT_CATS) if (!hidden.includes(c.v)) labels.set(c.v, c.l);
    for (const c of customCats) if (!labels.has(c)) labels.set(c, c);
    for (const r of rows) if (!labels.has(r.category)) labels.set(r.category, r.category);
    return [...labels.entries()].map(([v, l]) => ({ v, l }));
  }, [customCats, hidden, rows]);

  const labelOf = (v: string) => cats.find((c) => c.v === v)?.l ?? v;

  async function run(p: PromiseLike<{ error: any }>, ok = "သိမ်းပြီး") {
    const { error } = await p;
    if (error) toast.error(error.message);
    else {
      toast.success(ok);
      window.dispatchEvent(new Event(AI_KNOWLEDGE_CHANGED));
    }
    void load();
  }

  async function saveCats(list: string[], hid: string[]) {
    setCustomCats(list);
    setHidden(hid);
    const { error } = await db
      .from("app_settings")
      .upsert({ key: "ai_categories", value: { list, hidden: hid }, updated_at: new Date().toISOString() });
    if (error) toast.error(error.message);
  }

  /** Moves a news item up or down and persists the exact global sort_order for User view. */
  async function moveItem(itemId: string, dir: -1 | 1, scopeRows: Row[]) {
    if (moving) return;
    const localIdx = scopeRows.findIndex((r) => r.id === itemId);
    const targetLocalIdx = localIdx + dir;
    if (localIdx < 0 || targetLocalIdx < 0 || targetLocalIdx >= scopeRows.length) return;

    const neighborId = scopeRows[targetLocalIdx].id;
    const nextAll = [...rows];
    const idxA = nextAll.findIndex((r) => r.id === itemId);
    const idxB = nextAll.findIndex((r) => r.id === neighborId);
    if (idxA < 0 || idxB < 0) return;

    // Swap in the full ordered array
    [nextAll[idxA], nextAll[idxB]] = [nextAll[idxB], nextAll[idxA]];

    // Re-index sort_order cleanly (1, 2, 3...)
    const reindexed = nextAll.map((r, i) => ({ ...r, sort_order: i + 1 }));
    setRows(reindexed);
    setMoving(true);

    try {
      const updates = reindexed
        .filter((r, i) => r.sort_order !== rows[i]?.sort_order || r.id === itemId || r.id === neighborId)
        .map((r) => db.from("ai_info").update({ sort_order: r.sort_order }).eq("id", r.id));

      const results = await Promise.all(updates);
      const failed = results.find((res) => res.error);
      if (failed?.error) {
        toast.error(failed.error.message);
        await load();
        return;
      }
      toast.success(dir === -1 ? "အပေါ်သို့ ရွှေ့ပြီး" : "အောက်သို့ ရွှေ့ပြီး");
      window.dispatchEvent(new Event(AI_KNOWLEDGE_CHANGED));
    } finally {
      setMoving(false);
    }
  }

  async function addItem() {
    const category = cat === NEW_CAT ? newCat.trim() : cat;
    if (!category) {
      toast.error("အမျိုးအစားအမည် ထည့်ပါ");
      return;
    }
    const cleanTitle = title.trim();
    const cleanContent = text.trim();
    if (!cleanTitle && !cleanContent) {
      toast.error("ခေါင်းစဉ် သို့မဟုတ် စာသား/လင့်ခ် ထည့်ပါ");
      return;
    }
    if (!cleanContent) {
      toast.error("စာသား သို့မဟုတ် Website / Facebook / TikTok လင့်ခ် ထည့်ပါ");
      return;
    }

    const finalTitle = cleanTitle || (isPureUrl(cleanContent) ? cleanContent : Array.from(cleanContent).slice(0, 60).join(""));

    if (cat === NEW_CAT && !customCats.includes(category)) {
      await saveCats([...customCats, category], hidden.filter((h) => h !== category));
    }
    const maxOrder = rows.reduce((m, r) => Math.max(m, r.sort_order ?? 0), 0);
    await run(
      db.from("ai_info").insert({
        category,
        title: finalTitle,
        content: cleanContent,
        sort_order: maxOrder + 1,
      }),
    );
    setCat(category);
    setNewCat("");
    setTitle("");
    setText("");
  }

  async function renameCat(old: string) {
    const name = window.prompt("အမျိုးအစားအမည်သစ်", labelOf(old))?.trim();
    if (!name || name === labelOf(old)) return;
    if (cats.some((c) => c.v === name || c.l === name)) {
      toast.error("ဤအမည် ရှိပြီးသားပါ");
      return;
    }
    const { error } = await db.from("ai_info").update({ category: name }).eq("category", old);
    if (error) return toast.error(error.message);
    const isDefault = DEFAULT_CATS.some((d) => d.v === old);
    await saveCats(
      [...customCats.filter((c) => c !== old), name],
      isDefault ? [...new Set([...hidden, old])] : hidden,
    );
    if (filter === old) setFilter(name);
    if (cat === old) setCat(name);
    toast.success("အမည်ပြောင်းပြီး");
    void load();
  }

  async function deleteCat(old: string) {
    const count = rows.filter((r) => r.category === old).length;
    const others = cats.filter((c) => c.v !== old);
    let target: string | null = null;
    if (count > 0) {
      const opts = others.map((c, i) => `${i + 1}. ${c.l}`).join("\n");
      const ans = window.prompt(
        `"${labelOf(old)}" တွင် သတင်း ${count} ခုရှိသည်။\nရွှေ့မည့်အမျိုးအစား နံပါတ်ရိုက်ပါ (သတင်းများပါ ဖျက်လိုလျှင် 0)\n${opts}`,
      );
      if (ans === null) return;
      const n = Number(ans.trim());
      if (n === 0) {
        if (!window.confirm("သတင်းများအားလုံးပါ ဖျက်မှာ သေချာပါသလား?")) return;
      } else if (others[n - 1]) target = others[n - 1].v;
      else return toast.error("နံပါတ် မှားနေပါသည်");
      const { error } = target
        ? await db.from("ai_info").update({ category: target }).eq("category", old)
        : await db.from("ai_info").delete().eq("category", old);
      if (error) return toast.error(error.message);
    } else if (!window.confirm(`"${labelOf(old)}" ကို ဖျက်မလား?`)) return;
    const isDefault = DEFAULT_CATS.some((d) => d.v === old);
    await saveCats(customCats.filter((c) => c !== old), isDefault ? [...new Set([...hidden, old])] : hidden);
    if (filter === old) setFilter(ALL);
    if (cat === old) setCat(others[0]?.v ?? NEW_CAT);
    toast.success("ဖျက်ပြီး");
    void load();
  }

  const shown = filter === ALL ? cats : cats.filter((c) => c.v === filter);

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <Label>သတင်းအသစ်</Label>
        <select className={sel} value={cat} onChange={(e) => setCat(e.target.value)}>
          {cats.map((c) => (
            <option key={c.v} value={c.v}>{c.l}</option>
          ))}
          <option value={NEW_CAT}>+ အမျိုးအစားအသစ် ထည့်မည်</option>
        </select>
        {cat === NEW_CAT && (
          <input
            className={sel}
            maxLength={60}
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="အမျိုးအစားအသစ် (ဥပမာ - ရထားသတင်း)"
          />
        )}
        <input
          className={sel}
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ခေါင်းစဉ် ထည့်ပါ"
        />
        <Textarea
          rows={4}
          maxLength={3000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="စာသား ထည့်ပါ (သို့မဟုတ်) Website / Facebook / TikTok လင့်ခ်ပဲ ထည့်နိုင်ပါသည်"
        />
        <p className="text-[11px] text-muted-foreground">
          မှတ်ချက် - စာသားမပါဘဲ Website / Facebook / TikTok လင့်ခ်ချည်း ထည့်ပါက User က ခေါင်းစဉ်ကို ထိလိုက်သည်နှင့် ထိုလင့်ခ် တိုက်ရိုက် ပွင့်ပါမည်။
        </p>
        <Button onClick={() => void addItem()}>
          <Plus className="size-4" /> တင်မည်
        </Button>
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <div className="flex items-center justify-between">
          <Label>အမျိုးအစား စီမံရန်</Label>
          <Button size="sm" variant="outline" onClick={() => setManage((m) => !m)}>
            {manage ? "ပိတ်မည်" : "ဖွင့်မည်"}
          </Button>
        </div>
        {manage &&
          cats.map((c) => (
            <div key={c.v} className="flex items-center gap-2 text-sm">
              <span className="flex-1 truncate">
                {c.l} <span className="text-xs text-muted-foreground">({rows.filter((r) => r.category === c.v).length})</span>
              </span>
              <Button size="icon" variant="outline" onClick={() => void renameCat(c.v)} aria-label="အမည်ပြောင်း">
                <Pencil className="size-4" />
              </Button>
              <Button size="icon" variant="destructive" onClick={() => void deleteCat(c.v)} aria-label="ဖျက်">
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
      </div>

      <div className="space-y-1">
        <Label>အမျိုးအစားအလိုက် စစ်ထုတ်ရန်</Label>
        <select className={sel} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value={ALL}>အားလုံး ({rows.length})</option>
          {cats.map((c) => (
            <option key={c.v} value={c.v}>
              {c.l} ({rows.filter((r) => r.category === c.v).length})
            </option>
          ))}
        </select>
      </div>

      {/* အားလုံး ရွေးထားချိန်တွင် User ဘက်၌ ပေါ်မည့် အပေါ်အောက် အစီအစဉ်အတိုင်း တစ်စုတည်း စီနိုင်မည် */}
      {filter === ALL ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">User တွင် ပြသမည့် အစီအစဉ် ({rows.length})</h3>
            <span className="text-[11px] text-muted-foreground">↑ ↓ နှိပ်၍ အပေါ်အောက် စီပါ</span>
          </div>
          {rows.length === 0 && <p className="text-xs text-muted-foreground">မရှိသေးပါ</p>}
          {rows.map((r, idx) => (
            <div key={r.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-bold text-primary">
                  {idx + 1}
                </span>
                <input
                  className={sel}
                  maxLength={200}
                  key={`${r.id}-title-${r.title}`}
                  defaultValue={r.title ?? ""}
                  onBlur={(e) =>
                    e.target.value !== (r.title ?? "") &&
                    run(db.from("ai_info").update({ title: e.target.value }).eq("id", r.id))
                  }
                  placeholder="ခေါင်းစဉ်"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-9 shrink-0"
                  disabled={idx === 0 || moving}
                  onClick={() => void moveItem(r.id, -1, rows)}
                  title="အပေါ်သို့ ရွှေ့ရန်"
                  aria-label="အပေါ်သို့ ရွှေ့ရန်"
                >
                  <ArrowUp className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-9 shrink-0"
                  disabled={idx === rows.length - 1 || moving}
                  onClick={() => void moveItem(r.id, 1, rows)}
                  title="အောက်သို့ ရွှေ့ရန်"
                  aria-label="အောက်သို့ ရွှေ့ရန်"
                >
                  <ArrowDown className="size-4" />
                </Button>
              </div>
              {isPureUrl(r.content ?? "") && (
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <ExternalLink className="size-3" /> လင့်ခ်သီးသန့်
                  </span>
                </div>
              )}
              <Textarea
                key={`${r.id}-content-${r.content}`}
                rows={3}
                maxLength={3000}
                defaultValue={r.content}
                placeholder="စာသား သို့မဟုတ် Website / Facebook / TikTok လင့်ခ်"
                onBlur={(e) =>
                  e.target.value !== r.content && run(db.from("ai_info").update({ content: e.target.value }).eq("id", r.id))
                }
              />
              <div className="flex items-center gap-2 text-xs">
                <span>အမျိုးအစား</span>
                <select
                  className="h-8 flex-1 rounded-md border border-input bg-background px-2 text-xs"
                  value={r.category}
                  onChange={(e) =>
                    run(db.from("ai_info").update({ category: e.target.value }).eq("id", r.id), "ရွှေ့ပြီး")
                  }
                >
                  {cats.map((o) => (
                    <option key={o.v} value={o.v}>{o.l}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Switch
                  checked={r.is_visible}
                  onCheckedChange={(v) => run(db.from("ai_info").update({ is_visible: v }).eq("id", r.id))}
                />
                {r.is_visible ? "AI သုံးမည်" : "AI မသုံးပါ"}
                <Button
                  variant="destructive"
                  size="icon"
                  aria-label="AI သတင်း ဖျက်မည်"
                  className="ml-auto"
                  onClick={() => { if (window.confirm("ဤသတင်းကို ဖျက်မလား?")) void run(db.from("ai_info").delete().eq("id", r.id), "ဖျက်ပြီး"); }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        shown.map((c) => {
          const catRows = rows.filter((r) => r.category === c.v);
          return (
            <div key={c.v} className="space-y-2">
              <h3 className="text-sm font-bold">{c.l}</h3>
              {catRows.length === 0 && <p className="text-xs text-muted-foreground">မရှိသေးပါ</p>}
              {catRows.map((r, idx) => (
                <div key={r.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-bold text-primary">
                      {idx + 1}
                    </span>
                    <input
                      className={sel}
                      maxLength={200}
                      key={`${r.id}-title-${r.title}`}
                      defaultValue={r.title ?? ""}
                      onBlur={(e) =>
                        e.target.value !== (r.title ?? "") &&
                        run(db.from("ai_info").update({ title: e.target.value }).eq("id", r.id))
                      }
                      placeholder="ခေါင်းစဉ်"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="size-9 shrink-0"
                      disabled={idx === 0 || moving}
                      onClick={() => void moveItem(r.id, -1, catRows)}
                      title="အပေါ်သို့ ရွှေ့ရန်"
                      aria-label="အပေါ်သို့ ရွှေ့ရန်"
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="size-9 shrink-0"
                      disabled={idx === catRows.length - 1 || moving}
                      onClick={() => void moveItem(r.id, 1, catRows)}
                      title="အောက်သို့ ရွှေ့ရန်"
                      aria-label="အောက်သို့ ရွှေ့ရန်"
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                  </div>
                  {isPureUrl(r.content ?? "") && (
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        <ExternalLink className="size-3" /> လင့်ခ်သီးသန့်
                      </span>
                    </div>
                  )}
                  <Textarea
                    key={`${r.id}-content-${r.content}`}
                    rows={3}
                    maxLength={3000}
                    defaultValue={r.content}
                    placeholder="စာသား သို့မဟုတ် Website / Facebook / TikTok လင့်ခ်"
                    onBlur={(e) =>
                      e.target.value !== r.content && run(db.from("ai_info").update({ content: e.target.value }).eq("id", r.id))
                    }
                  />
                  <div className="flex items-center gap-2 text-xs">
                    <span>အမျိုးအစား</span>
                    <select
                      className="h-8 flex-1 rounded-md border border-input bg-background px-2 text-xs"
                      value={r.category}
                      onChange={(e) =>
                        run(db.from("ai_info").update({ category: e.target.value }).eq("id", r.id), "ရွှေ့ပြီး")
                      }
                    >
                      {cats.map((o) => (
                        <option key={o.v} value={o.v}>{o.l}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Switch
                      checked={r.is_visible}
                      onCheckedChange={(v) => run(db.from("ai_info").update({ is_visible: v }).eq("id", r.id))}
                    />
                    {r.is_visible ? "AI သုံးမည်" : "AI မသုံးပါ"}
                    <Button
                      variant="destructive"
                      size="icon"
                      aria-label="AI သတင်း ဖျက်မည်"
                      className="ml-auto"
                      onClick={() => { if (window.confirm("ဤသတင်းကို ဖျက်မလား?")) void run(db.from("ai_info").delete().eq("id", r.id), "ဖျက်ပြီး"); }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          );
        })
      )}
    </div>
  );
}
