import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Calculator,
  Coins,
  Copy,
  Globe,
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

type GoldTab = "world" | "local" | "budget";

type SavedGoldCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "gold-calculator-history-v1";

// ၁ ကျပ်သား = ၁၆ ပဲ = ၁၂၀ ရွေး = ၂၄၀ ရွေးခြမ်း = ၆၀၀ ဆန်စေ့ = ၁၂၀၀ ဆန်စေ့ခြမ်း
const PAE_PER_KYAT = 16;
const YWAY_PER_KYAT = 120; // ၁ ပဲ = ၇.၅ ရွေး (၇ ရွေးခြမ်း)
const YWAY_CHAN_PER_KYAT = 240; // ၁ ရွေး = ၂ ရွေးခြမ်း (၁ ကျပ်သား = ၂၄၀ ရွေးခြမ်း)
const SAN_PER_KYAT = 600; // ၁ ရွေး = ၅ ဆန်စေ့ (၁ ရွေးခြမ်း = ၂.၅ ဆန်စေ့)

// ၁ ပေါင် = ၁၆ အောင်စ | ၁ ပိဿာ = ၃.၆ ပေါင် (၅၇.၆ အောင်စ) = ၁၀၀ ကျပ်သား
const OZ_PER_LB = 16;
const LB_PER_VISS = 3.6;
const OZ_PER_VISS = LB_PER_VISS * OZ_PER_LB; // 57.6 oz
const KYAT_PER_VISS = 100;
const OZ_PER_KYAT = OZ_PER_VISS / KYAT_PER_VISS; // 0.576 oz per 1 Kyatthar
const KYAT_PER_OZ = KYAT_PER_VISS / OZ_PER_VISS; // 100 / 57.6 = 1.7361111... Kyatthar per 1 oz

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function kyatToKyatPaeYwayChanSan(totalKyat: number) {
  if (!Number.isFinite(totalKyat) || totalKyat <= 0) {
    return { kyat: 0, pae: 0, yway: 0, ywayChan: 0, san: 0 };
  }
  const totalSan = Math.round(totalKyat * SAN_PER_KYAT * 100) / 100;
  const kyat = Math.floor(totalSan / SAN_PER_KYAT);
  const remAfterKyat = totalSan - kyat * SAN_PER_KYAT;

  const sanPerPae = SAN_PER_KYAT / PAE_PER_KYAT; // 37.5 ဆန်စေ့
  const pae = Math.floor(remAfterKyat / sanPerPae);
  const remAfterPae = remAfterKyat - pae * sanPerPae;

  // ၁ ရွေး = ၅ ဆန်စေ့
  const yway = Math.floor(remAfterPae / 5);
  const remAfterYway = remAfterPae - yway * 5;

  // ၁ ရွေးခြမ်း = ၂.၅ ဆန်စေ့
  const ywayChan = Math.floor(remAfterYway / 2.5);
  const san = Math.round((remAfterYway - ywayChan * 2.5) * 10) / 10;

  return { kyat, pae, yway, ywayChan, san };
}

