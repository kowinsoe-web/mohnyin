import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Copy,
  RotateCcw,
  Share2,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type MeterCategory = "domestic" | "commercial";

type TierBreakdown = {
  label: string;
  rate: number;
  units: number;
  amount: number;
};

type SavedMeterCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "electricity-calculator-history-v1";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function calculateTieredBill(units: number, category: MeterCategory) {
  const safeUnits = Math.max(0, Math.floor(units));

  const tiersConfig =
    category === "domestic"
      ? [
          { label: "၁ - ၅၀ ယူနစ်", maxSpan: 50, rate: 50 },
          { label: "၅၁ - ၁၀၀ ယူနစ်", maxSpan: 50, rate: 100 },
          { label: "၁၀၁ - ၂၀၀ ယူနစ်", maxSpan: 100, rate: 150 },
          { label: "၂၀၁ ယူနစ် နှင့် အထက်", maxSpan: Infinity, rate: 300 },
        ]
      : [
          { label: "၁ - ၅,၀၀၀ ယူနစ်", maxSpan: 5000, rate: 250 },
          { label: "၅,၀၀၁ - ၂၀,၀၀၀ ယူနစ်", maxSpan: 15000, rate: 400 },
          { label: "၂၀,၀၀၁ ယူနစ် နှင့် အထက်", maxSpan: Infinity, rate: 500 },
        ];

  let remaining = safeUnits;
  let energyCost = 0;
  const breakdown: TierBreakdown[] = [];

  for (const tier of tiersConfig) {
    const usedInTier = Math.min(remaining, tier.maxSpan);
    const amount = usedInTier * tier.rate;
    energyCost += amount;
    remaining = Math.max(0, remaining - usedInTier);

    breakdown.push({
      label: tier.label,
      rate: tier.rate,
      units: usedInTier,
      amount,
    });
  }

  return {
    units: safeUnits,
    energyCost,
    breakdown,
  };
}

