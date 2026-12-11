import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Calculator, Eye, EyeOff, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_CALCULATIONS,
  fetchCalculations,
  saveCalculations,
  type CalcFormula,
} from "@/lib/daily-calculations";

export function CalculationsPanel() {
  const [list, setList] = useState<CalcFormula[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  function showNotice(text: string, isError = false) {
    setNotice({ text, isError });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchCalculations();
      setList(items);
    } catch (e: any) {
      showNotice(e?.message ?? "တွက်နည်းများ ဖတ်မရပါ", true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function persist(next: CalcFormula[], successMsg = "သိမ်းဆည်းပြီးပါပြီ") {
    setSaving(true);
    try {
      await saveCalculations(next);
      setList(next.map((item, idx) => ({ ...item, sort_order: idx + 1 })));
      showNotice(successMsg, false);
    } catch (e: any) {
      showNotice(e?.message ?? "သိမ်းဆည်းမရပါ", true);
    } finally {
      setSaving(false);
    }
  }

  function moveItem(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [picked] = copy.splice(index, 1);
    copy.splice(target, 0, picked);
    void persist(copy, "အစီအစဉ် ပြောင်းလဲပြီးပါပြီ");
  }

  function toggleVisible(id: string, checked: boolean) {
    const next = list.map((item) => (item.id === id ? { ...item, is_visible: checked } : item));
    void persist(next, checked ? "App တွင် ပြသပါမည်" : "App တွင် ဖျောက်ထားပါမည်");
  }

  function updateTitle(id: string, newTitle: string) {
    setList((prev) => prev.map((item) => (item.id === id ? { ...item, title: newTitle } : item)));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center gap-2">
          <Calculator className="size-5 text-primary" />
          <div>
            <h2 className="text-base font-bold">နေ့စဉ်သုံးတွက်ချက်မှု ခေါင်းစဉ်များ ({list.length})</h2>
            <p className="text-xs text-muted-foreground">
              အပေါ်/အောက် ခလုတ်ဖြင့် နေရာရွှေ့ခြင်းနှင့် App တွင် ပြ/မပြ ခလုတ်ကို ထိန်းချုပ်နိုင်ပါသည်။
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={saving}
            onClick={() => void persist(DEFAULT_CALCULATIONS, "မူလအစီအစဉ်အတိုင်း ပြန်ထားပြီးပါပြီ")}
          >
            <RotateCcw className="size-3.5" /> မူလအတိုင်းထားမည်
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={() => void persist(list)}>
            <Save className="size-3.5" /> သိမ်းမည်
          </Button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
            notice.isError
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-400/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {notice.text}
        </div>
      )}

      {loading ? (
        <p className="py-6 text-center text-xs text-muted-foreground">ဖတ်နေသည်…</p>
      ) : (
        <div className="space-y-2.5">
          {list.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-card"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-extrabold text-primary">
                  {idx + 1}
                </span>
                <Input
                  value={item.title}
                  onChange={(e) => updateTitle(item.id, e.target.value)}
                  className="h-9 flex-1 text-sm font-bold"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-8"
                    disabled={idx === 0 || saving}
                    aria-label="အပေါ်ရွှေ့မည်"
                    onClick={() => moveItem(idx, -1)}
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-8"
                    disabled={idx === list.length - 1 || saving}
                    aria-label="အောက်ရွှေ့မည်"
                    onClick={() => moveItem(idx, 1)}
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
                  <Switch
                    checked={item.is_visible}
                    disabled={saving}
                    onCheckedChange={(checked) => toggleVisible(item.id, checked)}
                  />
                  <span className="flex items-center gap-1 text-xs font-semibold">
                    {item.is_visible ? (
                      <>
                        <Eye className="size-3.5 text-primary" /> ပြမည်
                      </>
                    ) : (
                      <>
                        <EyeOff className="size-3.5 text-muted-foreground" /> ဖျောက်မည်
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
