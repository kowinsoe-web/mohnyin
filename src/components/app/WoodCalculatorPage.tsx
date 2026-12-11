import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Calculator,
  Copy,
  RotateCcw,
  Share2,
  Trash2,
  Trees,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type WoodMode = "sawn" | "log";
type GirthUnit = "inch" | "feet";

type SavedWoodCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "wood-calculator-history-v1";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function WoodCalculatorPage() {
  const goHome = useGoHome();
  const [woodMode, setWoodMode] = useState<WoodMode>("sawn");

  // 1. Sawn timber (ခွဲသား)
  const [lengthFt, setLengthFt] = useState("12");
  const [widthIn, setWidthIn] = useState("6");
  const [thickIn, setThickIn] = useState("2");
  const [pieces, setPieces] = useState("10");

  // 2. Round log (သစ်လုံး)
  const [logLengthFt, setLogLengthFt] = useState("18");
  const [girthUnit, setGirthUnit] = useState<GirthUnit>("inch");
  const [girthVal, setGirthVal] = useState("60");
  const [logCount, setLogCount] = useState("1");

  // Price per Ton (MMK)
  const [pricePerTon, setPricePerTon] = useState("1500000");

  const [history, setHistory] = useState<SavedWoodCalc[]>(() => readCache<SavedWoodCalc[]>(HISTORY_KEY) ?? []);

  const result = useMemo(() => {
    const rate = parseNum(pricePerTon);

    if (woodMode === "sawn") {
      const L = parseNum(lengthFt);
      const W = parseNum(widthIn);
      const T = parseNum(thickIn);
      const qty = parseNum(pieces);

      // Myanmar standard: 1 Ton = 50 Cu.ft = 7,200 ft-in-in
      const cubicFeet = (L * W * T * qty) / 144;
      const tons = (L * W * T * qty) / 7200;
      const totalCost = Math.round(tons * rate);

      return {
        cubicFeet: Math.round(cubicFeet * 1000) / 1000,
        tons: Math.round(tons * 10000) / 10000,
        totalCost,
        qty,
      };
    } else {
      const L = parseNum(logLengthFt);
      const gRaw = parseNum(girthVal);
      const girthIn = girthUnit === "feet" ? gRaw * 12 : gRaw;
      const qty = parseNum(logCount);

      // Hoppus Quarter Girth formula: ((G_in / 4)^2 * L_ft) / 7200
      const qgIn = girthIn / 4;
      const cubicFeet = (qgIn * qgIn * L * qty) / 144;
      const tons = (qgIn * qgIn * L * qty) / 7200;
      const totalCost = Math.round(tons * rate);

      return {
        cubicFeet: Math.round(cubicFeet * 1000) / 1000,
        tons: Math.round(tons * 10000) / 10000,
        totalCost,
        qty,
      };
    }
  }, [woodMode, lengthFt, widthIn, thickIn, pieces, logLengthFt, girthUnit, girthVal, logCount, pricePerTon]);

  function buildSummaryText() {
    const spec =
      woodMode === "sawn"
        ? `ခွဲသား: အရှည် ${parseNum(lengthFt)} ပေ × ဗြက် ${parseNum(widthIn)}" × ထု ${parseNum(thickIn)}" (${parseNum(pieces)} ချောင်း)`
        : `သစ်လုံး: အရှည် ${parseNum(logLengthFt)} ပေ × လုံးပတ် ${parseNum(girthVal)} ${girthUnit === "inch" ? "လက်မ" : "ပေ"} (${parseNum(logCount)} လုံး)`;

    const lines = [
      `🪵 သစ်တန်ဖိုး တွက်ချက်မှု`,
      `• အမျိုးအစား: ${spec}`,
      `• သစ်တန် စုစုပေါင်း: ${result.tons} တန်`,
      `• ကုဗပေ စုစုပေါင်း: ${result.cubicFeet} ကုဗပေ (Cu.ft)`,
    ];
    if (parseNum(pricePerTon) > 0) {
      lines.push(`• ၁ တန်ဈေးနှုန်း: ${parseNum(pricePerTon).toLocaleString("en-US")} ကျပ်`);
      lines.push(`• ကျသင့်ငွေ စုစုပေါင်း: ${result.totalCost.toLocaleString("en-US")} ကျပ်`);
    }
    return lines.join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("သစ်တန်ဖိုး တွက်ချက်မှုကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "🪵 သစ်တန်ဖိုး တွက်ချက်မှု", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (result.tons <= 0) {
      toast.info("အတိုင်းအတာ အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title =
      woodMode === "sawn"
        ? `ခွဲသား ${parseNum(lengthFt)}ပေ × ${parseNum(widthIn)}" × ${parseNum(thickIn)}" (${parseNum(pieces)} ချောင်း)`
        : `သစ်လုံး ${parseNum(logLengthFt)}ပေ × လုံးပတ် ${parseNum(girthVal)}${girthUnit === "inch" ? '"' : "ပေ"} (${parseNum(logCount)} လုံး)`;
    const costPart = result.totalCost > 0 ? ` · ${result.totalCost.toLocaleString("en-US")} ကျပ်` : "";
    const summary = `${result.tons} တန် (${result.cubicFeet} Cu.ft)${costPart}`;

    const next: SavedWoodCalc[] = [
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
          <Trees className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">သစ်တန်ဖိုး တွက်နည်း</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Input Card */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <span>🪵</span> သစ်တန် နှင့် သစ်တန်ဖိုး တွက်ချက်ရန်
            </h2>
            <p className="text-xs text-muted-foreground">
              ခွဲသား (ပျဉ်/တိုင်/ရက်မ) သို့မဟုတ် သစ်လုံး အတိုင်းအတာနှင့် ၁ တန်ဈေးနှုန်း ထည့်သွင်းတွက်ချက်ပါ
            </p>
          </div>

          {/* Wood Type Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setWoodMode("sawn")}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                woodMode === "sawn"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              ခွဲသား (ပျဉ် / တိုင် / ဒိုင်း)
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">အရှည် × ဗြက် × ထု ÷ 7200</span>
            </button>
            <button
              type="button"
              onClick={() => setWoodMode("log")}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                woodMode === "log"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              သစ်လုံး (လုံးပတ် × အရှည်)
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">(လုံးပတ် ÷ 4)² × အရှည် ÷ 7200</span>
            </button>
          </div>

          {woodMode === "sawn" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="wood-len" className="text-xs font-bold">အရှည် (ပေ)</Label>
                <Input
                  id="wood-len"
                  type="text"
                  inputMode="decimal"
                  value={lengthFt}
                  onChange={(e) => setLengthFt(e.target.value)}
                  placeholder="ဥပမာ - 12"
                  className="h-11 text-base font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="wood-wid" className="text-xs font-bold">ဗြက် / အနံ (လက်မ)</Label>
                <Input
                  id="wood-wid"
                  type="text"
                  inputMode="decimal"
                  value={widthIn}
                  onChange={(e) => setWidthIn(e.target.value)}
                  placeholder="ဥပမာ - 6"
                  className="h-11 text-base font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="wood-thk" className="text-xs font-bold">ထု / အထူ (လက်မ)</Label>
                <Input
                  id="wood-thk"
                  type="text"
                  inputMode="decimal"
                  value={thickIn}
                  onChange={(e) => setThickIn(e.target.value)}
                  placeholder="ဥပမာ - 2"
                  className="h-11 text-base font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="wood-qty" className="text-xs font-bold">အချောင်းရေ</Label>
                <Input
                  id="wood-qty"
                  type="text"
                  inputMode="numeric"
                  value={pieces}
                  onChange={(e) => setPieces(e.target.value)}
                  placeholder="ဥပမာ - 10"
                  className="h-11 text-base font-bold"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="log-len" className="text-xs font-bold">သစ်လုံး အရှည် (ပေ)</Label>
                  <Input
                    id="log-len"
                    type="text"
                    inputMode="decimal"
                    value={logLengthFt}
                    onChange={(e) => setLogLengthFt(e.target.value)}
                    placeholder="ဥပမာ - 18"
                    className="h-11 text-base font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="log-qty" className="text-xs font-bold">အလုံးရေ</Label>
                  <Input
                    id="log-qty"
                    type="text"
                    inputMode="numeric"
                    value={logCount}
                    onChange={(e) => setLogCount(e.target.value)}
                    placeholder="ဥပမာ - 1"
                    className="h-11 text-base font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="log-girth" className="text-xs font-bold">
                    အလယ်လုံးပတ် ({girthUnit === "inch" ? "လက်မ" : "ပေ"})
                  </Label>
                  <div className="inline-flex rounded-lg border border-border bg-muted p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setGirthUnit("inch")}
                      className={`rounded-md px-2 py-0.5 font-bold ${
                        girthUnit === "inch" ? "bg-primary text-primary-foreground" : "text-foreground"
                      }`}
                    >
                      လက်မ (in)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGirthUnit("feet")}
                      className={`rounded-md px-2 py-0.5 font-bold ${
                        girthUnit === "feet" ? "bg-primary text-primary-foreground" : "text-foreground"
                      }`}
                    >
                      ပေ (ft)
                    </button>
                  </div>
                </div>
                <Input
                  id="log-girth"
                  type="text"
                  inputMode="decimal"
                  value={girthVal}
                  onChange={(e) => setGirthVal(e.target.value)}
                  placeholder={girthUnit === "inch" ? "ဥပမာ - 60" : "ဥပမာ - 5"}
                  className="h-11 text-base font-bold"
                />
              </div>
            </div>
          )}

          {/* Price per Ton */}
          <div className="space-y-1 rounded-xl border border-border/80 bg-muted/30 p-3">
            <Label htmlFor="wood-price" className="text-xs font-bold text-foreground">
              သစ် ၁ တန် ဈေးနှုန်း (ကျပ်) — စိတ်ကြိုက်ထည့်ပါ
            </Label>
            <Input
              id="wood-price"
              type="text"
              inputMode="numeric"
              value={pricePerTon}
              onChange={(e) => setPricePerTon(e.target.value)}
              placeholder="ဥပမာ - 1500000"
              className="h-11 bg-card text-base font-bold"
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={() => {
                setLengthFt("");
                setWidthIn("");
                setThickIn("");
                setPieces("1");
                setLogLengthFt("");
                setGirthVal("");
                setLogCount("1");
              }}
            >
              <RotateCcw className="size-3.5" /> ဂဏန်းများ ရှင်းမည်
            </Button>
          </div>
        </section>

        {/* Result Card */}
        <section className="space-y-4 rounded-2xl border-2 border-primary/30 bg-card p-4 shadow-card">
          <h3 className="flex items-center gap-1.5 text-base font-extrabold text-primary">
            <Calculator className="size-4" /> တွက်ချက်မှု ရလဒ်
          </h3>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-border bg-background p-3.5">
              <p className="text-xs font-semibold text-muted-foreground">သစ်တန် စုစုပေါင်း</p>
              <p className="mt-1 text-2xl font-extrabold text-primary">
                {mmNum(String(result.tons))}
              </p>
              <p className="text-xs font-bold text-foreground">တန် (Ton)</p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3.5">
              <p className="text-xs font-semibold text-muted-foreground">ကုဗပေ စုစုပေါင်း</p>
              <p className="mt-1 text-2xl font-extrabold text-primary">
                {mmNum(String(result.cubicFeet))}
              </p>
              <p className="text-xs font-bold text-foreground">ကုဗပေ (Cu.ft)</p>
            </div>
          </div>

          {result.totalCost > 0 ? (
            <div className="rounded-2xl bg-primary/10 p-4 text-center">
              <p className="text-xs font-semibold text-muted-foreground">စုစုပေါင်း သစ်တန်ဖိုး ကျသင့်ငွေ</p>
              <p className="mt-1 text-2xl font-extrabold text-primary">
                {mmNum(result.totalCost.toLocaleString("en-US"))} ကျပ်
              </p>
            </div>
          ) : null}

          {/* Quick Formula Guide */}
          <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="font-bold text-foreground">📐 မြန်မာ့သစ်တိုင်းတာရေး ပုံသေနည်း အကျဉ်းချုပ်</p>
            <p>• သစ် ၁ တန် = ၅၀ ကုဗပေ (50 Cu.ft) = ၇,၂၀၀ (ပေ-လက်မ-လက်မ)</p>
            <p>• ခွဲသားတန် = (အရှည်[ပေ] × ဗြက်[လက်မ] × ထု[လက်မ] × အချောင်းရေ) ÷ 7200</p>
            <p>• သစ်လုံးတန် = ((လုံးပတ်[လက်မ] ÷ 4)² × အရှည်[ပေ] × အလုံးရေ) ÷ 7200</p>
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
