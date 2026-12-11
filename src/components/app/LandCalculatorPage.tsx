import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Calculator,
  Copy,
  LandPlot,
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

type ShapeMode = "rect" | "irregular";
type PriceBasis = "sqft" | "acre" | "lumpsum";

type SavedLandCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "land-calculator-history-v1";
const SQFT_PER_ACRE = 43560;
const SQFT_PER_SQM = 10.7639104;

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function LandCalculatorPage() {
  const goHome = useGoHome();
  const [shapeMode, setShapeMode] = useState<ShapeMode>("rect");

  // Rectangular plot
  const [lengthFt, setLengthFt] = useState("60");
  const [widthFt, setWidthFt] = useState("40");

  // Irregular 4-sided plot
  const [len1Ft, setLen1Ft] = useState("60");
  const [len2Ft, setLen2Ft] = useState("65");
  const [wid1Ft, setWid1Ft] = useState("40");
  const [wid2Ft, setWid2Ft] = useState("45");

  // Price calculation
  const [priceBasis, setPriceBasis] = useState<PriceBasis>("sqft");
  const [priceInput, setPriceInput] = useState("25000");

  const [history, setHistory] = useState<SavedLandCalc[]>(() => readCache<SavedLandCalc[]>(HISTORY_KEY) ?? []);

  const result = useMemo(() => {
    const sqFt =
      shapeMode === "rect"
        ? parseNum(lengthFt) * parseNum(widthFt)
        : ((parseNum(len1Ft) + parseNum(len2Ft)) / 2) * ((parseNum(wid1Ft) + parseNum(wid2Ft)) / 2);

    const acres = sqFt / SQFT_PER_ACRE;
    const sqMeters = sqFt / SQFT_PER_SQM;
    const standardPlots40x60 = sqFt / 2400;

    const p = parseNum(priceInput);
    let totalCost = 0;
    let perSqft = 0;
    let perAcre = 0;

    if (sqFt > 0 && p > 0) {
      if (priceBasis === "sqft") {
        perSqft = p;
        totalCost = Math.round(sqFt * p);
        perAcre = Math.round(p * SQFT_PER_ACRE);
      } else if (priceBasis === "acre") {
        perAcre = p;
        totalCost = Math.round(acres * p);
        perSqft = Math.round((p / SQFT_PER_ACRE) * 100) / 100;
      } else {
        totalCost = Math.round(p);
        perSqft = Math.round((p / sqFt) * 100) / 100;
        perAcre = Math.round(p / acres);
      }
    }

    return {
      sqFt: Math.round(sqFt * 100) / 100,
      acres: Math.round(acres * 10000) / 10000,
      sqMeters: Math.round(sqMeters * 100) / 100,
      standardPlots40x60: Math.round(standardPlots40x60 * 100) / 100,
      totalCost,
      perSqft,
      perAcre,
    };
  }, [shapeMode, lengthFt, widthFt, len1Ft, len2Ft, wid1Ft, wid2Ft, priceBasis, priceInput]);

  function buildSummaryText() {
    const dimText =
      shapeMode === "rect"
        ? `အလျား ${parseNum(lengthFt)} ပေ × အနံ ${parseNum(widthFt)} ပေ`
        : `အလျား (${parseNum(len1Ft)} + ${parseNum(len2Ft)})/၂ ပေ × အနံ (${parseNum(wid1Ft)} + ${parseNum(wid2Ft)})/၂ ပေ`;

    const lines = [
      `🏡 အိမ်ခြံမြေ ဧရိယာ နှင့် တန်ဖိုး တွက်ချက်မှု`,
      `• အတိုင်းအတာ: ${dimText}`,
      `• စတုရန်းပေ (Sq.ft): ${result.sqFt.toLocaleString("en-US")} Sq.ft`,
      `• ဧက (Acre): ${result.acres} ဧက`,
      `• စတုရန်းမီတာ: ${result.sqMeters.toLocaleString("en-US")} Sq.m`,
    ];
    if (result.totalCost > 0) {
      lines.push(`• ၁ စတုရန်းပေ ဈေးနှုန်း: ${result.perSqft.toLocaleString("en-US")} ကျပ်`);
      lines.push(`• စုစုပေါင်း မြေတန်ဖိုး: ${result.totalCost.toLocaleString("en-US")} ကျပ်`);
    }
    return lines.join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("မြေဧရိယာနှင့် တန်ဖိုး တွက်ချက်မှုကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "🏡 အိမ်ခြံမြေ ဧရိယာ နှင့် တန်ဖိုး", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (result.sqFt <= 0) {
      toast.info("မြေအတိုင်းအတာ (ပေ) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title =
      shapeMode === "rect"
        ? `${parseNum(lengthFt)} × ${parseNum(widthFt)} ပေ (${result.sqFt.toLocaleString("en-US")} Sq.ft)`
        : `မညီညာမြေကွက် (${result.sqFt.toLocaleString("en-US")} Sq.ft)`;
    const costPart = result.totalCost > 0 ? ` · ${result.totalCost.toLocaleString("en-US")} ကျပ်` : "";
    const summary = `${result.acres} ဧက (${result.sqFt.toLocaleString("en-US")} Sq.ft)${costPart}`;

    const next: SavedLandCalc[] = [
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
          <LandPlot className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">အိမ်ခြံမြေ ဧရိယာ နှင့် တန်ဖိုး</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Input Card */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <span>🏡</span> အိမ်ခြံမြေ ဧရိယာ နှင့် တန်ဖိုး တွက်ချက်ရန်
            </h2>
            <p className="text-xs text-muted-foreground">
              မြေကွက် အလျား/အနံ (ပေ) ထည့်သွင်းပြီး စတုရန်းပေ၊ ဧက နှင့် ခန့်မှန်းတန်ဖိုးကို ချက်ချင်း တွက်ချက်ပါ
            </p>
          </div>

          {/* Shape Selection */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShapeMode("rect")}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                shapeMode === "rect"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              ပုံမှန် ထောင့်မှန်မြေကွက်
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">အလျား × အနံ</span>
            </button>
            <button
              type="button"
              onClick={() => setShapeMode("irregular")}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                shapeMode === "irregular"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              အနားမညီ မြေကွက် (၄ နား)
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">ပျမ်းမျှအလျား × ပျမ်းမျှအနံ</span>
            </button>
          </div>

          {shapeMode === "rect" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="land-len" className="text-xs font-bold">အလျား (ပေ)</Label>
                <Input
                  id="land-len"
                  type="text"
                  inputMode="decimal"
                  value={lengthFt}
                  onChange={(e) => setLengthFt(e.target.value)}
                  placeholder="ဥပမာ - 60"
                  className="h-11 text-base font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="land-wid" className="text-xs font-bold">အနံ (ပေ)</Label>
                <Input
                  id="land-wid"
                  type="text"
                  inputMode="decimal"
                  value={widthFt}
                  onChange={(e) => setWidthFt(e.target.value)}
                  placeholder="ဥပမာ - 40"
                  className="h-11 text-base font-bold"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="land-l1" className="text-xs font-bold">အလျား ၁ (ပေ)</Label>
                <Input
                  id="land-l1"
                  type="text"
                  inputMode="decimal"
                  value={len1Ft}
                  onChange={(e) => setLen1Ft(e.target.value)}
                  className="h-11 text-base font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="land-l2" className="text-xs font-bold">အလျား ၂ (ပေ)</Label>
                <Input
                  id="land-l2"
                  type="text"
                  inputMode="decimal"
                  value={len2Ft}
                  onChange={(e) => setLen2Ft(e.target.value)}
                  className="h-11 text-base font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="land-w1" className="text-xs font-bold">အနံ ၁ (ပေ)</Label>
                <Input
                  id="land-w1"
                  type="text"
                  inputMode="decimal"
                  value={wid1Ft}
                  onChange={(e) => setWid1Ft(e.target.value)}
                  className="h-11 text-base font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="land-w2" className="text-xs font-bold">အနံ ၂ (ပေ)</Label>
                <Input
                  id="land-w2"
                  type="text"
                  inputMode="decimal"
                  value={wid2Ft}
                  onChange={(e) => setWid2Ft(e.target.value)}
                  className="h-11 text-base font-bold"
                />
              </div>
            </div>
          )}

          {/* Price Basis & Input */}
          <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
            <Label className="text-xs font-bold text-foreground">မြေဈေးနှုန်း တွက်ချက်ပုံ ရွေးချယ်ရန်</Label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setPriceBasis("sqft")}
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                  priceBasis === "sqft" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
                }`}
              >
                ၁ Sq.ft ဈေးဖြင့်
              </button>
              <button
                type="button"
                onClick={() => setPriceBasis("acre")}
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                  priceBasis === "acre" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
                }`}
              >
                ၁ ဧက ဈေးဖြင့်
              </button>
              <button
                type="button"
                onClick={() => setPriceBasis("lumpsum")}
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                  priceBasis === "lumpsum" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
                }`}
              >
                စုစုပေါင်းဈေးဖြင့်
              </button>
            </div>

            <div className="space-y-1 pt-1">
              <Label htmlFor="land-price" className="text-xs font-bold">
                {priceBasis === "sqft"
                  ? "၁ စတုရန်းပေ (1 Sq.ft) ဈေးနှုန်း (ကျပ်)"
                  : priceBasis === "acre"
                    ? "၁ ဧက ဈေးနှုန်း (ကျပ်)"
                    : "မြေကွက် စုစုပေါင်း တန်ဖိုး (ကျပ်)"}
              </Label>
              <Input
                id="land-price"
                type="text"
                inputMode="numeric"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="ဥပမာ - 25000"
                className="h-11 bg-card text-base font-bold"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={() => {
                setLengthFt("");
                setWidthFt("");
                setLen1Ft("");
                setLen2Ft("");
                setWid1Ft("");
                setWid2Ft("");
              }}
            >
              <RotateCcw className="size-3.5" /> ဂဏန်းများ ရှင်းမည်
            </Button>
          </div>
        </section>

        {/* Result Card */}
        <section className="space-y-4 rounded-2xl border-2 border-primary/30 bg-card p-4 shadow-card">
          <h3 className="flex items-center gap-1.5 text-base font-extrabold text-primary">
            <Calculator className="size-4" /> မြေဧရိယာ နှင့် တန်ဖိုး ရလဒ်
          </h3>

          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">စတုရန်းပေ (Sq.ft)</p>
              <p className="mt-1 text-xl font-extrabold text-primary">
                {mmNum(result.sqFt.toLocaleString("en-US"))}
              </p>
              <p className="text-[11px] font-bold text-foreground">Sq.ft</p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">ဧက (Acre)</p>
              <p className="mt-1 text-xl font-extrabold text-primary">
                {mmNum(String(result.acres))}
              </p>
              <p className="text-[11px] font-bold text-foreground">ဧက</p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">စတုရန်းမီတာ (Sq.m)</p>
              <p className="mt-1 text-lg font-extrabold text-foreground">
                {mmNum(result.sqMeters.toLocaleString("en-US"))}
              </p>
              <p className="text-[11px] text-muted-foreground">Sq.m</p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">၄၀×၆၀ ပေ မြေကွက်</p>
              <p className="mt-1 text-lg font-extrabold text-foreground">
                {mmNum(String(result.standardPlots40x60))}
              </p>
              <p className="text-[11px] text-muted-foreground">ကွက်စာ</p>
            </div>
          </div>

          {result.totalCost > 0 ? (
            <div className="space-y-2 rounded-2xl bg-primary/10 p-4 text-center">
              <p className="text-xs font-semibold text-muted-foreground">စုစုပေါင်း မြေတန်ဖိုး ကျသင့်ငွေ</p>
              <p className="text-2xl font-extrabold text-primary">
                {mmNum(result.totalCost.toLocaleString("en-US"))} ကျပ်
              </p>
              <p className="text-[11px] text-muted-foreground">
                ၁ Sq.ft လျှင် {mmNum(result.perSqft.toLocaleString("en-US"))} ကျပ် · ၁ ဧက လျှင် {mmNum(result.perAcre.toLocaleString("en-US"))} ကျပ်
              </p>
            </div>
          ) : null}

          <div className="rounded-xl border border-border/80 bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
            * မှတ်ချက် — ၁ ဧက = ၄၃,၅၆၀ စတုရန်းပေ (43,560 Sq.ft) စံနှုန်းဖြင့် တွက်ချက်ထားခြင်း ဖြစ်ပါသည်။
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
