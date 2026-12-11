import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Blocks,
  BookmarkCheck,
  Calculator,
  Copy,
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

type WallMode = "room" | "single";
type Thickness = "4.5" | "9";

type SavedBrickCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "brick-calculator-history-v1";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function BrickCalculatorPage() {
  const goHome = useGoHome();
  const [wallMode, setWallMode] = useState<WallMode>("room");
  const [thickness, setThickness] = useState<Thickness>("4.5");
  const [lengthFt, setLengthFt] = useState("20");
  const [widthFt, setWidthFt] = useState("15");
  const [heightFt, setHeightFt] = useState("10");
  const [openingSqft, setOpeningSqft] = useState("0");

  // Optional unit prices (MMK)
  const [showCost, setShowCost] = useState(false);
  const [brickPrice, setBrickPrice] = useState("");
  const [cementPrice, setCementPrice] = useState("");
  const [sandPrice, setSandPrice] = useState("");

  const [history, setHistory] = useState<SavedBrickCalc[]>(() => readCache<SavedBrickCalc[]>(HISTORY_KEY) ?? []);

  const result = useMemo(() => {
    const L = parseNum(lengthFt);
    const W = parseNum(widthFt);
    const H = parseNum(heightFt);
    const open = parseNum(openingSqft);

    const totalWallLength = wallMode === "room" ? (L + W) * 2 : L;
    const grossArea = totalWallLength * H;
    const netArea = Math.max(0, grossArea - open);

    // Myanmar standard rough estimation per 100 sq.ft (including ~5% wastage)
    const isNine = thickness === "9";
    const bricksPer100 = isNine ? 1100 : 550;
    const cementPer100 = isNine ? 5.5 : 2.5;
    const sandPer100 = isNine ? 0.55 : 0.25;

    const factor = netArea / 100;
    const bricks = Math.ceil(factor * bricksPer100);
    const cementBags = Math.ceil(factor * cementPer100 * 10) / 10;
    const cementBagsRounded = Math.ceil(factor * cementPer100);
    const sandKyin = Math.round(factor * sandPer100 * 100) / 100;

    const bCost = bricks * parseNum(brickPrice);
    const cCost = cementBagsRounded * parseNum(cementPrice);
    const sCost = sandKyin * parseNum(sandPrice);
    const totalCost = Math.round(bCost + cCost + sCost);

    return {
      L,
      W,
      H,
      open,
      totalWallLength,
      grossArea,
      netArea,
      bricks,
      cementBags,
      cementBagsRounded,
      sandKyin,
      totalCost,
    };
  }, [wallMode, thickness, lengthFt, widthFt, heightFt, openingSqft, brickPrice, cementPrice, sandPrice]);

  function buildSummaryText() {
    const dimText =
      wallMode === "room"
        ? `အလျား ${result.L} ပေ × အနံ ${result.W} ပေ × အမြင့် ${result.H} ပေ (၄ ဖက်ပတ်လည်)`
        : `အလျား ${result.L} ပေ × အမြင့် ${result.H} ပေ (နံရံတစ်ဖက်)`;

    const lines = [
      `🧱 အုတ်နံရံ ပစ္စည်းတွက်ချက်မှု (${thickness} လက်မအထူ)`,
      `• အတိုင်းအတာ: ${dimText}`,
      `• အသားတင် နံရံဧရိယာ: ${result.netArea.toLocaleString("en-US")} Sq.ft`,
      `• လိုအပ်မည့် အုတ်: ${result.bricks.toLocaleString("en-US")} လုံး`,
      `• ဘိလပ်မြေ: ${result.cementBagsRounded.toLocaleString("en-US")} အိတ် (ခန့်မှန်း ${result.cementBags} အိတ်)`,
      `• သဲပမာဏ: ${result.sandKyin} ကျင်း`,
    ];
    if (showCost && result.totalCost > 0) {
      lines.push(`• ခန့်မှန်းကုန်ကျငွေ: ${result.totalCost.toLocaleString("en-US")} ကျပ်`);
    }
    return lines.join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("တွက်ချက်မှု ရလဒ်ကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "🧱 အုတ်နံရံ ပစ္စည်းတွက်ချက်မှု", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (result.netArea <= 0) {
      toast.info("အတိုင်းအတာ (ပေ) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title =
      wallMode === "room"
        ? `${result.L}×${result.W}×${result.H} ပေ (${thickness}" အုတ်)`
        : `${result.L}×${result.H} ပေ နံရံ (${thickness}" အုတ်)`;
    const summary = `အုတ် ${result.bricks.toLocaleString("en-US")} လုံး · ဘိလပ်မြေ ${result.cementBagsRounded} အိတ် · သဲ ${result.sandKyin} ကျင်း`;
    const next: SavedBrickCalc[] = [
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
          <Blocks className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">အုတ်နံရံ ပစ္စည်းတွက်ချက်မှု</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Input Card */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <span>🧱</span> အုတ်၊ ဘိလပ်မြေ နှင့် သဲ တွက်ချက်ရန်
            </h2>
            <p className="text-xs text-muted-foreground">
              အလျား၊ အနံ၊ အမြင့် (ပေ) နှင့် အုတ်နံရံ အထူ ရွေးချယ်ပြီး လိုအပ်မည့် ပစ္စည်းပမာဏကို ချက်ချင်း တွက်ချက်ပါ
            </p>
          </div>

          {/* Mode Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">တွက်ချက်မည့် ပုံစံ</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWallMode("room")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  wallMode === "room"
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                အခန်း ၄ ဖက်ပတ်လည်
                <span className="mt-0.5 block text-[10px] font-normal opacity-85">(အလျား + အနံ) × ၂ × အမြင့်</span>
              </button>
              <button
                type="button"
                onClick={() => setWallMode("single")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  wallMode === "single"
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                နံရံတစ်ဖက်တည်း
                <span className="mt-0.5 block text-[10px] font-normal opacity-85">အလျား × အမြင့်</span>
              </button>
            </div>
          </div>

          {/* Wall Thickness */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">အုတ်နံရံ အထူ</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setThickness("4.5")}
                className={`rounded-xl border px-3 py-2.5 text-sm font-extrabold transition ${
                  thickness === "4.5"
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                ၄.၅ လက်မ (4.5")
                <span className="block text-[10px] font-normal opacity-85">တစ်လွှာအုတ် (အခန်းကန့်)</span>
              </button>
              <button
                type="button"
                onClick={() => setThickness("9")}
                className={`rounded-xl border px-3 py-2.5 text-sm font-extrabold transition ${
                  thickness === "9"
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                ၉ လက်မ (9")
                <span className="block text-[10px] font-normal opacity-85">နှစ်လွှာအုတ် (အပြင်နံရံ)</span>
              </button>
            </div>
          </div>

          {/* Dimensions in Feet */}
          <div className={`grid gap-3 ${wallMode === "room" ? "grid-cols-3" : "grid-cols-2"}`}>
            <div className="space-y-1">
              <Label htmlFor="brick-len" className="text-xs font-bold">အလျား (ပေ)</Label>
              <Input
                id="brick-len"
                type="text"
                inputMode="decimal"
                value={lengthFt}
                onChange={(e) => setLengthFt(e.target.value)}
                placeholder="ဥပမာ - 20"
                className="h-11 text-base font-bold"
              />
            </div>

            {wallMode === "room" ? (
              <div className="space-y-1">
                <Label htmlFor="brick-wid" className="text-xs font-bold">အနံ (ပေ)</Label>
                <Input
                  id="brick-wid"
                  type="text"
                  inputMode="decimal"
                  value={widthFt}
                  onChange={(e) => setWidthFt(e.target.value)}
                  placeholder="ဥပမာ - 15"
                  className="h-11 text-base font-bold"
                />
              </div>
            ) : null}

            <div className="space-y-1">
              <Label htmlFor="brick-hgt" className="text-xs font-bold">အမြင့် (ပေ)</Label>
              <Input
                id="brick-hgt"
                type="text"
                inputMode="decimal"
                value={heightFt}
                onChange={(e) => setHeightFt(e.target.value)}
                placeholder="ဥပမာ - 10"
                className="h-11 text-base font-bold"
              />
            </div>
          </div>

          {/* Door / Window Deduction */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 p-3">
            <div className="space-y-0.5">
              <Label htmlFor="brick-open" className="text-xs font-bold text-foreground">
                တံခါး/ပြတင်းပေါက် အပေါက်ဧရိယာ (Sq.ft)
              </Label>
              <p className="text-[11px] text-muted-foreground">နှုတ်လိုပါက ထည့်ပါ (မနှုတ်လိုပါက 0 ထားပါ)</p>
            </div>
            <Input
              id="brick-open"
              type="text"
              inputMode="decimal"
              value={openingSqft}
              onChange={(e) => setOpeningSqft(e.target.value)}
              className="h-10 w-24 text-right font-bold"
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
                setWidthFt("");
                setHeightFt("");
                setOpeningSqft("0");
              }}
            >
              <RotateCcw className="size-3.5" /> ဂဏန်းများ ရှင်းမည်
            </Button>
          </div>
        </section>

        {/* Result Card */}
        <section className="space-y-4 rounded-2xl border-2 border-primary/30 bg-card p-4 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-base font-extrabold text-primary">
              <Calculator className="size-4" /> ခန့်မှန်း လိုအပ်မည့် ပစ္စည်းစာရင်း
            </h3>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
              {mmNum(String(result.netArea.toLocaleString("en-US")))} Sq.ft
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">အုတ်အရေအတွက်</p>
              <p className="mt-1 text-xl font-extrabold text-primary">
                {mmNum(result.bricks.toLocaleString("en-US"))}
              </p>
              <p className="text-[11px] font-bold text-foreground">လုံး</p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">ဘိလပ်မြေ</p>
              <p className="mt-1 text-xl font-extrabold text-primary">
                {mmNum(result.cementBagsRounded.toLocaleString("en-US"))}
              </p>
              <p className="text-[11px] font-bold text-foreground">
                အိတ် ({mmNum(String(result.cementBags))})
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-[11px] font-semibold text-muted-foreground">သဲပမာဏ</p>
              <p className="mt-1 text-xl font-extrabold text-primary">
                {mmNum(String(result.sandKyin))}
              </p>
              <p className="text-[11px] font-bold text-foreground">ကျင်း</p>
            </div>
          </div>

          {/* Optional Price Estimator */}
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-muted/30 p-3">
            <button
              type="button"
              onClick={() => setShowCost((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-foreground"
            >
              <span>💰 ကုန်ကျငွေ ခန့်မှန်းတွက်ချက်ရန် (ကာလပေါက်ဈေး ထည့်တွက်မည်)</span>
              <span className="text-primary">{showCost ? "ပိတ်မည်" : "ဖွင့်မည်"}</span>
            </button>

            {showCost ? (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px]">အုတ် ၁ လုံး (ကျပ်)</Label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="250"
                      value={brickPrice}
                      onChange={(e) => setBrickPrice(e.target.value)}
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">ဘိလပ်မြေ ၁ အိတ်</Label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="28000"
                      value={cementPrice}
                      onChange={(e) => setCementPrice(e.target.value)}
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">သဲ ၁ ကျင်း (ကျပ်)</Label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="45000"
                      value={sandPrice}
                      onChange={(e) => setSandPrice(e.target.value)}
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                </div>

                {result.totalCost > 0 ? (
                  <div className="rounded-lg bg-primary/10 px-3 py-2 text-center">
                    <p className="text-xs text-muted-foreground">ပစ္စည်းဖိုး ခန့်မှန်းစုစုပေါင်း</p>
                    <p className="text-lg font-extrabold text-primary">
                      {mmNum(result.totalCost.toLocaleString("en-US"))} ကျပ်
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            * မှတ်ချက် — ၁၀၀ စတုရန်းပေ (100 Sq.ft) လျှင် ၄.၅" နံရံအတွက် အုတ် ၅၅၀ လုံး၊ ဘိလပ်မြေ ၂.၅ အိတ်၊ သဲ ၀.၂၅ ကျင်း နှင့် ၉" နံရံအတွက် အုတ် ၁,၁၀၀ လုံး၊ ဘိလပ်မြေ ၅.၅ အိတ်၊ သဲ ၀.၅၅ ကျင်း စံနှုန်း (အပို ၅% အပါအဝင်) ဖြင့် အကြမ်းဖျင်း တွက်ချက်ထားခြင်း ဖြစ်ပါသည်။
          </p>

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
