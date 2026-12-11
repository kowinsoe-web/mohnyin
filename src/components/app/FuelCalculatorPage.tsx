import { useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Calculator,
  Copy,
  Fuel,
  RotateCcw,
  Share2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type VolumeUnit = "liter" | "gallon" | "barrel";

type SavedFuelCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "fuel-calculator-history-v1";

// ၁ ဂါလံ = ၄.၄ လီတာ | ၁ ပေပါ = ၅၀ ဂါလံ = ၂၂၀ လီတာ
const LITERS_PER_GALLON = 4.4;
const GALLONS_PER_BARREL = 50;
const LITERS_PER_BARREL = 220; // 50 * 4.4 = 220

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function formatClean(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return "";
  return String(Math.round(num * 100) / 100);
}

export function FuelCalculatorPage() {
  const goHome = useGoHome();

  // 3-way synchronized unit prices (Default: 1L = 3000, 1Gal = 13200, 1Barrel = 660000)
  const [literPrice, setLiterPrice] = useState("3000");
  const [gallonPrice, setGallonPrice] = useState("13200");
  const [barrelPrice, setBarrelPrice] = useState("660000");

  // Optional quantity & budget calculators below
  const [qtyInput, setQtyInput] = useState("1");
  const [qtyUnit, setQtyUnit] = useState<VolumeUnit>("barrel");
  const [budgetInput, setBudgetInput] = useState("100000");

  const [history, setHistory] = useState<SavedFuelCalc[]>(() => readCache<SavedFuelCalc[]>(HISTORY_KEY) ?? []);

  function handleLiterPriceChange(val: string) {
    setLiterPrice(val);
    const l = parseNum(val);
    if (l <= 0) {
      setGallonPrice("");
      setBarrelPrice("");
      return;
    }
    setGallonPrice(formatClean(l * LITERS_PER_GALLON));
    setBarrelPrice(formatClean(l * LITERS_PER_BARREL));
  }

  function handleGallonPriceChange(val: string) {
    setGallonPrice(val);
    const g = parseNum(val);
    if (g <= 0) {
      setLiterPrice("");
      setBarrelPrice("");
      return;
    }
    const perLiter = g / LITERS_PER_GALLON;
    setLiterPrice(formatClean(perLiter));
    setBarrelPrice(formatClean(g * GALLONS_PER_BARREL));
  }

  function handleBarrelPriceChange(val: string) {
    setBarrelPrice(val);
    const b = parseNum(val);
    if (b <= 0) {
      setLiterPrice("");
      setGallonPrice("");
      return;
    }
    const perLiter = b / LITERS_PER_BARREL;
    const perGallon = b / GALLONS_PER_BARREL;
    setLiterPrice(formatClean(perLiter));
    setGallonPrice(formatClean(perGallon));
  }

  const perLiterNum = parseNum(literPrice);
  const perGallonNum = parseNum(gallonPrice);
  const perBarrelNum = parseNum(barrelPrice);

  // Quantity -> Cost calculation
  const qtyNum = parseNum(qtyInput);
  const qtyLiters =
    qtyUnit === "liter"
      ? qtyNum
      : qtyUnit === "gallon"
        ? qtyNum * LITERS_PER_GALLON
        : qtyNum * LITERS_PER_BARREL;
  const qtyGallons = qtyLiters / LITERS_PER_GALLON;
  const qtyBarrels = qtyLiters / LITERS_PER_BARREL;
  const qtyTotalCost = Math.round(qtyLiters * perLiterNum);

  // Budget -> Fuel Volume calculation
  const budgetNum = parseNum(budgetInput);
  const budgetLiters = perLiterNum > 0 ? budgetNum / perLiterNum : 0;
  const budgetGallons = budgetLiters / LITERS_PER_GALLON;
  const budgetBarrels = budgetLiters / LITERS_PER_BARREL;

  function unitLabel(u: VolumeUnit) {
    if (u === "liter") return "လီတာ";
    if (u === "gallon") return "ဂါလံ";
    return "ပေပါ";
  }

  function buildSummaryText() {
    return [
      `⛽ စက်သုံးဆီတွက်နည်း (လီတာ / ဂါလံ / ပေပါ)`,
      `• စံနှုန်း: ၁ ပေပါ = ၅၀ ဂါလံ = ၂၂၀ လီတာ (၁ ဂါလံ = ၄.၄ လီတာ)`,
      `• ၁ လီတာဈေး: ${perLiterNum.toLocaleString("en-US")} ကျပ်`,
      `• ၁ ဂါလံဈေး (၄.၄ လီတာ): ${perGallonNum.toLocaleString("en-US")} ကျပ်`,
      `• ၁ ပေပါဈေး (၅၀ ဂါလံ): ${perBarrelNum.toLocaleString("en-US")} ကျပ်`,
      qtyNum > 0
        ? `• ${qtyNum} ${unitLabel(qtyUnit)} (${Math.round(qtyLiters * 100) / 100} လီတာ) ကျသင့်ငွေ: ${qtyTotalCost.toLocaleString("en-US")} ကျပ်`
        : null,
    ]
      .filter(Boolean)
      .join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("စက်သုံးဆီ ဈေးနှုန်းစာရင်းကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "⛽ စက်သုံးဆီတွက်နည်း (လီတာ / ဂါလံ / ပေပါ)", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (perLiterNum <= 0) {
      toast.info("ဆီဈေးနှုန်း အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title = `1L: ${perLiterNum.toLocaleString("en-US")} · 1Gal: ${perGallonNum.toLocaleString("en-US")} · 1ပေပါ: ${perBarrelNum.toLocaleString("en-US")}`;
    const summary =
      qtyNum > 0
        ? `${qtyNum} ${unitLabel(qtyUnit)} = ${qtyTotalCost.toLocaleString("en-US")} ကျပ်`
        : `၁ ပေပါ = ၅၀ ဂါလံ = ၂၂၀ လီတာ`;

    const next: SavedFuelCalc[] = [
      {
        id: crypto.randomUUID(),
        title,
        summary,
        createdAt: new Date().toLocaleString("my-MM"),
      },
      ...history,
    ].slice(0, 40);
    setHistory(next);
    writeCache(HISTORY_KEY, next);
    toast.success("မှတ်တမ်းထဲ သိမ်းဆည်းပြီးပါပြီ။");
  }

  function removeHistory(id: string) {
    const next = history.filter((h) => h.id !== id);
    setHistory(next);
    writeCache(HISTORY_KEY, next);
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Fuel className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">စက်သုံးဆီတွက်နည်း (လီတာ / ဂါလံ / ပေပါ)</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* 3-Way Synchronized Price Card (Matching Screenshot) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-amber-500 px-4 py-3 text-white">
            <Fuel className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              စက်သုံးဆီတွက်နည်း (လီတာ / ဂါလံ / ပေပါ)
            </h2>
          </div>

          <div className="space-y-3.5 p-4">
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-3.5 text-sm leading-relaxed text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-100">
              ၁ ပေပါ = ၅၀ ဂါလံ = ၂၂၀ လီတာ (၁ ဂါလံ = ၄.၄ လီတာ) — ကြိုက်နှစ်သက်ရာ တစ်ကွက်တွင် ဈေးရိုက်ထည့်ရုံဖြင့် ကျန် ၂ မျိုး အလိုအလျောက် ပြောင်းပေးပါမည်။
            </div>

            {/* 1. 1 Liter Price */}
            <div className="space-y-1.5 rounded-2xl border border-amber-200/80 bg-amber-50/30 p-3.5 dark:border-amber-800/40 dark:bg-amber-950/10">
              <Label htmlFor="fuel-liter-price" className="text-sm font-extrabold text-foreground">
                ၁ လီတာဈေး (ကျပ်)
              </Label>
              <Input
                id="fuel-liter-price"
                type="text"
                inputMode="decimal"
                value={literPrice}
                onChange={(e) => handleLiterPriceChange(e.target.value)}
                placeholder="ဥပမာ - 3000"
                className="h-12 rounded-xl bg-background text-lg font-extrabold"
              />
            </div>

            {/* 2. 1 Gallon Price */}
            <div className="space-y-1.5 rounded-2xl border border-orange-200/80 bg-orange-50/30 p-3.5 dark:border-orange-800/40 dark:bg-orange-950/10">
              <Label htmlFor="fuel-gallon-price" className="text-sm font-extrabold text-foreground">
                ၁ ဂါလံဈေး (၄.၄ လီတာ)
              </Label>
              <Input
                id="fuel-gallon-price"
                type="text"
                inputMode="decimal"
                value={gallonPrice}
                onChange={(e) => handleGallonPriceChange(e.target.value)}
                placeholder="ဥပမာ - 13200"
                className="h-12 rounded-xl bg-background text-lg font-extrabold"
              />
            </div>

            {/* 3. 1 Barrel Price */}
            <div className="space-y-1.5 rounded-2xl border border-rose-200/80 bg-rose-50/30 p-3.5 dark:border-rose-800/40 dark:bg-rose-950/10">
              <Label htmlFor="fuel-barrel-price" className="text-sm font-extrabold text-foreground">
                ၁ ပေပါဈေး (၅၀ ဂါလံ)
              </Label>
              <Input
                id="fuel-barrel-price"
                type="text"
                inputMode="decimal"
                value={barrelPrice}
                onChange={(e) => handleBarrelPriceChange(e.target.value)}
                placeholder="ဥပမာ - 660000"
                className="h-12 rounded-xl bg-background text-lg font-extrabold"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground"
                onClick={() => {
                  setLiterPrice("");
                  setGallonPrice("");
                  setBarrelPrice("");
                }}
              >
                <RotateCcw className="size-3.5" /> ဈေးနှုန်းများ ရှင်းမည်
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button type="button" variant="outline" size="sm" className="text-xs font-bold" onClick={() => void handleCopy()}>
                <Copy className="size-3.5" /> Copy
              </Button>
              <Button type="button" variant="outline" size="sm" className="text-xs font-bold" onClick={() => void handleShare()}>
                <Share2 className="size-3.5" /> မျှဝေ
              </Button>
              <Button type="button" size="sm" className="text-xs font-bold" onClick={handleSaveHistory}>
                <BookmarkCheck className="size-3.5" /> သိမ်းမည်
              </Button>
            </div>
          </div>
        </section>

        {/* Quantity -> Cost & Budget -> Volume Quick Helper */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <h3 className="flex items-center gap-1.5 text-base font-extrabold text-primary">
            <Calculator className="size-4" /> အရေအတွက် နှင့် ငွေပမာဏ အမြန်တွက်ရန်
          </h3>

          {/* Quantity to Cost */}
          <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
            <Label htmlFor="fuel-qty" className="text-xs font-bold text-foreground">
              ဝယ်ယူမည့် ဆီပမာဏအလိုက် ကျသင့်ငွေ တွက်ရန်
            </Label>
            <div className="flex gap-2">
              <Input
                id="fuel-qty"
                type="text"
                inputMode="decimal"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                placeholder="1"
                className="h-10 flex-1 bg-card font-bold"
              />
              <div className="inline-flex rounded-xl border border-border bg-background p-0.5">
                {(["liter", "gallon", "barrel"] as VolumeUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setQtyUnit(u)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      qtyUnit === u ? "bg-primary text-primary-foreground" : "text-foreground"
                    }`}
                  >
                    {unitLabel(u)}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-muted-foreground">
                ({mmNum(String(Math.round(qtyLiters * 100) / 100))} လီတာ · {mmNum(String(Math.round(qtyGallons * 100) / 100))} ဂါလံ · {mmNum(String(Math.round(qtyBarrels * 1000) / 1000))} ပေပါ)
              </span>
              <span className="text-sm font-extrabold text-primary">
                {mmNum(qtyTotalCost.toLocaleString("en-US"))} ကျပ်
              </span>
            </div>
          </div>

          {/* Budget to Volume */}
          <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
            <Label htmlFor="fuel-budget" className="text-xs font-bold text-foreground">
              ငွေပမာဏ (ကျပ်) ဖြင့် ရရှိမည့် ဆီပမာဏ တွက်ရန်
            </Label>
            <Input
              id="fuel-budget"
              type="text"
              inputMode="numeric"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="100000"
              className="h-10 bg-card font-bold"
            />
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-lg border border-border bg-card p-2">
                <p className="text-[10px] text-muted-foreground">လီတာ</p>
                <p className="text-xs font-extrabold text-primary">
                  {mmNum(String(Math.round(budgetLiters * 100) / 100))} L
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-2">
                <p className="text-[10px] text-muted-foreground">ဂါလံ</p>
                <p className="text-xs font-extrabold text-primary">
                  {mmNum(String(Math.round(budgetGallons * 100) / 100))} Gal
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-2">
                <p className="text-[10px] text-muted-foreground">ပေပါ</p>
                <p className="text-xs font-extrabold text-primary">
                  {mmNum(String(Math.round(budgetBarrels * 1000) / 1000))} ပေပါ
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Saved History */}
        {history.length > 0 ? (
          <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
            <h3 className="text-sm font-extrabold text-foreground">
              သိမ်းဆည်းထားသော တွက်ချက်မှုမှတ်တမ်း ({mmNum(String(history.length))})
            </h3>
            <div className="space-y-2">
              {history.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl border border-border/70 p-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-primary">{item.title}</p>
                    <p className="text-xs text-foreground">{item.summary}</p>
                    <p className="text-[10px] text-muted-foreground">{item.createdAt}</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label="ဖျက်မည်" onClick={() => removeHistory(item.id)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