export function GoldCalculatorPage() {
  const goHome = useGoHome();
  const [tab, setTab] = useState<GoldTab>("local");

  // 1. World Gold (USD/oz -> MMK/ကျပ်သား)
  const [worldGoldUsd, setWorldGoldUsd] = useState("2650");
  const [usdRateMmk, setUsdRateMmk] = useState("4500");

  // 2. Local Gold (ကျပ်/ပဲ/ရွေး/ရွေးခြမ်း/ဆန်စေ့ -> ကျသင့်ငွေ)
  const [pricePerKyat, setPricePerKyat] = useState("6868800");
  const [kyatVal, setKyatVal] = useState("1");
  const [paeVal, setPaeVal] = useState("4");
  const [ywayVal, setYwayVal] = useState("0");
  const [ywayChanVal, setYwayChanVal] = useState("0");
  const [sanVal, setSanVal] = useState("0");
  const [makingFee, setMakingFee] = useState("0");

  // 3. Budget -> Gold Weight (ငွေပမာဏ -> ကျပ်/ပဲ/ရွေး/ရွေးခြမ်း/ဆန်စေ့)
  const [budgetMmk, setBudgetMmk] = useState("3000000");
  const [budgetGoldPrice, setBudgetGoldPrice] = useState("6868800");

  const [history, setHistory] = useState<SavedGoldCalc[]>(() => readCache<SavedGoldCalc[]>(HISTORY_KEY) ?? []);

  // Calculation 1: World Gold -> Myanmar Kyatthar
  const worldResult = useMemo(() => {
    const ozUsd = parseNum(worldGoldUsd);
    const fx = parseNum(usdRateMmk);

    const usdPerKyat = ozUsd * OZ_PER_KYAT;
    const mmkPerOz = Math.round(ozUsd * fx);
    const mmkPerKyat = Math.round(ozUsd * OZ_PER_KYAT * fx);
    const mmkPerPae = Math.round((ozUsd * OZ_PER_KYAT * fx) / PAE_PER_KYAT);
    const mmkPerYway = Math.round((ozUsd * OZ_PER_KYAT * fx) / YWAY_PER_KYAT);
    const mmkPerYwayChan = Math.round((ozUsd * OZ_PER_KYAT * fx) / YWAY_CHAN_PER_KYAT);
    const mmkPerPound = Math.round(ozUsd * OZ_PER_LB * fx);
    const mmkPerViss = Math.round(ozUsd * OZ_PER_VISS * fx);

    return {
      usdPerKyat: Math.round(usdPerKyat * 10000) / 10000,
      mmkPerOz,
      mmkPerKyat,
      mmkPerPae,
      mmkPerYway,
      mmkPerYwayChan,
      mmkPerPound,
      mmkPerViss,
    };
  }, [worldGoldUsd, usdRateMmk]);

  // Calculation 2: Local Gold
  const localResult = useMemo(() => {
    const rate = parseNum(pricePerKyat);
    const k = parseNum(kyatVal);
    const p = parseNum(paeVal);
    const y = parseNum(ywayVal);
    const yc = parseNum(ywayChanVal);
    const s = parseNum(sanVal);
    const fee = parseNum(makingFee);

    // 1 Kyat = 16 Pae = 120 Yway = 240 Yway-Chan = 600 San
    const totalKyat =
      k +
      p / PAE_PER_KYAT +
      y / YWAY_PER_KYAT +
      yc / YWAY_CHAN_PER_KYAT +
      s / SAN_PER_KYAT;
    const totalYway = totalKyat * YWAY_PER_KYAT;
    const totalYwayChan = totalKyat * YWAY_CHAN_PER_KYAT;
    const totalOz = totalKyat * OZ_PER_KYAT;
    const goldCost = Math.round(totalKyat * rate);
    const totalCost = goldCost + Math.round(fee);

    return {
      totalKyat: Math.round(totalKyat * 100000) / 100000,
      totalYway: Math.round(totalYway * 100) / 100,
      totalYwayChan: Math.round(totalYwayChan * 100) / 100,
      totalOz: Math.round(totalOz * 10000) / 10000,
      goldCost,
      totalCost,
    };
  }, [pricePerKyat, kyatVal, paeVal, ywayVal, ywayChanVal, sanVal, makingFee]);

  // Calculation 3: Budget -> Gold Weight
  const budgetResult = useMemo(() => {
    const money = parseNum(budgetMmk);
    const rate = parseNum(budgetGoldPrice);
    const totalKyat = rate > 0 ? money / rate : 0;
    const kpy = kyatToKyatPaeYwayChanSan(totalKyat);
    const totalOz = Math.round(totalKyat * OZ_PER_KYAT * 10000) / 10000;

    return {
      totalKyat: Math.round(totalKyat * 100000) / 100000,
      ...kpy,
      totalOz,
    };
  }, [budgetMmk, budgetGoldPrice]);

  function applyWorldRateToLocal() {
    if (worldResult.mmkPerKyat <= 0) return;
    const val = String(worldResult.mmkPerKyat);
    setPricePerKyat(val);
    setBudgetGoldPrice(val);
    toast.success(`၁ ကျပ်သားဈေး ${worldResult.mmkPerKyat.toLocaleString("en-US")} ကျပ်ကို ထည့်သွင်းပြီးပါပြီ။`);
  }

  function formatWeightLabel(k: number, p: number, y: number, yc: number, s: number) {
    const parts = [`${k} ကျပ်`, `${p} ပဲ`, `${y} ရွေး`];
    if (yc > 0) parts.push(`${yc} ရွေးခြမ်း`);
    if (s > 0) parts.push(`${s} ဆန်`);
    return parts.join(" ");
  }

  function buildSummaryText() {
    if (tab === "world") {
      return [
        `🌍 ကမ္ဘာ့ရွှေဈေး → မြန်မာ့ရွှေဈေး တွက်ချက်မှု`,
        `• စံနှုန်း: ၁ ပိဿာ = ၃.၆ ပေါင် (၅၇.၆ အောင်စ) = ၁၀၀ ကျပ်သား`,
        `• ကမ္ဘာ့ရွှေဈေး: $${parseNum(worldGoldUsd).toLocaleString("en-US")} / oz`,
        `• ဒေါ်လာငွေလဲနှုန်း: 1 USD = ${parseNum(usdRateMmk).toLocaleString("en-US")} ကျပ်`,
        `• ၁ ကျပ်သား (0.576 oz) ဈေး: ${worldResult.mmkPerKyat.toLocaleString("en-US")} ကျပ်`,
        `• ၁ ပဲ ဈေး: ${worldResult.mmkPerPae.toLocaleString("en-US")} ကျပ် · ၁ ရွေး ဈေး: ${worldResult.mmkPerYway.toLocaleString("en-US")} ကျပ် · ၁ ရွေးခြမ်း ဈေး: ${worldResult.mmkPerYwayChan.toLocaleString("en-US")} ကျပ်`,
        `• ၁ အောင်စ (1 oz) ဈေး: ${worldResult.mmkPerOz.toLocaleString("en-US")} ကျပ်`,
        `• ၁ ပေါင် (16 oz) ဈေး: ${worldResult.mmkPerPound.toLocaleString("en-US")} ကျပ်`,
        `• ၁ ပိဿာ (57.6 oz) ဈေး: ${worldResult.mmkPerViss.toLocaleString("en-US")} ကျပ်`,
      ].join("\n");
    }
    if (tab === "local") {
      const weightStr = formatWeightLabel(
        parseNum(kyatVal),
        parseNum(paeVal),
        parseNum(ywayVal),
        parseNum(ywayChanVal),
        parseNum(sanVal)
      );
      return [
        `🪙 မြန်မာ့ရွှေဈေး တွက်ချက်မှု`,
        `• ရွှေချိန်: ${weightStr} (${localResult.totalKyat} ကျပ်သား / ${localResult.totalOz} oz)`,
        `• ၁ ကျပ်သားဈေး: ${parseNum(pricePerKyat).toLocaleString("en-US")} ကျပ်`,
        `• ရွှေဖိုး: ${localResult.goldCost.toLocaleString("en-US")} ကျပ်`,
        parseNum(makingFee) > 0 ? `• လက်ခ/အလျော့တွက်: ${parseNum(makingFee).toLocaleString("en-US")} ကျပ်` : null,
        `• စုစုပေါင်း ကျသင့်ငွေ: ${localResult.totalCost.toLocaleString("en-US")} ကျပ်`,
      ]
        .filter(Boolean)
        .join("\n");
    }
    const weightStr = formatWeightLabel(
      budgetResult.kyat,
      budgetResult.pae,
      budgetResult.yway,
      budgetResult.ywayChan,
      budgetResult.san
    );
    return [
      `💰 ငွေပမာဏမှ ရွှေချိန် တွက်ချက်မှု`,
      `• ဝယ်ယူမည့်ငွေ: ${parseNum(budgetMmk).toLocaleString("en-US")} ကျပ်`,
      `• ၁ ကျပ်သားဈေး: ${parseNum(budgetGoldPrice).toLocaleString("en-US")} ကျပ်`,
      `• ရရှိမည့် ရွှေချိန်: ${weightStr} (${budgetResult.totalKyat} ကျပ်သား)`,
    ].join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("ရွှေဈေး တွက်ချက်မှုကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "🪙 ရွှေဈေး နှင့် ကမ္ဘာ့ရွှေဈေး တွက်နည်း", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    let title = "";
    let summary = "";
    if (tab === "world") {
      if (worldResult.mmkPerKyat <= 0) return;
      title = `ကမ္ဘာ့ရွှေ $${parseNum(worldGoldUsd)} · FX ${parseNum(usdRateMmk)}`;
      summary = `၁ ကျပ်သား = ${worldResult.mmkPerKyat.toLocaleString("en-US")} ကျပ်`;
    } else if (tab === "local") {
      if (localResult.totalCost <= 0) return;
      title = formatWeightLabel(
        parseNum(kyatVal),
        parseNum(paeVal),
        parseNum(ywayVal),
        parseNum(ywayChanVal),
        parseNum(sanVal)
      );
      summary = `${localResult.totalCost.toLocaleString("en-US")} ကျပ် (@ ${parseNum(pricePerKyat).toLocaleString("en-US")})`;
    } else {
      if (budgetResult.totalKyat <= 0) return;
      title = `ငွေ ${parseNum(budgetMmk).toLocaleString("en-US")} ကျပ်စာ`;
      summary = formatWeightLabel(
        budgetResult.kyat,
        budgetResult.pae,
        budgetResult.yway,
        budgetResult.ywayChan,
        budgetResult.san
      );
    }

    const next: SavedGoldCalc[] = [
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
          <Coins className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">ရွှေဈေး နှင့် ကမ္ဘာ့ရွှေဈေး တွက်နည်း</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Mode Switcher */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <span>🪙</span> ကမ္ဘာ့ရွှေဈေး နှင့် မြန်မာ့ရွှေဈေး တွက်ချက်ရန်
            </h2>
            <p className="text-xs text-muted-foreground">
              ၁ ကျပ်သား = ၁၆ ပဲ = ၁၂၀ ရွေး = ၂၄၀ ရွေးခြမ်း = ၆၀၀ ဆန်စေ့ · ၁ ပိဿာ = ၅၇.၆ အောင်စ
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setTab("local")}
              className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                tab === "local"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              မြန်မာ့ရွှေတွက်
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">ကျပ်·ပဲ·ရွေး·ရွေးခြမ်း</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("world")}
              className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                tab === "world"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              ကမ္ဘာ့ရွှေဈေး
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">USD/oz → ကျပ်</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("budget")}
              className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                tab === "budget"
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-background text-foreground"
              }`}
            >
              ငွေဖြင့်ရွှေချိန်
              <span className="mt-0.5 block text-[10px] font-normal opacity-85">ကျပ် → ကျပ်·ပဲ·ရွေး</span>
            </button>
          </div>

          {/* TAB 1: WORLD GOLD */}
          {tab === "world" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="world-oz" className="text-xs font-bold">ကမ္ဘာ့ရွှေဈေး (USD / oz)</Label>
                  <Input
                    id="world-oz"
                    type="text"
                    inputMode="decimal"
                    value={worldGoldUsd}
                    onChange={(e) => setWorldGoldUsd(e.target.value)}
                    placeholder="ဥပမာ - 2650"
                    className="h-11 text-base font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="world-fx" className="text-xs font-bold">ဒေါ်လာဈေး (1 USD = ကျပ်)</Label>
                  <Input
                    id="world-fx"
                    type="text"
                    inputMode="numeric"
                    value={usdRateMmk}
                    onChange={(e) => setUsdRateMmk(e.target.value)}
                    placeholder="ဥပမာ - 4500"
                    className="h-11 text-base font-bold"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
                <p className="font-bold text-primary">⚖️ အတိအကျ စံနှုန်း</p>
                <p className="mt-0.5 text-muted-foreground">
                  ၁ ပေါင် = {mmNum(String(OZ_PER_LB))} အောင်စ · ၁ ပိဿာ = {mmNum(String(LB_PER_VISS))} ပေါင် ({mmNum(String(OZ_PER_VISS))} အောင်စ) = {mmNum(String(KYAT_PER_VISS))} ကျပ်သား
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  ၁ ကျပ်သား = {mmNum(String(OZ_PER_KYAT))} အောင်စ (၁ အောင်စ = {mmNum(String(Math.round(KYAT_PER_OZ * 10000) / 10000))} ကျပ်သား)
                </p>
              </div>
            </div>
          ) : null}

          {/* TAB 2: LOCAL GOLD */}
          {tab === "local" ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="gold-rate" className="text-xs font-bold">ရွှေ ၁ ကျပ်သား ပေါက်ဈေး (ကျပ်)</Label>
                <Input
                  id="gold-rate"
                  type="text"
                  inputMode="numeric"
                  value={pricePerKyat}
                  onChange={(e) => setPricePerKyat(e.target.value)}
                  placeholder="ဥပမာ - 6868800"
                  className="h-11 text-base font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="gold-kyat" className="text-xs font-bold">ကျပ် (၁၆ ပဲ)</Label>
                  <Input
                    id="gold-kyat"
                    type="text"
                    inputMode="decimal"
                    value={kyatVal}
                    onChange={(e) => setKyatVal(e.target.value)}
                    className="h-11 text-base font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="gold-pae" className="text-xs font-bold">ပဲ (၇.၅ ရွေး)</Label>
                  <Input
                    id="gold-pae"
                    type="text"
                    inputMode="decimal"
                    value={paeVal}
                    onChange={(e) => setPaeVal(e.target.value)}
                    className="h-11 text-base font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="gold-yway" className="text-xs font-bold">ရွေး (၁၂၀/ကျပ်)</Label>
                  <Input
                    id="gold-yway"
                    type="text"
                    inputMode="decimal"
                    value={ywayVal}
                    onChange={(e) => setYwayVal(e.target.value)}
                    className="h-11 text-base font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="gold-yway-chan" className="text-xs font-bold">ရွေးခြမ်း (၂၄၀/ကျပ်)</Label>
                  <Input
                    id="gold-yway-chan"
                    type="text"
                    inputMode="decimal"
                    value={ywayChanVal}
                    onChange={(e) => setYwayChanVal(e.target.value)}
                    className="h-11 text-base font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="gold-san" className="text-xs font-bold">ဆန်စေ့ (၆၀၀/ကျပ်)</Label>
                  <Input
                    id="gold-san"
                    type="text"
                    inputMode="decimal"
                    value={sanVal}
                    onChange={(e) => setSanVal(e.target.value)}
                    className="h-11 text-base font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="gold-fee" className="text-xs font-bold">လက်ခ / အလျော့တွက် (ကျပ်) — စိတ်ကြိုက်ထည့်ပါ</Label>
                <Input
                  id="gold-fee"
                  type="text"
                  inputMode="numeric"
                  value={makingFee}
                  onChange={(e) => setMakingFee(e.target.value)}
                  placeholder="0"
                  className="h-10 text-sm font-bold"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                  onClick={() => {
                    setKyatVal("0");
                    setPaeVal("0");
                    setYwayVal("0");
                    setYwayChanVal("0");
                    setSanVal("0");
                    setMakingFee("0");
                  }}
                >
                  <RotateCcw className="size-3.5" /> ရှင်းမည်
                </Button>
              </div>
            </div>
          ) : null}

          {/* TAB 3: BUDGET -> WEIGHT */}
          {tab === "budget" ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="budget-mmk" className="text-xs font-bold">ဝယ်ယူလိုသော ငွေပမာဏ (ကျပ်)</Label>
                <Input
                  id="budget-mmk"
                  type="text"
                  inputMode="numeric"
                  value={budgetMmk}
                  onChange={(e) => setBudgetMmk(e.target.value)}
                  placeholder="ဥပမာ - 3000000"
                  className="h-11 text-base font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="budget-rate" className="text-xs font-bold">ရွှေ ၁ ကျပ်သား ပေါက်ဈေး (ကျပ်)</Label>
                <Input
                  id="budget-rate"
                  type="text"
                  inputMode="numeric"
                  value={budgetGoldPrice}
                  onChange={(e) => setBudgetGoldPrice(e.target.value)}
                  placeholder="ဥပမာ - 6868800"
                  className="h-11 text-base font-bold"
                />
              </div>
            </div>
          ) : null}
        </section>

        {/* RESULT CARD */}
        <section className="space-y-4 rounded-2xl border-2 border-primary/30 bg-card p-4 shadow-card">
          <h3 className="flex items-center gap-1.5 text-base font-extrabold text-primary">
            {tab === "world" ? <Globe className="size-4" /> : <Calculator className="size-4" />} တွက်ချက်မှု ရလဒ်
          </h3>

          {tab === "world" ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-primary/10 p-4 text-center">
                <p className="text-xs font-semibold text-muted-foreground">မြန်မာ့ရွှေ ၁ ကျပ်သား (0.576 oz) ဈေး</p>
                <p className="mt-1 text-2xl font-extrabold text-primary">
                  {mmNum(worldResult.mmkPerKyat.toLocaleString("en-US"))} ကျပ်
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  ၁ ကျပ်သား = ${mmNum(String(worldResult.usdPerKyat))} USD ({mmNum(String(OZ_PER_KYAT))} oz)
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2.5 h-8 text-xs font-bold"
                  onClick={applyWorldRateToLocal}
                >
                  ဤ ၁ ကျပ်သားဈေးဖြင့် မြန်မာ့ရွှေ ဆက်တွက်မည်
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">၁ ပဲသား ဈေး</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(worldResult.mmkPerPae.toLocaleString("en-US"))} ကျပ်
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">၁ ရွေး ဈေး</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(worldResult.mmkPerYway.toLocaleString("en-US"))} ကျပ်
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">၁ ရွေးခြမ်း ဈေး</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(worldResult.mmkPerYwayChan.toLocaleString("en-US"))} ကျပ်
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">၁ အောင်စ (1 oz) ဈေး</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(worldResult.mmkPerOz.toLocaleString("en-US"))} ကျပ်
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">၁ ပေါင် (16 oz) ဈေး</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(worldResult.mmkPerPound.toLocaleString("en-US"))} ကျပ်
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">၁ ပိဿာ (57.6 oz) ဈေး</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(worldResult.mmkPerViss.toLocaleString("en-US"))} ကျပ်
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "local" ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-primary/10 p-4 text-center">
                <p className="text-xs font-semibold text-muted-foreground">စုစုပေါင်း ကျသင့်ငွေ</p>
                <p className="mt-1 text-2xl font-extrabold text-primary">
                  {mmNum(localResult.totalCost.toLocaleString("en-US"))} ကျပ်
                </p>
                {parseNum(makingFee) > 0 ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    ရွှေဖိုး {mmNum(localResult.goldCost.toLocaleString("en-US"))} ကျပ် + လက်ခ {mmNum(parseNum(makingFee).toLocaleString("en-US"))} ကျပ်
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">ကျပ်သား စုစုပေါင်း</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(String(localResult.totalKyat))} ကျပ်
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">ရွေး စုစုပေါင်း</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(String(localResult.totalYway))} ရွေး
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">ရွေးခြမ်း စုစုပေါင်း</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(String(localResult.totalYwayChan))} ခြမ်း
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background p-2.5">
                  <p className="text-[10px] text-muted-foreground">အောင်စ (oz)</p>
                  <p className="mt-0.5 text-sm font-extrabold text-foreground">
                    {mmNum(String(localResult.totalOz))} oz
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "budget" ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-primary/10 p-4 text-center">
                <p className="text-xs font-semibold text-muted-foreground">ရရှိမည့် မြန်မာ့ရွှေချိန်</p>
                <p className="mt-1 text-xl font-extrabold text-primary">
                  {mmNum(String(budgetResult.kyat))} ကျပ် {mmNum(String(budgetResult.pae))} ပဲ {mmNum(String(budgetResult.yway))} ရွေး
                  {budgetResult.ywayChan > 0 ? ` ${mmNum(String(budgetResult.ywayChan))} ရွေးခြမ်း` : ""}
                  {budgetResult.san > 0 ? ` ${mmNum(String(budgetResult.san))} ဆန်` : ""}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  ({mmNum(String(budgetResult.totalKyat))} ကျပ်သား · {mmNum(String(budgetResult.totalOz))} oz)
                </p>
              </div>
            </div>
          ) : null}

          {/* Formula Reference */}
          <div className="space-y-1 rounded-xl border border-border/80 bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="font-bold text-foreground">📐 အလေးချိန်နှင့် ရွှေတိုင်းတာရေး စံနှုန်း အကျဉ်းချုပ်</p>
            <p>• ၁ ကျပ်သား = ၁၆ ပဲ = ၁၂၀ ရွေး = ၂၄၀ ရွေးခြမ်း = ၆၀၀ ဆန်စေ့ = ၁,၂၀၀ ဆန်စေ့ခြမ်း</p>
            <p>• ၁ ပဲ = ၇ ရွေးခြမ်း (၇.၅ ရွေး) · ၁ ရွေး = ၂ ရွေးခြမ်း = ဆန် ၅ စေ့</p>
            <p>• ၁ ပေါင် = ၁၆ အောင်စ · ၁ ပိဿာ = ၃.၆ ပေါင် (၅၇.၆ အောင်စ) = ၁၀၀ ကျပ်သား</p>
            <p>• ၁ ကျပ်သား = 0.576 အောင်စ (၁ ကျပ်သားဈေး = ကမ္ဘာ့ရွှေဈေး × 0.576 × ဒေါ်လာဈေး)</p>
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