export function ElectricityCalculatorPage() {
  const goHome = useGoHome();
  const [category, setCategory] = useState<MeterCategory>("domestic");
  const [unitsInput, setUnitsInput] = useState("");
  const [useReadings, setUseReadings] = useState(false);
  const [prevReading, setPrevReading] = useState("");
  const [currReading, setCurrReading] = useState("");
  const [serviceFee, setServiceFee] = useState("500");

  const [history, setHistory] = useState<SavedMeterCalc[]>(() => readCache<SavedMeterCalc[]>(HISTORY_KEY) ?? []);

  const effectiveUnits = useMemo(() => {
    if (useReadings) {
      const prev = parseNum(prevReading);
      const curr = parseNum(currReading);
      return curr >= prev ? Math.floor(curr - prev) : 0;
    }
    return Math.floor(parseNum(unitsInput));
  }, [useReadings, prevReading, currReading, unitsInput]);

  const bill = useMemo(() => {
    const base = calculateTieredBill(effectiveUnits, category);
    const fee = effectiveUnits > 0 ? Math.round(parseNum(serviceFee)) : 0;
    return {
      ...base,
      serviceFee: fee,
      totalCost: base.energyCost + fee,
    };
  }, [effectiveUnits, category, serviceFee]);

  function buildSummaryText() {
    const catLabel = category === "domestic" ? "အိမ်သုံး အမျိုးအစား" : "အိမ်သုံး မဟုတ်သည့် အမျိုးအစား (လုပ်ငန်းသုံး)";
    const tierLines = bill.breakdown
      .filter((t) => t.units > 0)
      .map((t) => `  - ${t.label}: ${t.units} ယူနစ် × ${t.rate} ကျပ် = ${t.amount.toLocaleString("en-US")} ကျပ်`);

    return [
      `⚡ မီတာခ တွက်ချက်မှု (${catLabel})`,
      `• သုံးစွဲသည့် မီတာယူနစ်: ${bill.units.toLocaleString("en-US")} ယူနစ်`,
      ...tierLines,
      bill.serviceFee > 0 ? `• မီတာထိန်းသိမ်းခ: ${bill.serviceFee.toLocaleString("en-US")} ကျပ်` : null,
      `• စုစုပေါင်း ကျသင့်မီတာခ: ${bill.totalCost.toLocaleString("en-US")} ကျပ်`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("မီတာခ တွက်ချက်မှုကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "⚡ မီတာခ တွက်နည်း (လျှပ်စစ်မီတာ ယူနစ်)", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (bill.units <= 0) {
      toast.info("သုံးစွဲသည့် မီတာယူနစ် အရင်ထည့်သွင်းပါ။");
      return;
    }
    const catShort = category === "domestic" ? "အိမ်သုံး" : "လုပ်ငန်းသုံး";
    const title = `${catShort} · ${bill.units.toLocaleString("en-US")} ယူနစ်`;
    const summary = `စုစုပေါင်း ${bill.totalCost.toLocaleString("en-US")} ကျပ်`;

    const next: SavedMeterCalc[] = [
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
          <Zap className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">မီတာခ တွက်နည်း (လျှပ်စစ်မီတာ ယူနစ်)</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Calculator Card */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-primary-foreground">
            <Zap className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold">မီတာခ တွက်နည်း (လျှပ်စစ်မီတာ ယူနစ်)</h2>
          </div>

          {/* Domestic vs Non-Domestic Toggle */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setCategory("domestic")}
              className={`min-h-16 rounded-2xl border px-3 py-3 text-center text-sm font-extrabold leading-snug transition ${
                category === "domestic"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              အိမ်သုံး
              <br />
              အမျိုးအစား
            </button>

            <button
              type="button"
              onClick={() => setCategory("commercial")}
              className={`min-h-16 rounded-2xl border px-3 py-3 text-center text-sm font-extrabold leading-snug transition ${
                category === "commercial"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              အိမ်သုံး
              <br />
              မဟုတ်သည့်
              <br />
              အမျိုးအစား
            </button>
          </div>

          {/* Direct Units vs Meter Readings Toggle */}
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="meter-units" className="text-sm font-extrabold text-foreground">
              သုံးစွဲသည့် မီတာယူနစ် (Unit)
            </Label>
            <button
              type="button"
              onClick={() => setUseReadings((v) => !v)}
              className="text-xs font-bold text-primary underline-offset-2 hover:underline"
            >
              {useReadings ? "ယူနစ် တိုက်ရိုက်ထည့်မည်" : "ယခင်/ယခု မီတာဖတ်ချက်ဖြင့် တွက်မည်"}
            </button>
          </div>

          {!useReadings ? (
            <Input
              id="meter-units"
              type="text"
              inputMode="numeric"
              value={unitsInput}
              onChange={(e) => setUnitsInput(e.target.value)}
              placeholder="ဥပမာ - 250"
              className="h-12 rounded-xl text-lg font-extrabold"
            />
          ) : (
            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="prev-read" className="text-xs font-bold">ယခင်လ မီတာဖတ်ချက်</Label>
                  <Input
                    id="prev-read"
                    type="text"
                    inputMode="numeric"
                    value={prevReading}
                    onChange={(e) => setPrevReading(e.target.value)}
                    placeholder="1200"
                    className="h-10 bg-card font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="curr-read" className="text-xs font-bold">ယခုလ မီတာဖတ်ချက်</Label>
                  <Input
                    id="curr-read"
                    type="text"
                    inputMode="numeric"
                    value={currReading}
                    onChange={(e) => setCurrReading(e.target.value)}
                    placeholder="1450"
                    className="h-10 bg-card font-bold"
                  />
                </div>
              </div>
              <p className="text-xs font-bold text-primary">
                သုံးစွဲယူနစ် စုစုပေါင်း: {mmNum(effectiveUnits.toLocaleString("en-US"))} ယူနစ်
              </p>
            </div>
          )}

          {/* Optional Service Charge */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 px-3 py-2">
            <Label htmlFor="meter-fee" className="text-xs font-bold text-muted-foreground">
              မီတာထိန်းသိမ်းခ (ကျပ်) — မထည့်လိုပါက 0 ထားပါ
            </Label>
            <Input
              id="meter-fee"
              type="text"
              inputMode="numeric"
              value={serviceFee}
              onChange={(e) => setServiceFee(e.target.value)}
              className="h-9 w-24 bg-card text-right text-xs font-bold"
            />
          </div>

          {/* Total Bill Box */}
          <div className="rounded-2xl border border-primary/25 bg-primary/10 p-4">
            <p className="text-xs font-bold text-muted-foreground">စုစုပေါင်း ကျသင့်မီတာခ</p>
            <p className="mt-1 text-3xl font-extrabold text-primary">
              {mmNum(bill.totalCost.toLocaleString("en-US"))} ကျပ်
            </p>
            {bill.units > 0 && bill.serviceFee > 0 ? (
              <p className="mt-1 text-[11px] text-muted-foreground">
                ယူနစ်ခ {mmNum(bill.energyCost.toLocaleString("en-US"))} ကျပ် + ထိန်းသိမ်းခ {mmNum(bill.serviceFee.toLocaleString("en-US"))} ကျပ်
              </p>
            ) : null}
          </div>

          {/* Tier Breakdown Cards (matching screenshot style) */}
          <div className="space-y-3">
            {bill.breakdown.map((tier) => (
              <div key={tier.label} className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="bg-primary/90 px-3.5 py-2 text-sm font-extrabold text-primary-foreground">
                  {tier.label}
                </div>
                <div className="space-y-1.5 p-3.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">နှုန်းထား :</span>
                    <span className="font-bold text-foreground">{mmNum(tier.rate.toLocaleString("en-US"))} ကျပ်</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">ယူနစ် :</span>
                    <span className="font-bold text-foreground">{mmNum(tier.units.toLocaleString("en-US"))} ယူနစ်</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/60 pt-1.5">
                    <span className="font-bold text-foreground">ကျသင့်ငွေ :</span>
                    <span className="font-extrabold text-primary">{mmNum(tier.amount.toLocaleString("en-US"))} ကျပ်</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Clear & Action Buttons */}
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={() => {
                setUnitsInput("");
                setPrevReading("");
                setCurrReading("");
              }}
            >
              <RotateCcw className="size-3.5" /> ရှင်းမည်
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
