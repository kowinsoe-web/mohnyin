import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { readCache, writeCache } from "@/lib/offline";
import {
  DEFAULT_OPERATOR_CODES,
  type MobileOperatorRow,
} from "@/routes/mobile-operators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CACHE_KEY = "admin-mobile-operator-codes-v1";

const PRESET_CATEGORIES = [
  "Package ဝယ်နည်း",
  "Package စစ်နည်း",
  "ဖုန်းနံပါတ်စစ်နည်း",
  "ဖုန်းဘေချေးနည်း",
  "ဖုန်းဘေလွှဲနည်း",
  "Call Centre ဝန်ဆောင်မှုများ",
  "SIM Card မှတ်ပုံတင်စစ်ရန်",
];

const PRESET_OPERATORS = ["MPT", "Atom", "U9", "Mytel"];

export function MobileOperatorsPanel() {
  const [rows, setRows] = useState<MobileOperatorRow[]>(
    () => readCache<MobileOperatorRow[]>(CACHE_KEY) ?? DEFAULT_OPERATOR_CODES
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState("Package ဝယ်နည်း");
  const [operator, setOperator] = useState("MPT");
  const [ussdCode, setUssdCode] = useState("");
  const [note, setNote] = useState("");
  const [sortOrder, setSortOrder] = useState("10");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase
        .from("mobile_operator_codes" as never)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }) as unknown as Promise<{
        data: MobileOperatorRow[] | null;
        error: unknown;
      }>);
      if (!error && Array.isArray(data)) {
        setRows(data);
        writeCache(CACHE_KEY, data);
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
    setUssdCode("");
    setNote("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!category.trim() || !operator.trim() || !ussdCode.trim()) {
      toast.error("ခေါင်းစဉ်၊ အော်ပရေတာ နှင့် နံပါတ်တို့ကို ပြည့်စုံစွာ ဖြည့်ပါ။");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category: category.trim(),
        operator: operator.trim(),
        ussd_code: ussdCode.trim(),
        note: note.trim() || null,
        sort_order: Number(sortOrder) || 0,
      };

      if (editingId && !editingId.startsWith("def-")) {
        const { error } = await (supabase
          .from("mobile_operator_codes" as never)
          .update(payload as never)
          .eq("id", editingId) as unknown as Promise<{ error: { message?: string } | null }>);
        if (error) throw new Error(error.message || "ပြင်ဆင်မှု မအောင်မြင်ပါ။");
        toast.success("✅ ပြင်ဆင်ပြီးပါပြီ။");
      } else {
        const { error } = await (supabase
          .from("mobile_operator_codes" as never)
          .insert(payload as never) as unknown as Promise<{ error: { message?: string } | null }>);
        if (error) throw new Error(error.message || "ထည့်သွင်းမှု မအောင်မြင်ပါ။");
        toast.success("✅ အသစ်ထည့်သွင်းပြီးပါပြီ။");
      }

      resetForm();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Database ချိတ်ဆက်မှု မအောင်မြင်ပါ။");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (id.startsWith("def-")) {
      toast.info("Supabase SQL ကို Run ပြီး Database ထဲမှ တိုက်ရိုက် ဖျက်နိုင်ပါသည်။");
      return;
    }
    const { error } = await (supabase
      .from("mobile_operator_codes" as never)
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
      {/* Form */}
      <form
        onSubmit={handleSave}
        className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <Smartphone className="size-5" />
            <h2 className="text-base font-extrabold">
              {editingId ? "အော်ပရေတာ နံပါတ် ပြင်ဆင်ရန်" : "Mobile အော်ပရေတာ နံပါတ် အသစ်ထည့်ရန်"}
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

        {/* Category Quick Pills + Input */}
        <div className="space-y-1.5">
          <Label>လုပ်ဆောင်ချက် ခေါင်းစဉ် (ရွေးရန် သို့မဟုတ် အသစ်ရိုက်ထည့်ရန်)</Label>
          <div className="flex flex-wrap gap-1.5 pb-1">
            {PRESET_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  category === c
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <Input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="ဥပမာ - Package ဝယ်နည်း"
          />
        </div>

        {/* Operator Quick Pills + Input */}
        <div className="space-y-1.5">
          <Label>အော်ပရေတာ အမည်</Label>
          <div className="flex flex-wrap gap-1.5 pb-1">
            {PRESET_OPERATORS.map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => setOperator(op)}
                className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                  operator === op
                    ? "bg-indigo-600 text-white"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {op}
              </button>
            ))}
          </div>
          <Input
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
            placeholder="MPT / Atom / U9 / Mytel"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-2">
            <Label>ခေါ်ဆိုရမည့် နံပါတ် (USSD Code)</Label>
            <Input
              value={ussdCode}
              onChange={(e) => setUssdCode(e.target.value)}
              placeholder="ဥပမာ - *777# သို့မဟုတ် *124*1#"
              className="font-mono font-bold"
            />
          </div>

          <div className="space-y-1">
            <Label>အစဉ်နံပါတ်</Label>
            <Input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="10"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label>မှတ်ချက် (ရှိလျှင် ထည့်ရန်)</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ဥပမာ - *223*ပမာဏ*ဖုန်းနံပါတ်#"
          />
        </div>

        <div className="flex gap-2 pt-1">
          <Button type="submit" disabled={saving} className="flex-1 gap-1.5 font-extrabold">
            <Plus className="size-4" />
            {editingId ? "ပြင်ဆင်မှု သိမ်းမည်" : "စာရင်းထဲ ထည့်မည်"}
          </Button>
          {editingId ? (
            <Button type="button" variant="outline" onClick={resetForm}>
              မလုပ်တော့ပါ
            </Button>
          ) : null}
        </div>
      </form>

      {/* Existing List */}
      <div className="space-y-2 rounded-2xl border border-border bg-card p-4 shadow-card">
        <h3 className="text-sm font-extrabold text-foreground">
          ထည့်သွင်းထားသော စာရင်း ({rows.length} ခု)
        </h3>
        <div className="divide-y divide-border">
          {rows.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-muted-foreground">{r.category}</p>
                <p className="mt-0.5 font-extrabold text-foreground">
                  <span className="text-indigo-600 dark:text-indigo-400">{r.operator}</span> —{" "}
                  <span className="font-mono text-sm">{r.ussd_code}</span>
                </p>
                {r.note ? <p className="text-[11px] text-muted-foreground">{r.note}</p> : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    setEditingId(r.id);
                    setCategory(r.category);
                    setOperator(r.operator);
                    setUssdCode(r.ussd_code);
                    setNote(r.note ?? "");
                    setSortOrder(String(r.sort_order ?? 0));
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
          ))}
        </div>
      </div>
    </div>
  );
}
