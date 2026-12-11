import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bike,
  BookmarkCheck,
  BookmarkPlus,
  Cake,
  Calculator,
  CalendarDays,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  Fuel,
  History,
  KeyRound,
  LandPlot,
  Navigation,
  Percent,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Trees,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PageBanner } from "@/components/app/PageBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { readCache, useOnline, writeCache } from "@/lib/offline";
import { useGoHome } from "@/lib/native-back";
import {
  CALC_CACHE_KEY,
  DEFAULT_CALCULATIONS,
  evaluateFormula,
  fetchCalculations,
  toLatinDigits,
  type CalcFormula,
} from "@/lib/daily-calculations";

/* -------------------------------------------------------------------------- */
/* Offline Calculation History Storage                                        */
/* -------------------------------------------------------------------------- */

const CALC_HISTORY_KEY = "daily-calculations-saved-history-v1";
const MAX_HISTORY_ITEMS = 100;

export type SavedCalcEntry = {
  id: string;
  category: string;
  summary: string;
  details: string;
  savedAt: string;
};

function loadSavedHistory(): SavedCalcEntry[] {
  try {
    const raw = window.localStorage.getItem(CALC_HISTORY_KEY);
    if (!raw) return readCache<SavedCalcEntry[]>(CALC_HISTORY_KEY) ?? [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return readCache<SavedCalcEntry[]>(CALC_HISTORY_KEY) ?? [];
  }
}

function persistSavedHistory(entries: SavedCalcEntry[]) {
  try {
    window.localStorage.setItem(CALC_HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
  writeCache(CALC_HISTORY_KEY, entries);
}

function SaveHistoryButton({
  disabled,
  onSave,
}: {
  disabled?: boolean;
  onSave: () => void;
}) {
  const [justSaved, setJustSaved] = useState(false);

  return (
    <Button
      type="button"
      size="sm"
      variant={justSaved ? "secondary" : "outline"}
      disabled={disabled}
      onClick={() => {
        onSave();
        setJustSaved(true);
        window.setTimeout(() => setJustSaved(false), 1800);
      }}
      className="gap-1.5 font-bold"
    >
      {justSaved ? (
        <>
          <BookmarkCheck className="size-3.5 text-emerald-600" /> မှတ်တမ်းသိမ်းပြီး
        </>
      ) : (
        <>
          <BookmarkPlus className="size-3.5 text-primary" /> မှတ်တမ်းသိမ်းမည်
        </>
      )}
    </Button>
  );
}

type SaveHandler = (category: string, summary: string, details: string) => void;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function parseNum(v: string): number {
  const n = Number(toLatinDigits(v).replace(/,/g, "").trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function parseIntStrict(v: string): number {
  const clean = toLatinDigits(v).replace(/,/g, "").trim();
  if (!clean) return 0;
  const n = Math.floor(Number(clean));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function parseIntAllowZero(v: string): number | null {
  const clean = toLatinDigits(v).replace(/,/g, "").trim();
  if (!clean) return null;
  const n = Math.floor(Number(clean));
  return Number.isFinite(n) ? n : null;
}

function formatSmartNumber(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "";
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function formatDuration(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "၀ မိနစ်";
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} မိနစ်`;
  if (m === 0) return `${h} နာရီ`;
  return `${h} နာရီ ${m} မိနစ်`;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* 1. စက်သုံးဆီတွက်နည်း */
function SmartFuelCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [liter, setLiter] = useState("");
  const [gallon, setGallon] = useState("");
  const [barrel, setBarrel] = useState("");

  function onLiterChange(val: string) {
    setLiter(val);
    const num = Number(toLatinDigits(val).replace(/,/g, "").trim());
    if (!val.trim() || !Number.isFinite(num)) {
      setGallon("");
      setBarrel("");
      return;
    }
    setGallon(formatSmartNumber(num * 4.4));
    setBarrel(formatSmartNumber(num * 220));
  }

  function onGallonChange(val: string) {
    setGallon(val);
    const num = Number(toLatinDigits(val).replace(/,/g, "").trim());
    if (!val.trim() || !Number.isFinite(num)) {
      setLiter("");
      setBarrel("");
      return;
    }
    setLiter(formatSmartNumber(num / 4.4));
    setBarrel(formatSmartNumber(num * 50));
  }

  function onBarrelChange(val: string) {
    setBarrel(val);
    const num = Number(toLatinDigits(val).replace(/,/g, "").trim());
    if (!val.trim() || !Number.isFinite(num)) {
      setLiter("");
      setGallon("");
      return;
    }
    setLiter(formatSmartNumber(num / 220));
    setGallon(formatSmartNumber(num / 50));
  }

  function clearAll() {
    setLiter("");
    setGallon("");
    setBarrel("");
  }

  const hasValue = Boolean(liter || gallon || barrel);

  return (
    <div className="overflow-hidden rounded-2xl border border-amber-300/80 bg-card shadow-card dark:border-amber-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-amber-500 to-orange-500 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Fuel className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
            ၁ ပေပါ = ၅၀ ဂါလံ = ၂၂၀ လီတာ (၁ ဂါလံ = ၄.၄ လီတာ) — ကြိုက်နှစ်သက်ရာ တစ်ကွက်တွင် ဈေးရိုက်ထည့်ရုံဖြင့် ကျန် ၂ မျိုး အလိုအလျောက် ပြောင်းပေးပါမည်။
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/40 p-2.5 dark:border-amber-900 dark:bg-amber-950/20">
              <Label htmlFor="fuel-liter" className="text-xs font-bold text-amber-900 dark:text-amber-200">
                ၁ လီတာဈေး (ကျပ်)
              </Label>
              <Input
                id="fuel-liter"
                inputMode="decimal"
                placeholder="3000"
                value={liter}
                onChange={(e) => onLiterChange(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>

            <div className="space-y-1 rounded-xl border border-orange-200 bg-orange-50/40 p-2.5 dark:border-orange-900 dark:bg-orange-950/20">
              <Label htmlFor="fuel-gallon" className="text-xs font-bold text-orange-900 dark:text-orange-200">
                ၁ ဂါလံဈေး (၄.၄ လီတာ)
              </Label>
              <Input
                id="fuel-gallon"
                inputMode="decimal"
                placeholder="13200"
                value={gallon}
                onChange={(e) => onGallonChange(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>

            <div className="space-y-1 rounded-xl border border-rose-200 bg-rose-50/40 p-2.5 dark:border-rose-900 dark:bg-rose-950/20">
              <Label htmlFor="fuel-barrel" className="text-xs font-bold text-rose-900 dark:text-rose-200">
                ၁ ပေပါဈေး (၅၀ ဂါလံ)
              </Label>
              <Input
                id="fuel-barrel"
                inputMode="decimal"
                placeholder="660000"
                value={barrel}
                onChange={(e) => onBarrelChange(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>
          </div>

          {hasValue && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SaveHistoryButton
                onSave={() =>
                  onSaveRecord(
                    "စက်သုံးဆီတွက်နည်း",
                    `၁ လီတာ: ${liter} ကျပ် · ၁ ဂါလံ: ${gallon} ကျပ်`,
                    `၁ လီတာ = ${liter} ကျပ်\n၁ ဂါလံ (၄.၄ လီတာ) = ${gallon} ကျပ်\n၁ ပေပါ (၅၀ ဂါလံ) = ${barrel} ကျပ်`
                  )
                }
              />
              <Button type="button" size="sm" variant="ghost" onClick={clearAll}>
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 2. မီတာခ တွက်နည်း */
type MeterTier = { label: string; min: number; max: number; rate: number };

const RESIDENTIAL_TIERS: MeterTier[] = [
  { label: "1 - 50 ယူနစ်", min: 0, max: 50, rate: 50 },
  { label: "51 - 100 ယူနစ်", min: 50, max: 100, rate: 100 },
  { label: "101 - 200 ယူနစ်", min: 100, max: 200, rate: 150 },
  { label: "201 ယူနစ်အထက်", min: 200, max: Infinity, rate: 300 },
];

const COMMERCIAL_TIERS: MeterTier[] = [
  { label: "1 - 5,000 ယူနစ်", min: 0, max: 5000, rate: 250 },
  { label: "5,001 - 20,000 ယူနစ်", min: 5000, max: 20000, rate: 400 },
  { label: "20,001 ယူနစ်အထက်", min: 20000, max: Infinity, rate: 500 },
];

function SmartMeterCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [meterType, setMeterType] = useState<"residential" | "commercial">("residential");
  const [unitInput, setUnitInput] = useState("");

  const units = parseNum(unitInput);
  const tiers = meterType === "residential" ? RESIDENTIAL_TIERS : COMMERCIAL_TIERS;
  const breakdown = tiers.map((t) => {
    const used = Math.max(0, Math.min(units, t.max) - t.min);
    return { ...t, used, cost: used * t.rate };
  });
  const totalCost = breakdown.reduce((s, b) => s + b.cost, 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-300/80 bg-card shadow-card dark:border-indigo-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Zap className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMeterType("residential")}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                meterType === "residential"
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              အိမ်သုံးအမျိုးအစား
            </button>
            <button
              type="button"
              onClick={() => setMeterType("commercial")}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                meterType === "commercial"
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              အိမ်သုံးမဟုတ်သည့်အမျိုးအစား
            </button>
          </div>

          <div className="space-y-1">
            <Label htmlFor="meter-units" className="text-xs font-bold">
              သုံးစွဲသည့် မီတာယူနစ် (Unit)
            </Label>
            <Input
              id="meter-units"
              inputMode="decimal"
              placeholder="ဥပမာ - 250"
              value={unitInput}
              onChange={(e) => setUnitInput(e.target.value)}
              className="h-10 text-base font-extrabold text-primary"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-300 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950/40">
            <div>
              <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-200">စုစုပေါင်း ကျသင့်မီတာခ</p>
              <p className="text-lg font-extrabold text-indigo-700 dark:text-indigo-300">
                {totalCost.toLocaleString("en-US", { maximumFractionDigits: 2 })} ကျပ်
              </p>
            </div>
            {units > 0 && (
              <div className="flex items-center gap-1.5">
                <SaveHistoryButton
                  onSave={() => {
                    const typeName = meterType === "residential" ? "အိမ်သုံး" : "အိမ်သုံးမဟုတ်";
                    const tierLines = breakdown
                      .filter((b) => b.used > 0)
                      .map((b) => `• ${b.label}: ${b.used} ယူနစ် × ${b.rate} = ${b.cost.toLocaleString("en-US")} ကျပ်`)
                      .join("\n");
                    onSaveRecord(
                      "မီတာခ တွက်နည်း",
                      `${typeName} (${units} ယူနစ်) = ${totalCost.toLocaleString("en-US")} ကျပ်`,
                      `အမျိုးအစား: ${typeName}\nစုစုပေါင်းယူနစ်: ${units} ယူနစ်\nကျသင့်ငွေ: ${totalCost.toLocaleString("en-US")} ကျပ်\n${tierLines}`
                    );
                  }}
                />
                <Button type="button" size="sm" variant="ghost" onClick={() => setUnitInput("")}>
                  <RotateCcw className="size-3.5" /> ရှင်းမည်
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {breakdown.map((b, idx) => (
              <div
                key={idx}
                className={`overflow-hidden rounded-xl border text-xs transition ${
                  b.used > 0
                    ? "border-indigo-300 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/25"
                    : "border-border bg-muted/20 opacity-70"
                }`}
              >
                <div className="bg-indigo-600 px-3 py-1.5 font-bold text-white">{b.label}</div>
                <div className="space-y-1 px-3 py-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">နှုန်းထား :</span>
                    <span className="font-semibold">{b.rate.toLocaleString("en-US")} ကျပ်</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ယူနစ် :</span>
                    <span className="font-semibold">{b.used.toLocaleString("en-US", { maximumFractionDigits: 2 })} ယူနစ်</span>
                  </div>
                  <div className="flex justify-between border-t border-border/60 pt-1">
                    <span className="font-semibold">ကျသင့်ငွေ :</span>
                    <span className="font-extrabold text-indigo-700 dark:text-indigo-300">
                      {b.cost.toLocaleString("en-US", { maximumFractionDigits: 2 })} ကျပ်
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* 3. ရွှေဈေး နှင့် ကမ္ဘာ့ရွှေဈေး တွက်နည်း */
function SmartGoldCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"myanmar" | "world">("myanmar");

  const [kyat, setKyat] = useState("");
  const [pae, setPae] = useState("");
  const [yway, setYway] = useState("");
  const [halfYway, setHalfYway] = useState("");
  const [sanSae, setSanSae] = useState("");
  const [halfSanSae, setHalfSanSae] = useState("");
  const [goldPrice, setGoldPrice] = useState("");

  const [ozUsd, setOzUsd] = useState("");
  const [usdRate, setUsdRate] = useState("");

  const kVal = parseNum(kyat);
  const pVal = parseNum(pae);
  const yVal = parseNum(yway);
  const hyVal = parseNum(halfYway);
  const sVal = parseNum(sanSae);
  const hsVal = parseNum(halfSanSae);
  const priceVal = parseNum(goldPrice);

  const totalKyatWeight = kVal + pVal / 16 + yVal / 120 + hyVal / 240 + sVal / 600 + hsVal / 1200;
  const mmRows = [
    { label: "ကျပ်သား", amount: kVal, unit: "ကျပ်", cost: kVal * priceVal },
    { label: "ပဲ (÷ ၁၆)", amount: pVal, unit: "ပဲ", cost: (pVal / 16) * priceVal },
    { label: "ရွေး (÷ ၁၂၀)", amount: yVal, unit: "ရွေး", cost: (yVal / 120) * priceVal },
    { label: "ရွေးခြမ်း (÷ ၂၄၀)", amount: hyVal, unit: "ခြမ်း", cost: (hyVal / 240) * priceVal },
    { label: "ဆန်စေ့ (÷ ၆၀၀)", amount: sVal, unit: "စေ့", cost: (sVal / 600) * priceVal },
    { label: "ဆန်စေ့ခြမ်း (÷ ၁၂၀၀)", amount: hsVal, unit: "ခြမ်း", cost: (hsVal / 1200) * priceVal },
  ];
  const totalMmGoldCost = totalKyatWeight * priceVal;

  const ozVal = parseNum(ozUsd);
  const rateVal = parseNum(usdRate);
  const worldVissKyat = ozVal * rateVal * 57.6;
  const world1KyatPrice = worldVissKyat / 100;

  const hasMmInput = Boolean(kyat || pae || yway || halfYway || sanSae || halfSanSae || goldPrice);
  const hasWorldInput = Boolean(ozUsd || usdRate);

  return (
    <div className="overflow-hidden rounded-2xl border border-yellow-400/80 bg-card shadow-card dark:border-yellow-700">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-yellow-600 via-amber-500 to-yellow-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Coins className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab("myanmar")}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                tab === "myanmar"
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              မြန်မာရွှေဈေး (ကျပ်/ပဲ/ရွေး/ဆန်စေ့)
            </button>
            <button
              type="button"
              onClick={() => setTab("world")}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                tab === "world"
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              ကမ္ဘာ့ရွှေဈေး (၁ ကျပ်သားဈေး)
            </button>
          </div>

          {tab === "myanmar" ? (
            <div className="space-y-3">
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                ၁ ကျပ်သား = ၁၆ ပဲ = ၁၂၀ ရွေး = ၂၄၀ ရွေးခြမ်း = ၆၀၀ ဆန်စေ့ = ၁၂၀၀ ဆန်စေ့ခြမ်း
              </p>

              <div className="space-y-1 rounded-xl border border-amber-300 bg-amber-50/50 p-2.5 dark:border-amber-800 dark:bg-amber-950/25">
                <Label htmlFor="gold-price" className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  ယနေ့ရွှေပေါက်ဈေး (၁ ကျပ်သား - ကျပ်)
                </Label>
                <Input
                  id="gold-price"
                  inputMode="decimal"
                  placeholder="ဥပမာ - 6500000"
                  value={goldPrice}
                  onChange={(e) => setGoldPrice(e.target.value)}
                  className="h-10 bg-background text-base font-extrabold text-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ကျပ်သား</Label>
                  <Input inputMode="decimal" placeholder="0" value={kyat} onChange={(e) => setKyat(e.target.value)} className="h-9 font-bold" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ပဲ</Label>
                  <Input inputMode="decimal" placeholder="0" value={pae} onChange={(e) => setPae(e.target.value)} className="h-9 font-bold" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ရွေး</Label>
                  <Input inputMode="decimal" placeholder="0" value={yway} onChange={(e) => setYway(e.target.value)} className="h-9 font-bold" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ရွေးခြမ်း</Label>
                  <Input inputMode="decimal" placeholder="0" value={halfYway} onChange={(e) => setHalfYway(e.target.value)} className="h-9 font-bold" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ဆန်စေ့</Label>
                  <Input inputMode="decimal" placeholder="0" value={sanSae} onChange={(e) => setSanSae(e.target.value)} className="h-9 font-bold" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ဆန်စေ့ခြမ်း</Label>
                  <Input inputMode="decimal" placeholder="0" value={halfSanSae} onChange={(e) => setHalfSanSae(e.target.value)} className="h-9 font-bold" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400 bg-amber-100/75 p-3 dark:border-amber-700 dark:bg-amber-950/50">
                <div>
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    စုစုပေါင်းတန်ဖိုး ({totalKyatWeight.toLocaleString("en-US", { maximumFractionDigits: 5 })} ကျပ်သား)
                  </p>
                  <p className="text-lg font-extrabold text-amber-950 dark:text-amber-100">
                    {Math.round(totalMmGoldCost).toLocaleString("en-US")} ကျပ်
                  </p>
                </div>
                {hasMmInput && (
                  <div className="flex items-center gap-1.5">
                    {totalMmGoldCost > 0 && (
                      <SaveHistoryButton
                        onSave={() =>
                          onSaveRecord(
                            "မြန်မာရွှေဈေး တွက်နည်း",
                            `${totalKyatWeight.toLocaleString("en-US", { maximumFractionDigits: 4 })} ကျပ်သား = ${Math.round(totalMmGoldCost).toLocaleString("en-US")} ကျပ်`,
                            `၁ ကျပ်သားဈေး: ${priceVal.toLocaleString("en-US")} ကျပ်\nအလေးချိန်: ${kVal} ကျပ် ${pVal} ပဲ ${yVal} ရွေး ${hyVal} ရွေးခြမ်း ${sVal} ဆန်စေ့ ${hsVal} ဆန်စေ့ခြမ်း\nစုစုပေါင်းတန်ဖိုး: ${Math.round(totalMmGoldCost).toLocaleString("en-US")} ကျပ်`
                          )
                        }
                      />
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setKyat("");
                        setPae("");
                        setYway("");
                        setHalfYway("");
                        setSanSae("");
                        setHalfSanSae("");
                        setGoldPrice("");
                      }}
                    >
                      <RotateCcw className="size-3.5" /> ရှင်းမည်
                    </Button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {mmRows.map((r, i) => (
                  <div
                    key={i}
                    className={`overflow-hidden rounded-xl border text-xs ${
                      r.amount > 0
                        ? "border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/25"
                        : "border-border bg-muted/20 opacity-65"
                    }`}
                  >
                    <div className="bg-amber-600 px-2.5 py-1 font-bold text-white">{r.label}</div>
                    <div className="space-y-0.5 px-2.5 py-1.5">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">အလေးချိန်:</span>
                        <span className="font-semibold">
                          {r.amount} {r.unit}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-border/50 pt-0.5">
                        <span className="text-muted-foreground">တန်ဖိုး:</span>
                        <span className="font-bold text-amber-800 dark:text-amber-300">
                          {Math.round(r.cost).toLocaleString("en-US")} ကျပ်
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                ၁ ပေါင် = ၁၆ အောင်စ ၊ ၁ ပိဿာ = ၃.၆ ပေါင် (၅၇.၆ အောင်စ) = ၁၀၀ ကျပ်သား နှုန်းထားဖြင့် တိကျစွာ တွက်ချက်ပါသည်။
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">ကမ္ဘာ့ရွှေဈေး (၁ အောင်စ - USD)</Label>
                  <Input
                    inputMode="decimal"
                    placeholder="ဥပမာ - 2650"
                    value={ozUsd}
                    onChange={(e) => setOzUsd(e.target.value)}
                    className="h-10 text-base font-extrabold text-primary"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">၁ ဒေါ်လာ ပေါက်ဈေး (ကျပ်)</Label>
                  <Input
                    inputMode="decimal"
                    placeholder="ဥပမာ - 4500"
                    value={usdRate}
                    onChange={(e) => setUsdRate(e.target.value)}
                    className="h-10 text-base font-extrabold text-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-amber-400 bg-amber-100/75 dark:border-amber-700 dark:bg-amber-950/50">
                  <div className="bg-amber-600 px-3 py-1.5 text-xs font-bold text-white">
                    မြန်မာရွှေ ၁ ကျပ်သားဈေး
                  </div>
                  <div className="p-3">
                    <p className="text-lg font-extrabold text-amber-950 dark:text-amber-100">
                      {Math.round(world1KyatPrice).toLocaleString("en-US")} ကျပ်
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-yellow-400 bg-yellow-50/75 dark:border-yellow-700 dark:bg-yellow-950/40">
                  <div className="bg-yellow-600 px-3 py-1.5 text-xs font-bold text-white">
                    ၁ ပိဿာ (၅၇.၆ အောင်စ) တန်ဖိုး
                  </div>
                  <div className="p-3">
                    <p className="text-base font-extrabold text-yellow-950 dark:text-yellow-100">
                      {Math.round(worldVissKyat).toLocaleString("en-US")} ကျပ်
                    </p>
                  </div>
                </div>
              </div>

              {hasWorldInput && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {world1KyatPrice > 0 && (
                    <SaveHistoryButton
                      onSave={() =>
                        onSaveRecord(
                          "ကမ္ဘာ့ရွှေဈေး တွက်နည်း",
                          `၁ ကျပ်သား = ${Math.round(world1KyatPrice).toLocaleString("en-US")} ကျပ်`,
                          `ကမ္ဘာ့ရွှေ: $${ozVal.toLocaleString("en-US")}/oz · ဒေါ်လာဈေး: ${rateVal.toLocaleString("en-US")} ကျပ်\n၁ ကျပ်သားဈေး: ${Math.round(world1KyatPrice).toLocaleString("en-US")} ကျပ်\n၁ ပိဿာတန်ဖိုး: ${Math.round(worldVissKyat).toLocaleString("en-US")} ကျပ်`
                        )
                      }
                    />
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setOzUsd("");
                      setUsdRate("");
                    }}
                  >
                    <RotateCcw className="size-3.5" /> ရှင်းမည်
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 4. သစ်တန်ဖိုး တွက်နည်း */
const TIMBER_GUIDE = [
  "(12″×1″) = 600′",
  "(11″×1″) = 655′",
  "(10″×1″) = 720′",
  "(9″×1″) = 800′",
  "(8″×1″) = 900′",
  "(7″×1″) = 1029′",
  "(6″×1″) = 1200′",
  "(5″×1″) = 1440′",
  "(4″×1″) = 1800′",
  "(3″×1″) = 2400′",
  "(2″×1″) = 3600′",
  "(1″×1″) = 7200′",
  "(2″×1-1/2″) = 2400′",
  "(3″×1-1/2″) = 1600′",
  "(4″×1-1/2″) = 1200′",
  "(6″×1-1/2″) = 800′",
  "(6″×6″) = 200′",
  "(5″×5″) = 288′",
  "(4″×4″) = 450′",
  "(3″×3″) = 800′",
  "(6″×2″) = 600′",
  "(5″×3″) = 480′",
  "(5″×2″) = 720′",
  "(4″×2″) = 900′",
  "(3″×2″) = 1200′",
];

function SmartTimberCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [length, setLength] = useState("");
  const [count, setCount] = useState("");
  const [tonPrice, setTonPrice] = useState("");

  const w = parseNum(width);
  const h = parseNum(height);
  const l = parseNum(length);
  const c = parseNum(count);
  const p = parseNum(tonPrice);

  const totalCubicInches = w * h * l * c;
  const totalTons = totalCubicInches / 7200;
  const totalCost = totalTons * p;
  const hasInput = Boolean(width || height || length || count || tonPrice);

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-300/80 bg-card shadow-card dark:border-emerald-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Trees className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">အနံ (လက်မ)</Label>
              <Input inputMode="decimal" placeholder="0" value={width} onChange={(e) => setWidth(e.target.value)} className="h-9 font-bold" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">အမြင့်/ထု (လက်မ)</Label>
              <Input inputMode="decimal" placeholder="0" value={height} onChange={(e) => setHeight(e.target.value)} className="h-9 font-bold" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">အရှည် (ပေ)</Label>
              <Input inputMode="decimal" placeholder="0" value={length} onChange={(e) => setLength(e.target.value)} className="h-9 font-bold" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">အချောင်းရေ</Label>
              <Input inputMode="decimal" placeholder="0" value={count} onChange={(e) => setCount(e.target.value)} className="h-9 font-bold" />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">၁ တန်ဈေးနှုန်း (ကျပ်)</Label>
            <Input
              inputMode="decimal"
              placeholder="ဥပမာ - 1500000"
              value={tonPrice}
              onChange={(e) => setTonPrice(e.target.value)}
              className="h-10 text-base font-extrabold text-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-emerald-400 bg-emerald-50/80 dark:border-emerald-700 dark:bg-emerald-950/40">
              <div className="bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">စုစုပေါင်း သစ်တန်</div>
              <div className="p-3">
                <p className="text-lg font-extrabold text-emerald-900 dark:text-emerald-200">
                  {totalTons.toLocaleString("en-US", { maximumFractionDigits: 4 })} တန်
                </p>
                <p className="text-[11px] text-muted-foreground">
                  စုစုပေါင်း ပေအရှည်: {(l * c).toLocaleString("en-US", { maximumFractionDigits: 2 })} ပေ
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-teal-400 bg-teal-50/80 dark:border-teal-700 dark:bg-teal-950/40">
              <div className="bg-teal-600 px-3 py-1.5 text-xs font-bold text-white">စုစုပေါင်း ကျသင့်ငွေ</div>
              <div className="p-3">
                <p className="text-lg font-extrabold text-teal-900 dark:text-teal-200">
                  {Math.round(totalCost).toLocaleString("en-US")} ကျပ်
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setShowGuide((g) => !g)}>
              {showGuide ? "သစ် ၁ တန် အတိုင်းအတာ ပိတ်မည်" : "သစ် ၁ တန် လမ်းညွှန်"}
            </Button>
            {hasInput && (
              <div className="flex items-center gap-1.5">
                {totalTons > 0 && (
                  <SaveHistoryButton
                    onSave={() =>
                      onSaveRecord(
                        "သစ်တန်ဖိုး တွက်နည်း",
                        `${totalTons.toLocaleString("en-US", { maximumFractionDigits: 4 })} တန် · ${Math.round(totalCost).toLocaleString("en-US")} ကျပ်`,
                        `အရွယ်အစား: ${w}" × ${h}" × ${l}' (${c} ချောင်း)\nစုစုပေါင်းသစ်တန်: ${totalTons.toLocaleString("en-US", { maximumFractionDigits: 4 })} တန်\n၁ တန်ဈေး: ${p.toLocaleString("en-US")} ကျပ်\nကျသင့်ငွေ: ${Math.round(totalCost).toLocaleString("en-US")} ကျပ်`
                      )
                    }
                  />
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setWidth("");
                    setHeight("");
                    setLength("");
                    setCount("");
                    setTonPrice("");
                  }}
                >
                  <RotateCcw className="size-3.5" /> ရှင်းမည်
                </Button>
              </div>
            )}
          </div>

          {showGuide && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
              <p className="mb-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                သစ် ၁ တန် (၇၂၀၀ ကုဗလက်မ) တွင် ရှိရမည့် ပေအရှည်များ
              </p>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] sm:grid-cols-3">
                {TIMBER_GUIDE.map((g, idx) => (
                  <div key={idx} className="rounded-md border border-border/60 bg-background px-2 py-1 font-mono font-semibold">
                    {g}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 5. အတိုးနှုန်းတွက်နည်း */
function SmartInterestCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("");

  const p = parseNum(principal);
  const r = parseNum(rate);
  const m = parseNum(months);

  const monthlyInterest = p * (r / 100);
  const totalInterest = monthlyInterest * m;
  const grandTotal = p + totalInterest;
  const hasInput = Boolean(principal || rate || months);

  return (
    <div className="overflow-hidden rounded-2xl border border-violet-300/80 bg-card shadow-card dark:border-violet-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-violet-600 to-purple-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Percent className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold">အရင်းငွေ (ကျပ်)</Label>
              <Input
                inputMode="decimal"
                placeholder="ဥပမာ - 1000000"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className="h-10 font-extrabold text-primary"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">တစ်လအတိုးနှုန်း (%)</Label>
              <Input
                inputMode="decimal"
                placeholder="ဥပမာ - 3"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="h-10 font-extrabold text-primary"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">လအရေအတွက် (လ)</Label>
              <Input
                inputMode="decimal"
                placeholder="ဥပမာ - 6"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                className="h-10 font-extrabold text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="overflow-hidden rounded-xl border border-violet-300 bg-violet-50/60 dark:border-violet-800 dark:bg-violet-950/30">
              <div className="bg-violet-600 px-3 py-1 text-xs font-bold text-white">၁ လ အတိုးငွေ</div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-violet-900 dark:text-violet-200">
                  {Math.round(monthlyInterest).toLocaleString("en-US")} ကျပ်
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-purple-300 bg-purple-50/60 dark:border-purple-800 dark:bg-purple-950/30">
              <div className="bg-purple-600 px-3 py-1 text-xs font-bold text-white">စုစုပေါင်း အတိုးငွေ</div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-purple-900 dark:text-purple-200">
                  {Math.round(totalInterest).toLocaleString("en-US")} ကျပ်
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-fuchsia-300 bg-fuchsia-50/60 dark:border-fuchsia-800 dark:bg-fuchsia-950/30">
              <div className="bg-fuchsia-600 px-3 py-1 text-xs font-bold text-white">အရင်း + အတိုး စုစုပေါင်း</div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-fuchsia-900 dark:text-fuchsia-200">
                  {Math.round(grandTotal).toLocaleString("en-US")} ကျပ်
                </p>
              </div>
            </div>
          </div>

          {hasInput && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {p > 0 && (
                <SaveHistoryButton
                  onSave={() =>
                    onSaveRecord(
                      "အတိုးနှုန်းတွက်နည်း",
                      `အရင်း ${p.toLocaleString("en-US")} ကျပ် (${r}% × ${m} လ) = ${Math.round(grandTotal).toLocaleString("en-US")} ကျပ်`,
                      `အရင်းငွေ: ${p.toLocaleString("en-US")} ကျပ်\nတစ်လအတိုးနှုန်း: ${r}% (${Math.round(monthlyInterest).toLocaleString("en-US")} ကျပ်)\nလအရေအတွက်: ${m} လ\nစုစုပေါင်းအတိုး: ${Math.round(totalInterest).toLocaleString("en-US")} ကျပ်\nအရင်း + အတိုး: ${Math.round(grandTotal).toLocaleString("en-US")} ကျပ်`
                    )
                  }
                />
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPrincipal("");
                  setRate("");
                  setMonths("");
                }}
              >
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 6. ခရီးအကွာအဝေး နှင့် ကြာချိန် / ဆီစားနှုန်း */
function SmartDistanceCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [kmInput, setKmInput] = useState("");
  const [mileInput, setMileInput] = useState("");
  const [kmPerLiterInput, setKmPerLiterInput] = useState("12");

  function onKmChange(val: string) {
    setKmInput(val);
    const num = Number(toLatinDigits(val).replace(/,/g, "").trim());
    if (!val.trim() || !Number.isFinite(num)) {
      setMileInput("");
      return;
    }
    setMileInput(formatSmartNumber(num / 1.6));
  }

  function onMileChange(val: string) {
    setMileInput(val);
    const num = Number(toLatinDigits(val).replace(/,/g, "").trim());
    if (!val.trim() || !Number.isFinite(num)) {
      setKmInput("");
      return;
    }
    setKmInput(formatSmartNumber(num * 1.6));
  }

  const kmVal = parseNum(kmInput);
  const kmPerLiter = parseNum(kmPerLiterInput) || 12;

  const carHours = kmVal / 80;
  const bikeHours = kmVal / 69;
  const cycleHours = kmVal / 15;
  const fuelLiters = kmVal / kmPerLiter;

  const hasInput = Boolean(kmInput || mileInput);

  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-300/80 bg-card shadow-card dark:border-cyan-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-cyan-600 to-sky-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Navigation className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <p className="rounded-lg bg-cyan-50 px-3 py-2 text-xs leading-relaxed text-cyan-950 dark:bg-cyan-950/40 dark:text-cyan-100">
            စံနှုန်း — <b>၄၈ ကီလိုမီတာ = ၃၀ မိုင်</b> (၁ မိုင် = ၁.၆ ကီလို) — ကီလို သို့မဟုတ် မိုင် တစ်ခုခုထည့်ရုံဖြင့် အပြန်အလှန် ပြောင်းပေးပါမည်။
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1 rounded-xl border border-cyan-200 bg-cyan-50/40 p-2.5 dark:border-cyan-900 dark:bg-cyan-950/20">
              <Label htmlFor="dist-km" className="text-xs font-bold text-cyan-900 dark:text-cyan-200">
                ကီလိုမီတာ (km)
              </Label>
              <Input
                id="dist-km"
                inputMode="decimal"
                placeholder="ဥပမာ - 48"
                value={kmInput}
                onChange={(e) => onKmChange(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>

            <div className="space-y-1 rounded-xl border border-sky-200 bg-sky-50/40 p-2.5 dark:border-sky-900 dark:bg-sky-950/20">
              <Label htmlFor="dist-mile" className="text-xs font-bold text-sky-900 dark:text-sky-200">
                မိုင် (Miles)
              </Label>
              <Input
                id="dist-mile"
                inputMode="decimal"
                placeholder="ဥပမာ - 30"
                value={mileInput}
                onChange={(e) => onMileChange(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="overflow-hidden rounded-xl border border-sky-300 bg-sky-50/60 dark:border-sky-800 dark:bg-sky-950/30">
              <div className="flex items-center gap-1.5 bg-sky-600 px-3 py-1.5 text-xs font-bold text-white">
                <Car className="size-3.5" /> အိမ်စီးကား (80 km/h)
              </div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-sky-950 dark:text-sky-100">{formatDuration(carHours)}</p>
                <p className="text-[11px] text-muted-foreground">({carHours.toFixed(2)} နာရီ)</p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-teal-300 bg-teal-50/60 dark:border-teal-800 dark:bg-teal-950/30">
              <div className="flex items-center gap-1.5 bg-teal-600 px-3 py-1.5 text-xs font-bold text-white">
                <Navigation className="size-3.5" /> ဆိုင်ကယ် (69 km/h)
              </div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-teal-950 dark:text-teal-100">{formatDuration(bikeHours)}</p>
                <p className="text-[11px] text-muted-foreground">({bikeHours.toFixed(2)} နာရီ)</p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30">
              <div className="flex items-center gap-1.5 bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">
                <Bike className="size-3.5" /> စက်ဘီး (15 km/h)
              </div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-emerald-950 dark:text-emerald-100">{formatDuration(cycleHours)}</p>
                <p className="text-[11px] text-muted-foreground">({cycleHours.toFixed(2)} နာရီ)</p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30">
            <div className="flex items-center justify-between bg-amber-600 px-3 py-1.5 text-xs font-bold text-white">
              <span className="flex items-center gap-1.5">
                <Fuel className="size-3.5" /> အိမ်စီးကား ခန့်မှန်းဆီကုန်ကျမှု
              </span>
              <span>၁ လီတာ = {kmPerLiter} km</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div>
                <p className="text-xs text-muted-foreground">စုစုပေါင်း ကုန်ကျမည့်ဆီ</p>
                <p className="text-lg font-extrabold text-amber-950 dark:text-amber-100">
                  {fuelLiters.toLocaleString("en-US", { maximumFractionDigits: 2 })} လီတာ
                </p>
              </div>
              <div className="w-32 space-y-1">
                <Label htmlFor="car-kmpl" className="text-[11px] font-semibold">
                  ၁ လီတာ ပြေးနှုန်း (km)
                </Label>
                <Input
                  id="car-kmpl"
                  inputMode="decimal"
                  value={kmPerLiterInput}
                  onChange={(e) => setKmPerLiterInput(e.target.value)}
                  className="h-8 bg-background text-xs font-bold"
                />
              </div>
            </div>
          </div>

          {hasInput && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {kmVal > 0 && (
                <SaveHistoryButton
                  onSave={() =>
                    onSaveRecord(
                      "ခရီးအကွာအဝေး တွက်နည်း",
                      `${kmInput} km (${mileInput} မိုင်) · ကားဆီ ${fuelLiters.toFixed(2)} လီတာ`,
                      `အကွာအဝေး: ${kmInput} km = ${mileInput} မိုင်\nအိမ်စီးကား: ${formatDuration(carHours)}\nဆိုင်ကယ်: ${formatDuration(bikeHours)}\nစက်ဘီး: ${formatDuration(cycleHours)}\nကားဆီကုန်ကျမှု (1L=${kmPerLiter}km): ${fuelLiters.toFixed(2)} လီတာ`
                    )
                  }
                />
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setKmInput("");
                  setMileInput("");
                }}
              >
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 7. အသက်တွက်ချက်ခြင်း */
const MYANMAR_WEEKDAYS = [
  "တနင်္ဂနွေနေ့",
  "တနင်္လာနေ့",
  "အင်္ဂါနေ့",
  "ဗုဒ္ဓဟူးနေ့",
  "ကြာသပတေးနေ့",
  "သောကြာနေ့",
  "စနေနေ့",
];

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

function SmartAgeCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);

  const now = new Date();
  const [birthYear, setBirthYear] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");

  const [refYear, setRefYear] = useState(String(now.getFullYear()));
  const [refMonth, setRefMonth] = useState(String(now.getMonth() + 1));
  const [refDay, setRefDay] = useState(String(now.getDate()));

  function resetAll() {
    const today = new Date();
    setBirthYear("");
    setBirthMonth("");
    setBirthDay("");
    setRefYear(String(today.getFullYear()));
    setRefMonth(String(today.getMonth() + 1));
    setRefDay(String(today.getDate()));
  }

  const by = parseIntStrict(birthYear);
  const bm = parseIntStrict(birthMonth);
  const bd = parseIntStrict(birthDay);

  const ry = parseIntStrict(refYear);
  const rm = parseIntStrict(refMonth);
  const rd = parseIntStrict(refDay);

  const hasBirthInput = Boolean(birthYear.trim() && birthMonth.trim() && birthDay.trim());
  const validBirth = isValidCalendarDate(by, bm, bd);
  const validRef = isValidCalendarDate(ry, rm, rd);

  let ageResult: {
    years: number;
    months: number;
    days: number;
    totalDays: number;
    totalWeeks: number;
    remWeekDays: number;
    totalMonths: number;
    nextMonths: number;
    nextDays: number;
    birthWeekday: string;
  } | null = null;

  let errorMsg = "";

  if (hasBirthInput) {
    if (!validBirth) {
      errorMsg = "မွေးနေ့ နှစ် / လ / ရက် မမှန်ကန်ပါ (ဥပမာ - 1990 / 5 / 1)။";
    } else if (!validRef) {
      errorMsg = "အခြေခံရက်စွဲ နှစ် / လ / ရက် မမှန်ကန်ပါ။";
    } else {
      const bDate = new Date(by, bm - 1, bd);
      const rDate = new Date(ry, rm - 1, rd);
      if (rDate < bDate) {
        errorMsg = "အခြေခံရက်စွဲသည် မွေးနေ့ထက် နောက်ကျရပါမည်။";
      } else {
        let years = ry - by;
        let months = rm - bm;
        let days = rd - bd;

        if (days < 0) {
          months -= 1;
          const prevMonthDays = new Date(ry, rm - 1, 0).getDate();
          days += prevMonthDays;
        }
        if (months < 0) {
          years -= 1;
          months += 12;
        }

        const diffMs = rDate.getTime() - bDate.getTime();
        const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const totalWeeks = Math.floor(totalDays / 7);
        const remWeekDays = totalDays % 7;
        const totalMonths = years * 12 + months;

        let nextBYear = ry;
        const maxDayInThisYear = new Date(nextBYear, bm, 0).getDate();
        let nextB = new Date(nextBYear, bm - 1, Math.min(bd, maxDayInThisYear));
        if (nextB <= rDate) {
          nextBYear += 1;
          const maxDayInNextYear = new Date(nextBYear, bm, 0).getDate();
          nextB = new Date(nextBYear, bm - 1, Math.min(bd, maxDayInNextYear));
        }

        let nextMonths = (nextB.getFullYear() - ry) * 12 + (nextB.getMonth() + 1 - rm);
        let nextDays = nextB.getDate() - rd;
        if (nextDays < 0) {
          nextMonths -= 1;
          const prevM = new Date(nextB.getFullYear(), nextB.getMonth(), 0).getDate();
          nextDays += prevM;
        }

        ageResult = {
          years,
          months,
          days,
          totalDays,
          totalWeeks,
          remWeekDays,
          totalMonths,
          nextMonths,
          nextDays,
          birthWeekday: MYANMAR_WEEKDAYS[bDate.getDay()],
        };
      }
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-rose-300/80 bg-card shadow-card dark:border-rose-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-rose-600 to-pink-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <CalendarDays className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              မွေးနေ့မှ စတင်၍ အသက်ကို နှစ်/လ/ရက် အထိ တိတိကျကျ တွက်ချက်ပေးပါသည်။
            </p>
            <Button type="button" size="sm" variant="outline" onClick={resetAll} className="shrink-0 text-xs">
              <RotateCcw className="size-3.5" /> ပြန်လည်သတ်မှတ်ပါ
            </Button>
          </div>

          <div className="space-y-1.5 rounded-xl border border-rose-200 bg-rose-50/45 p-3 dark:border-rose-900 dark:bg-rose-950/25">
            <Label className="text-xs font-extrabold text-rose-900 dark:text-rose-200">မွေးနေ့ (နှစ် / လ / ရက်)</Label>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">နှစ်</Label>
                <Input
                  inputMode="numeric"
                  placeholder="1990"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="h-10 bg-background text-center text-base font-extrabold text-primary"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">လ</Label>
                <Input
                  inputMode="numeric"
                  placeholder="5"
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                  className="h-10 bg-background text-center text-base font-extrabold text-primary"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">ရက်</Label>
                <Input
                  inputMode="numeric"
                  placeholder="1"
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value)}
                  className="h-10 bg-background text-center text-base font-extrabold text-primary"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-pink-200 bg-pink-50/45 p-3 dark:border-pink-900 dark:bg-pink-950/25">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-extrabold text-pink-900 dark:text-pink-200">အခြေခံရက် (ယနေ့ရက်စွဲ)</Label>
              <span className="text-[11px] text-muted-foreground">အတိတ်/အနာဂတ် ပြောင်းနိုင်သည်</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">နှစ်</Label>
                <Input
                  inputMode="numeric"
                  value={refYear}
                  onChange={(e) => setRefYear(e.target.value)}
                  className="h-10 bg-background text-center text-base font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">လ</Label>
                <Input
                  inputMode="numeric"
                  value={refMonth}
                  onChange={(e) => setRefMonth(e.target.value)}
                  className="h-10 bg-background text-center text-base font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-muted-foreground">ရက်</Label>
                <Input
                  inputMode="numeric"
                  value={refDay}
                  onChange={(e) => setRefDay(e.target.value)}
                  className="h-10 bg-background text-center text-base font-bold"
                />
              </div>
            </div>
          </div>

          {errorMsg ? (
            <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              {errorMsg}
            </p>
          ) : ageResult ? (
            <div className="space-y-2.5">
              <div className="overflow-hidden rounded-xl border border-rose-400 bg-rose-100/75 dark:border-rose-700 dark:bg-rose-950/50">
                <div className="flex items-center justify-between bg-rose-600 px-3 py-1.5 text-xs font-bold text-white">
                  <span>တွက်ချက်မှု ရလဒ် (အသက်အတိအကျ)</span>
                  <span>{ageResult.birthWeekday}</span>
                </div>
                <div className="p-3">
                  <p className="text-lg font-extrabold text-rose-950 dark:text-rose-100">
                    {ageResult.years.toLocaleString("en-US")} နှစ် · {ageResult.months} လ · {ageResult.days} ရက်
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-pink-300 bg-pink-50/70 dark:border-pink-800 dark:bg-pink-950/30">
                  <div className="flex items-center gap-1.5 bg-pink-600 px-3 py-1.5 text-xs font-bold text-white">
                    <Cake className="size-3.5" /> နောက်လာမည့် မွေးနေ့ရောက်ရန်
                  </div>
                  <div className="p-3">
                    <p className="text-base font-extrabold text-pink-950 dark:text-pink-100">
                      {ageResult.nextMonths} လ နှင့် {ageResult.nextDays} ရက် လိုပါသေးသည်
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-fuchsia-300 bg-fuchsia-50/70 dark:border-fuchsia-800 dark:bg-fuchsia-950/30">
                  <div className="bg-fuchsia-600 px-3 py-1.5 text-xs font-bold text-white">
                    မွေးဖွားပြီး ရေအား (စုစုပေါင်း)
                  </div>
                  <div className="space-y-0.5 p-3 text-xs">
                    <p className="text-base font-extrabold text-fuchsia-950 dark:text-fuchsia-100">
                      {ageResult.totalDays.toLocaleString("en-US")} ရက်
                    </p>
                    <p className="text-muted-foreground">
                      {ageResult.totalWeeks.toLocaleString("en-US")} ပတ် {ageResult.remWeekDays} ရက် · ({ageResult.totalMonths.toLocaleString("en-US")} လ)
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-start">
                <SaveHistoryButton
                  onSave={() =>
                    onSaveRecord(
                      "အသက်တွက်ချက်ခြင်း",
                      `${by}-${bm}-${bd} (${ageResult!.birthWeekday}) = ${ageResult!.years} နှစ် ${ageResult!.months} လ ${ageResult!.days} ရက်`,
                      `မွေးနေ့: ${by}-${bm}-${bd} (${ageResult!.birthWeekday})\nအခြေခံရက်: ${ry}-${rm}-${rd}\nအသက်: ${ageResult!.years} နှစ် · ${ageResult!.months} လ · ${ageResult!.days} ရက်\nနောက်မွေးနေ့ရောက်ရန်: ${ageResult!.nextMonths} လ ${ageResult!.nextDays} ရက် လိုသေးသည်\nစုစုပေါင်းရက်: ${ageResult!.totalDays.toLocaleString("en-US")} ရက်`
                    )
                  }
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-center text-xs text-muted-foreground">
              မွေးနေ့ (နှစ် / လ / ရက်) ထည့်သွင်းပါက ဤနေရာတွင် အသက်ကို အသေးစိတ် ပြသပါမည်။
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 8. အိမ်ခြံမြေ ဧရိယာ နှင့် တန်ဖိုး တွက်ချက်ခြင်း */
function SmartLandCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [lengthFt, setLengthFt] = useState("");
  const [widthFt, setWidthFt] = useState("");
  const [totalPrice, setTotalPrice] = useState("");

  const l = parseNum(lengthFt);
  const w = parseNum(widthFt);
  const p = parseNum(totalPrice);

  const sqFt = l * w;
  const acres = sqFt / 43560;
  const plots40x60 = sqFt / 2400;

  const pricePerSqFt = sqFt > 0 && p > 0 ? p / sqFt : 0;
  const pricePerAcre = pricePerSqFt * 43560;
  const pricePer40x60 = pricePerSqFt * 2400;

  const hasInput = Boolean(lengthFt || widthFt || totalPrice);

  return (
    <div className="overflow-hidden rounded-2xl border border-lime-400/80 bg-card shadow-card dark:border-lime-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-lime-600 to-green-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <LandPlot className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <p className="rounded-lg bg-lime-50 px-3 py-2 text-xs leading-relaxed text-lime-950 dark:bg-lime-950/40 dark:text-lime-100">
            စံနှုန်း — <b>၁ ဧက = ၄၃,၅၆၀ စတုရန်းပေ (sq ft)</b> ၊ ပေ ၄၀×၆၀ တစ်ကွက် = ၂,၄၀၀ စတုရန်းပေ
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1 rounded-xl border border-lime-200 bg-lime-50/40 p-2.5 dark:border-lime-900 dark:bg-lime-950/20">
              <Label htmlFor="land-length" className="text-xs font-bold text-lime-900 dark:text-lime-200">
                အလျား (ပေ)
              </Label>
              <Input
                id="land-length"
                inputMode="decimal"
                placeholder="ဥပမာ - 60"
                value={lengthFt}
                onChange={(e) => setLengthFt(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>

            <div className="space-y-1 rounded-xl border border-green-200 bg-green-50/40 p-2.5 dark:border-green-900 dark:bg-green-950/20">
              <Label htmlFor="land-width" className="text-xs font-bold text-green-900 dark:text-green-200">
                အနံ (ပေ)
              </Label>
              <Input
                id="land-width"
                inputMode="decimal"
                placeholder="ဥပမာ - 40"
                value={widthFt}
                onChange={(e) => setWidthFt(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>
          </div>

          <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/40 p-2.5 dark:border-emerald-900 dark:bg-emerald-950/20">
            <Label htmlFor="land-price" className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
              မြေကွက် စုစုပေါင်းတန်ဖိုး (ကျပ်) — <span className="font-normal text-muted-foreground">မထည့်လည်း ဧရိယာ တွက်ပေးပါသည်</span>
            </Label>
            <Input
              id="land-price"
              inputMode="decimal"
              placeholder="ဥပမာ - 50000000"
              value={totalPrice}
              onChange={(e) => setTotalPrice(e.target.value)}
              className="h-10 bg-background text-base font-extrabold text-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="overflow-hidden rounded-xl border border-lime-400 bg-lime-100/75 dark:border-lime-700 dark:bg-lime-950/45">
              <div className="bg-lime-600 px-3 py-1.5 text-xs font-bold text-white">စုစုပေါင်း စတုရန်းပေ</div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-lime-950 dark:text-lime-100">
                  {sqFt.toLocaleString("en-US", { maximumFractionDigits: 2 })} sq ft
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-green-400 bg-green-100/75 dark:border-green-700 dark:bg-green-950/45">
              <div className="bg-green-600 px-3 py-1.5 text-xs font-bold text-white">မြေဧက (Acres)</div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-green-950 dark:text-green-100">
                  {acres.toLocaleString("en-US", { maximumFractionDigits: 4 })} ဧက
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-emerald-400 bg-emerald-100/75 dark:border-emerald-700 dark:bg-emerald-950/45">
              <div className="bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">ပေ ၄၀×၆၀ အကွက်ရေ</div>
              <div className="p-2.5">
                <p className="text-base font-extrabold text-emerald-950 dark:text-emerald-100">
                  {plots40x60.toLocaleString("en-US", { maximumFractionDigits: 2 })} ကွက်
                </p>
              </div>
            </div>
          </div>

          {p > 0 && sqFt > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="overflow-hidden rounded-xl border border-amber-400 bg-amber-100/80 dark:border-amber-700 dark:bg-amber-950/50">
                <div className="bg-amber-600 px-3 py-1.5 text-xs font-bold text-white">၁ စတုရန်းပေ တန်ဖိုး</div>
                <div className="p-2.5">
                  <p className="text-base font-extrabold text-amber-950 dark:text-amber-100">
                    {Math.round(pricePerSqFt).toLocaleString("en-US")} ကျပ်
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-teal-400 bg-teal-50/80 dark:border-teal-700 dark:bg-teal-950/40">
                <div className="bg-teal-600 px-3 py-1.5 text-xs font-bold text-white">ပေ ၄၀×၆၀ တစ်ကွက်နှုန်း</div>
                <div className="p-2.5">
                  <p className="text-sm font-extrabold text-teal-950 dark:text-teal-100">
                    {Math.round(pricePer40x60).toLocaleString("en-US")} ကျပ်
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-cyan-400 bg-cyan-50/80 dark:border-cyan-700 dark:bg-cyan-950/40">
                <div className="bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white">၁ ဧက နှုန်းထား</div>
                <div className="p-2.5">
                  <p className="text-sm font-extrabold text-cyan-950 dark:text-cyan-100">
                    {Math.round(pricePerAcre).toLocaleString("en-US")} ကျပ်
                  </p>
                </div>
              </div>
            </div>
          )}

          {hasInput && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {sqFt > 0 && (
                <SaveHistoryButton
                  onSave={() =>
                    onSaveRecord(
                      "အိမ်ခြံမြေ ဧရိယာ/တန်ဖိုး",
                      `${l}' × ${w}' = ${sqFt.toLocaleString("en-US")} sq ft (${acres.toFixed(4)} ဧက)`,
                      `အတိုင်းအတာ: ${l} ပေ × ${w} ပေ\nစတုရန်းပေ: ${sqFt.toLocaleString("en-US")} sq ft\nမြေဧက: ${acres.toFixed(4)} ဧက\nပေ ၄၀×၆၀ အကွက်ရေ: ${plots40x60.toFixed(2)} ကွက်${
                        p > 0 ? `\nစုစုပေါင်းတန်ဖိုး: ${p.toLocaleString("en-US")} ကျပ်\n၁ စတုရန်းပေ: ${Math.round(pricePerSqFt).toLocaleString("en-US")} ကျပ်` : ""
                      }`
                    )
                  }
                />
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setLengthFt("");
                  setWidthFt("");
                  setTotalPrice("");
                }}
              >
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 9. မဲနှိုက်ခြင်း / ဆုမဲ */
function SmartLotteryCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"list" | "number">("list");

  const [rawList, setRawList] = useState("");
  const [hideList, setHideList] = useState(false);

  const [minInput, setMinInput] = useState("1");
  const [maxInput, setMaxInput] = useState("100");

  const [removeDrawn, setRemoveDrawn] = useState(true);
  const [drawnHistory, setDrawnHistory] = useState<string[]>([]);
  const [currentWinner, setCurrentWinner] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) window.clearInterval(spinTimerRef.current);
    };
  }, []);

  function getAvailablePool(): string[] {
    if (mode === "list") {
      const items = rawList
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (!removeDrawn) return items;
      const drawnCounts = new Map<string, number>();
      for (const d of drawnHistory) {
        drawnCounts.set(d, (drawnCounts.get(d) ?? 0) + 1);
      }
      const remaining: string[] = [];
      for (const item of items) {
        const used = drawnCounts.get(item) ?? 0;
        if (used > 0) {
          drawnCounts.set(item, used - 1);
        } else {
          remaining.push(item);
        }
      }
      return remaining;
    } else {
      const minVal = parseIntAllowZero(minInput);
      const maxVal = parseIntAllowZero(maxInput);
      if (minVal === null || maxVal === null || maxVal < minVal) return [];
      const count = maxVal - minVal + 1;
      if (count > 50000) return [];
      const drawnSet = removeDrawn ? new Set(drawnHistory) : new Set<string>();
      const pool: string[] = [];
      for (let i = minVal; i <= maxVal; i++) {
        const str = String(i);
        if (!drawnSet.has(str)) pool.push(str);
      }
      return pool;
    }
  }

  function handleDraw() {
    if (spinning) return;
    setErrorMsg("");

    if (mode === "number") {
      const minVal = parseIntAllowZero(minInput);
      const maxVal = parseIntAllowZero(maxInput);
      if (minVal === null || maxVal === null || maxVal < minVal) {
        setErrorMsg("အနည်းဆုံးတန်ဖိုး နှင့် အများဆုံးတန်ဖိုး မှန်ကန်စွာ ထည့်သွင်းပါ။");
        return;
      }
      if (maxVal - minVal + 1 > 50000) {
        setErrorMsg("ဂဏန်းအရေအတွက် ၅၀,၀၀၀ အတွင်းသာ ထည့်သွင်းပါ။");
        return;
      }
    }

    const pool = getAvailablePool();
    if (pool.length === 0) {
      setErrorMsg(
        mode === "list"
          ? "မဲနှိုက်ရန် စာရင်းမရှိတော့ပါ (စာရင်းထည့်ပါ သို့မဟုတ် ပြန်လည်သတ်မှတ်ပါ)။"
          : "မဲနှိုက်ရန် ဂဏန်းမကျန်တော့ပါ (ပြန်လည်သတ်မှတ်ပါ)။"
      );
      return;
    }

    setSpinning(true);
    let ticks = 0;
    const maxTicks = 18;

    spinTimerRef.current = window.setInterval(() => {
      ticks += 1;
      const randPreview = pool[Math.floor(Math.random() * pool.length)];
      setCurrentWinner(randPreview);

      if (ticks >= maxTicks) {
        if (spinTimerRef.current) window.clearInterval(spinTimerRef.current);
        spinTimerRef.current = null;
        const finalPick = pool[Math.floor(Math.random() * pool.length)];
        setCurrentWinner(finalPick);
        setDrawnHistory((prev) => [finalPick, ...prev]);
        setSpinning(false);
      }
    }, 65);
  }

  function resetAll() {
    if (spinTimerRef.current) {
      window.clearInterval(spinTimerRef.current);
      spinTimerRef.current = null;
    }
    setSpinning(false);
    setCurrentWinner(null);
    setDrawnHistory([]);
    setErrorMsg("");
  }

  const totalListCount = rawList
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  return (
    <div className="overflow-hidden rounded-2xl border border-fuchsia-300/80 bg-card shadow-card dark:border-fuchsia-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Ticket className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              ကိန်းဂဏန်း သို့မဟုတ် အမည် စာရင်းမှ တစ်ခုကို ကျပန်း ရွေးချယ်ပါ။
            </p>
            <Button type="button" size="sm" variant="outline" onClick={resetAll} className="shrink-0 text-xs">
              <RotateCcw className="size-3.5" /> အားလုံးပြန်လည်သတ်မှတ်ရန်
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("list");
                setErrorMsg("");
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                mode === "list"
                  ? "border-fuchsia-600 bg-fuchsia-600 text-white"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              စာရင်းထည့်သွင်းမှု
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("number");
                setErrorMsg("");
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                mode === "number"
                  ? "border-fuchsia-600 bg-fuchsia-600 text-white"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              ဂဏန်းထည့်သွင်းမှု
            </button>
          </div>

          {mode === "list" ? (
            <div className="space-y-2 rounded-xl border border-fuchsia-200 bg-fuchsia-50/40 p-3 dark:border-fuchsia-900 dark:bg-fuchsia-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-bold text-fuchsia-950 dark:text-fuchsia-200">
                  မဲနှိုက်စာရင်း ({totalListCount} ခု)
                </Label>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() => setHideList((h) => !h)}
                  >
                    {hideList ? (
                      <>
                        <Eye className="size-3.5" /> စာရင်းပြရန်
                      </>
                    ) : (
                      <>
                        <EyeOff className="size-3.5" /> စာရင်းကို ဖျောက်ရန်
                      </>
                    )}
                  </Button>
                  {rawList && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-destructive"
                      onClick={() => {
                        setRawList("");
                        resetAll();
                      }}
                    >
                      <RotateCcw className="size-3.5" /> ရှင်းလင်းမည်
                    </Button>
                  )}
                </div>
              </div>

              {hideList ? (
                <div className="rounded-xl border border-dashed border-fuchsia-300 bg-background/80 p-4 text-center text-xs text-muted-foreground">
                  မဲနှိုက်စာရင်း ({totalListCount} ခု) ကို လျှို့ဝှက်ဖျောက်ထားပါသည်။ ပြန်ကြည့်လိုပါက “စာရင်းပြရန်” ကို နှိပ်ပါ။
                </div>
              ) : (
                <Textarea
                  rows={5}
                  placeholder={"မဲနှိုက်မည့် အမည် သို့မဟုတ် အရာများကို တစ်ကြောင်းချင်း ထည့်သွင်းပါ...\nဥပမာ -\nမောင်မောင်\nမမ\nကိုကို"}
                  value={rawList}
                  onChange={(e) => setRawList(e.target.value)}
                  className="bg-background text-sm font-medium"
                />
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-purple-200 bg-purple-50/40 p-3 dark:border-purple-900 dark:bg-purple-950/20">
              <div className="space-y-1">
                <Label htmlFor="lot-min" className="text-xs font-bold text-purple-950 dark:text-purple-200">
                  အနည်းဆုံးတန်ဖိုး
                </Label>
                <Input
                  id="lot-min"
                  inputMode="numeric"
                  placeholder="1"
                  value={minInput}
                  onChange={(e) => setMinInput(e.target.value)}
                  className="h-10 bg-background text-center text-base font-extrabold text-primary"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="lot-max" className="text-xs font-bold text-purple-950 dark:text-purple-200">
                  အများဆုံးတန်ဖိုး
                </Label>
                <Input
                  id="lot-max"
                  inputMode="numeric"
                  placeholder="1000"
                  value={maxInput}
                  onChange={(e) => setMaxInput(e.target.value)}
                  className="h-10 bg-background text-center text-base font-extrabold text-primary"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2">
            <Label htmlFor="remove-drawn-switch" className="cursor-pointer text-xs font-bold">
              မဲနှိုက်ပြီးသော အရာများ ဖယ်ရှား (ထပ်မပေါက်စေရန်)
            </Label>
            <Switch id="remove-drawn-switch" checked={removeDrawn} onCheckedChange={setRemoveDrawn} />
          </div>

          <Button
            type="button"
            disabled={spinning}
            onClick={handleDraw}
            className="h-11 w-full bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-base font-extrabold text-white shadow-md hover:opacity-95"
          >
            <Play className="size-4 fill-current" /> {spinning ? "မဲနှိုက်ရွေးချယ်နေသည်..." : "လုပ်ဆောင် (မဲနှိုက်မည်)"}
          </Button>

          {errorMsg && (
            <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-semibold text-destructive">
              {errorMsg}
            </p>
          )}

          {currentWinner !== null && (
            <div className="overflow-hidden rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 shadow-md dark:border-amber-600 dark:from-amber-950/60 dark:to-orange-950/50">
              <div className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-extrabold text-white">
                <Trophy className="size-4" /> {spinning ? "ရွေးချယ်နေပါသည်..." : "ဆုမဲပေါက်သူ ရလဒ်"}
              </div>
              <div className="p-4 text-center">
                <p className="break-words text-2xl font-black tracking-wide text-amber-950 dark:text-amber-100">
                  {currentWinner}
                </p>
              </div>
            </div>
          )}

          {drawnHistory.length > 0 && (
            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-muted-foreground">
                  မဲပေါက်ပြီးသူ စာရင်း ({drawnHistory.length} ကြိမ်)
                </span>
                <div className="flex items-center gap-1">
                  <SaveHistoryButton
                    onSave={() =>
                      onSaveRecord(
                        "မဲနှိုက်ခြင်း / ဆုမဲ",
                        `နောက်ဆုံးဆုမဲ: ${currentWinner ?? drawnHistory[0]} (${drawnHistory.length} ကြိမ်)`,
                        `မဲပေါက်ပြီးသူ စာရင်း (နောက်ဆုံးမှ အစဉ်လိုက်):\n${drawnHistory
                          .map((item, idx) => `#${drawnHistory.length - idx}: ${item}`)
                          .join("\n")}`
                      )
                    }
                  />
                  <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={resetAll}>
                    ရှင်းမည်
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {drawnHistory.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full border border-fuchsia-300 bg-fuchsia-100/70 px-2.5 py-0.5 text-xs font-bold text-fuchsia-950 dark:border-fuchsia-800 dark:bg-fuchsia-950/50 dark:text-fuchsia-100"
                  >
                    <span className="text-[10px] opacity-70">#{drawnHistory.length - idx}</span> {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 10. အဖွဲ့ခွဲခြားခြင်း နှင့် ဦးဆောင်သူရွေးချယ်ခြင်း */
type TeamResult = {
  teamName: string;
  members: { name: string; isLeader: boolean }[];
};

const TEAM_HEADER_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-purple-600",
  "bg-rose-600",
  "bg-teal-600",
  "bg-indigo-600",
  "bg-orange-600",
];

const SAMPLE_MEMBERS = [
  "အောင်အောင်",
  "မောင်မောင်",
  "ကျော်ကျော်",
  "ဇော်ဇော်",
  "သီဟ",
  "မမ",
  "စုစု",
  "နှင်းနှင်း",
  "ဖြူဖြူ",
  "ရွှေရည်",
];

function SmartTeamCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [rawMembers, setRawMembers] = useState("");
  const [splitMode, setSplitMode] = useState<"byTeams" | "bySize">("byTeams");
  const [countInput, setCountInput] = useState("2");
  const [pickLeaders, setPickLeaders] = useState(true);
  const [leaderCountInput, setLeaderCountInput] = useState("1");

  const [teams, setTeams] = useState<TeamResult[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const parsedMembers = rawMembers
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const name of parsedMembers) {
    if (seen.has(name)) duplicates.add(name);
    else seen.add(name);
  }

  function removeDuplicateNames() {
    const unique = Array.from(new Set(parsedMembers));
    setRawMembers(unique.join("\n"));
  }

  function loadSample() {
    setRawMembers(SAMPLE_MEMBERS.join("\n"));
    setSplitMode("byTeams");
    setCountInput("2");
    setPickLeaders(true);
    setLeaderCountInput("1");
    setErrorMsg("");
  }

  function resetAll() {
    setRawMembers("");
    setSplitMode("byTeams");
    setCountInput("2");
    setPickLeaders(true);
    setLeaderCountInput("1");
    setTeams([]);
    setErrorMsg("");
  }

  function handleDivide() {
    setErrorMsg("");
    if (parsedMembers.length === 0) {
      setErrorMsg("အဖွဲ့ဝင်အမည်များကို အရင်ထည့်သွင်းပါ (တစ်ကြောင်းလျှင် တစ်ဦးနှုန်း)။");
      return;
    }
    if (parsedMembers.length > 100) {
      setErrorMsg("အဖွဲ့ဝင်အမည် အများဆုံး ၁၀၀ ဦးထိသာ ထည့်သွင်းနိုင်ပါသည်။");
      return;
    }

    const numVal = parseIntStrict(countInput);
    if (numVal < 1) {
      setErrorMsg(
        splitMode === "byTeams"
          ? "အဖွဲ့အရေအတွက် အနည်းဆုံး ၁ ဖွဲ့ ထည့်သွင်းပါ။"
          : "တစ်အသင်းအဖွဲ့ဝင် အရေအတွက် အနည်းဆုံး ၁ ဦး ထည့်သွင်းပါ။"
      );
      return;
    }

    const shuffled = shuffleArray(parsedMembers);
    const numTeams =
      splitMode === "byTeams"
        ? Math.min(numVal, shuffled.length)
        : Math.max(1, Math.ceil(shuffled.length / numVal));

    const buckets: string[][] = Array.from({ length: numTeams }, () => []);
    shuffled.forEach((person, idx) => {
      buckets[idx % numTeams].push(person);
    });

    const leadersPerTeam = pickLeaders ? Math.max(1, parseIntStrict(leaderCountInput)) : 0;

    const result: TeamResult[] = buckets.map((bucket, idx) => {
      const leaderIndices = new Set<number>();
      if (pickLeaders && bucket.length > 0) {
        const idxPool = shuffleArray(bucket.map((_, i) => i));
        for (const chosenIdx of idxPool.slice(0, Math.min(leadersPerTeam, bucket.length))) {
          leaderIndices.add(chosenIdx);
        }
      }

      const members = bucket
        .map((name, i) => ({ name, isLeader: leaderIndices.has(i) }))
        .sort((a, b) => Number(b.isLeader) - Number(a.isLeader));

      return {
        teamName: `အသင်း (${idx + 1})`,
        members,
      };
    });

    setTeams(result);
  }

  function buildPlainText(): string {
    return teams
      .map((t) => {
        const lines = t.members.map((m, i) =>
          m.isLeader ? `  ${i + 1}. ★ ${m.name} (ဦးဆောင်သူ/ကိုယ်စားလှယ်)` : `  ${i + 1}. ${m.name}`
        );
        return `${t.teamName} (${t.members.length} ဦး)\n${lines.join("\n")}`;
      })
      .join("\n\n");
  }

  async function handleCopy() {
    if (teams.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildPlainText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  function handleExportCsv() {
    if (teams.length === 0) return;
    const rows = [["အသင်း", "အမည်", "တာဝန်"]];
    for (const t of teams) {
      for (const m of t.members) {
        rows.push([t.teamName, m.name, m.isLeader ? "ဦးဆောင်သူ/ကိုယ်စားလှယ်" : "အဖွဲ့ဝင်"]);
      }
    }
    const csvContent =
      "\uFEFF" + rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `teams-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-blue-300/80 bg-card shadow-card dark:border-blue-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Users className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              ကျပန်း အသင်းခွဲကာ အစီအစဉ်တာဝန်ခံ / ကိုယ်စားလှယ်ကို ရွေးချယ်ပေးပါသည်။
            </p>
            <div className="flex items-center gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={loadSample} className="h-7 px-2.5 text-xs">
                <FlaskConical className="size-3.5" /> နမူနာ
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={resetAll} className="h-7 px-2.5 text-xs">
                <RotateCcw className="size-3.5" /> ပြန်လည်သတ်မှတ်ရန်
              </Button>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900 dark:bg-blue-950/20">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-extrabold text-blue-950 dark:text-blue-200">
                အဖွဲ့ဝင်အမည် ({parsedMembers.length} / 100 ဦး)
              </Label>
              {parsedMembers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRawMembers("")}
                  className="text-[11px] font-semibold text-destructive hover:underline"
                >
                  အမည်စာရင်း ရှင်းမည်
                </button>
              )}
            </div>
            <Textarea
              rows={5}
              placeholder="အဖွဲ့ဝင်အမည်များကို ဤနေရာတွင် ထည့်သွင်းပါ။ (ကြောင်းကူးဖြင့် ခွဲထားပြီး အများဆုံး ၁၀၀ ဦးထိ)"
              value={rawMembers}
              onChange={(e) => setRawMembers(e.target.value)}
              className="bg-background text-sm font-medium"
            />

            {duplicates.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                <span>
                  ထပ်နေသော အမည် တွေ့ရှိပါသည်: <b>{Array.from(duplicates).join(", ")}</b>
                </span>
                <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={removeDuplicateNames}>
                  အမည်တူများ ဖယ်ရှားမည်
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
            <Label className="text-xs font-extrabold">ခွဲနည်း ရွေးချယ်ရန်</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSplitMode("byTeams")}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  splitMode === "byTeams"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-border bg-background text-foreground"
                }`}
              >
                အသင်းအရေအတွက်
              </button>
              <button
                type="button"
                onClick={() => setSplitMode("bySize")}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  splitMode === "bySize"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-border bg-background text-foreground"
                }`}
              >
                တစ်အသင်းအဖွဲ့ဝင် အရေအတွက်
              </button>
            </div>

            <div className="space-y-1 pt-1">
              <Label htmlFor="team-count-input" className="text-xs font-bold">
                {splitMode === "byTeams" ? "အဖွဲ့အရေအတွက် (သင်း)" : "တစ်အသင်းလျှင် ပါဝင်မည့် လူဦးရေ (ဦး)"}
              </Label>
              <Input
                id="team-count-input"
                inputMode="numeric"
                placeholder="2"
                value={countInput}
                onChange={(e) => setCountInput(e.target.value)}
                className="h-10 bg-background text-base font-extrabold text-primary"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900 dark:bg-indigo-950/20">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="pick-leaders-switch" className="cursor-pointer text-xs font-bold text-indigo-950 dark:text-indigo-200">
                အဖွဲ့တိုင်း၏ ဦးဆောင်သူ / ကိုယ်စားလှယ် ရွေးချယ်မည်
              </Label>
              <Switch id="pick-leaders-switch" checked={pickLeaders} onCheckedChange={setPickLeaders} />
            </div>

            {pickLeaders && (
              <div className="space-y-1 pt-1">
                <Label htmlFor="leader-count-input" className="text-xs font-semibold text-muted-foreground">
                  အစီအစဉ်တာဝန်ခံ / ကိုယ်စားလှယ် အရေအတွက် (တစ်သင်းလျှင်)
                </Label>
                <Input
                  id="leader-count-input"
                  inputMode="numeric"
                  placeholder="1"
                  value={leaderCountInput}
                  onChange={(e) => setLeaderCountInput(e.target.value)}
                  className="h-9 bg-background text-sm font-extrabold text-primary"
                />
              </div>
            )}
          </div>

          <Button
            type="button"
            onClick={handleDivide}
            className="h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-base font-extrabold text-white shadow-md hover:opacity-95"
          >
            <Play className="size-4 fill-current" /> လုပ်ဆောင် (အဖွဲ့ခွဲမည်)
          </Button>

          {errorMsg && (
            <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-semibold text-destructive">
              {errorMsg}
            </p>
          )}

          {teams.length > 0 ? (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-foreground">
                  အဖွဲ့ခွဲခြားမှု ရလဒ် ({teams.length} သင်း · စုစုပေါင်း {parsedMembers.length} ဦး)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <SaveHistoryButton
                    onSave={() =>
                      onSaveRecord(
                        "အဖွဲ့ခွဲခြားခြင်း",
                        `${teams.length} သင်း · စုစုပေါင်း ${parsedMembers.length} ဦး`,
                        buildPlainText()
                      )
                    }
                  />
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={handleCopy}>
                    {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    {copied ? "ကူးယူပြီး" : "Copy"}
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={handleExportCsv}>
                    <Download className="size-3.5" /> CSV ထုတ်
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {teams.map((team, idx) => {
                  const headerBg = TEAM_HEADER_COLORS[idx % TEAM_HEADER_COLORS.length];
                  return (
                    <div
                      key={idx}
                      className="overflow-hidden rounded-xl border border-border bg-background shadow-sm"
                    >
                      <div className={`flex items-center justify-between px-3 py-2 text-xs font-extrabold text-white ${headerBg}`}>
                        <span>{team.teamName}</span>
                        <span>{team.members.length} ဦး</span>
                      </div>
                      <ul className="divide-y divide-border/60 p-2">
                        {team.members.map((m, mIdx) => (
                          <li key={mIdx} className="flex items-center justify-between gap-2 px-1.5 py-1.5 text-xs">
                            <span className="font-semibold">
                              <span className="mr-1.5 text-muted-foreground">{mIdx + 1}.</span>
                              {m.name}
                            </span>
                            {m.isLeader && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                                <Crown className="size-3 text-amber-600" /> ဦးဆောင်သူ
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-center text-xs text-muted-foreground">
              အဖွဲ့ဝင်အမည်များ ထည့်သွင်းပြီး “လုပ်ဆောင်” ကို နှိပ်ပါက အဖွဲ့ခွဲခြားမှု ရလဒ်ကို ဤနေရာတွင် ပြသပါမည်။
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 11. စကားဝှက်ထုတ်လုပ်ခြင်း */
const LENGTH_PRESETS = [8, 12, 16, 20, 32, 64];
const UPPER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER_CHARS = "abcdefghijklmnopqrstuvwxyz";
const NUMBER_CHARS = "0123456789";
const SYMBOL_CHARS = "!@#$%^&*()-_=+[]{};:,.?";
const AMBIGUOUS_SET = new Set(["0", "O", "o", "1", "l", "I"]);

function secureRandomIndex(max: number): number {
  if (max <= 1) return 0;
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    let r = 0;
    do {
      window.crypto.getRandomValues(arr);
      r = arr[0];
    } while (r >= limit);
    return r % max;
  }
  return Math.floor(Math.random() * max);
}

function SmartPasswordCard({ title, onSaveRecord }: { title: string; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);

  const [lengthInput, setLengthInput] = useState("16");
  const [countInput, setCountInput] = useState("10");

  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(false);

  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);
  const [customExclude, setCustomExclude] = useState("");

  const [passwords, setPasswords] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | "all" | null>(null);

  function resetAll() {
    setLengthInput("16");
    setCountInput("10");
    setUseUpper(true);
    setUseLower(true);
    setUseNumbers(true);
    setUseSymbols(false);
    setExcludeAmbiguous(true);
    setCustomExclude("");
    setPasswords([]);
    setErrorMsg("");
    setCopiedIdx(null);
  }

  function handleGenerate() {
    setErrorMsg("");
    setCopiedIdx(null);

    const len = parseIntStrict(lengthInput);
    if (len < 4 || len > 64) {
      setErrorMsg("စကားဝှက်အရှည်ကို ၄ လုံး မှ ၆၄ လုံး အတွင်း ထည့်သွင်းပါ။");
      return;
    }

    const qty = parseIntStrict(countInput);
    if (qty < 1 || qty > 100) {
      setErrorMsg("ထုတ်လုပ်သောအရေအတွက်ကို ၁ ခု မှ ၁၀၀ ခု အတွင်း ထည့်သွင်းပါ။");
      return;
    }

    const excludeSet = new Set<string>(customExclude.split(""));
    if (excludeAmbiguous) {
      AMBIGUOUS_SET.forEach((ch) => excludeSet.add(ch));
    }

    const filterChars = (chars: string) =>
      chars
        .split("")
        .filter((ch) => !excludeSet.has(ch))
        .join("");

    const pools: string[] = [];
    if (useUpper) {
      const p = filterChars(UPPER_CHARS);
      if (p) pools.push(p);
    }
    if (useLower) {
      const p = filterChars(LOWER_CHARS);
      if (p) pools.push(p);
    }
    if (useNumbers) {
      const p = filterChars(NUMBER_CHARS);
      if (p) pools.push(p);
    }
    if (useSymbols) {
      const p = filterChars(SYMBOL_CHARS);
      if (p) pools.push(p);
    }

    if (pools.length === 0) {
      setErrorMsg("အက္ခရာအမျိုးအစား အနည်းဆုံး ၁ မျိုး ရွေးချယ်ပါ (ဖယ်ထုတ်အက္ခရာ များလွန်းနေပါသည်)။");
      return;
    }

    const combinedPool = pools.join("");
    const generated: string[] = [];

    for (let i = 0; i < qty; i++) {
      const chars: string[] = [];
      for (const p of pools) {
        if (chars.length < len) {
          chars.push(p[secureRandomIndex(p.length)]);
        }
      }
      while (chars.length < len) {
        chars.push(combinedPool[secureRandomIndex(combinedPool.length)]);
      }
      for (let j = chars.length - 1; j > 0; j--) {
        const k = secureRandomIndex(j + 1);
        [chars[j], chars[k]] = [chars[k], chars[j]];
      }
      generated.push(chars.join(""));
    }

    setPasswords(generated);
  }

  async function copyOne(pw: string, idx: number) {
    try {
      await navigator.clipboard.writeText(pw);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function copyAll() {
    if (passwords.length === 0) return;
    try {
      await navigator.clipboard.writeText(passwords.join("\n"));
      setCopiedIdx("all");
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  function downloadTxt() {
    if (passwords.length === 0) return;
    const blob = new Blob([passwords.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `passwords-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const activeLen = parseIntStrict(lengthInput);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-300/90 bg-card shadow-card dark:border-slate-700">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-slate-700 via-blue-700 to-indigo-700 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <KeyRound className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              လုံခြုံသော ကျပန်း password ကို ထုတ်လုပ်ပါ။
            </p>
            <Button type="button" size="sm" variant="outline" onClick={resetAll} className="shrink-0 text-xs">
              <RotateCcw className="size-3.5" /> ပြန်လည်သတ်မှတ်ရန်
            </Button>
          </div>

          <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900 dark:bg-blue-950/20">
            <Label htmlFor="pw-length" className="text-xs font-extrabold text-blue-950 dark:text-blue-200">
              စကားဝှက်အရှည် (၄ ~ ၆၄ လုံး)
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {LENGTH_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLengthInput(String(preset))}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                    activeLen === preset
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <Input
              id="pw-length"
              inputMode="numeric"
              placeholder="16"
              value={lengthInput}
              onChange={(e) => setLengthInput(e.target.value)}
              className="h-9 w-28 bg-background text-center text-sm font-extrabold text-primary"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="pw-count" className="text-xs font-bold">
              ထုတ်လုပ်သောအရေအတွက် (၁ ~ ၁၀၀ ခု)
            </Label>
            <Input
              id="pw-count"
              inputMode="numeric"
              placeholder="10"
              value={countInput}
              onChange={(e) => setCountInput(e.target.value)}
              className="h-10 bg-background text-base font-extrabold text-primary"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
            <Label className="text-xs font-extrabold">စကားဝှက်တွင် ထည့်သွင်းမည့် အက္ခရာ</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={useUpper}
                  onChange={(e) => setUseUpper(e.target.checked)}
                  className="size-4 accent-blue-600"
                />
                <span>အင်္ဂလိပ်စာလုံးကြီး (A~Z)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={useLower}
                  onChange={(e) => setUseLower(e.target.checked)}
                  className="size-4 accent-blue-600"
                />
                <span>အင်္ဂလိပ်စာလုံးသေး (a~z)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={useNumbers}
                  onChange={(e) => setUseNumbers(e.target.checked)}
                  className="size-4 accent-blue-600"
                />
                <span>ဂဏန်း (0~9)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={useSymbols}
                  onChange={(e) => setUseSymbols(e.target.checked)}
                  className="size-4 accent-blue-600"
                />
                <span className="break-all">သင်္ကေတများ (!@#$%^&*...)</span>
              </label>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="pw-ambiguous" className="cursor-pointer text-xs font-bold">
                မှားယွင်းနိုင်သော အက္ခရာများ မပါဝင်စေရန် (0, O, 1, l, I)
              </Label>
              <Switch id="pw-ambiguous" checked={excludeAmbiguous} onCheckedChange={setExcludeAmbiguous} />
            </div>

            <div className="space-y-1">
              <Label htmlFor="pw-exclude" className="text-xs font-semibold text-muted-foreground">
                ဖယ်ထုတ်မည့်အက္ခရာများ
              </Label>
              <Input
                id="pw-exclude"
                placeholder="ဥပမာ : abc123"
                value={customExclude}
                onChange={(e) => setCustomExclude(e.target.value)}
                className="h-9 bg-background text-xs font-medium"
              />
            </div>
          </div>

          <Button
            type="button"
            onClick={handleGenerate}
            className="h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-base font-extrabold text-white shadow-md hover:opacity-95"
          >
            <Sparkles className="size-4" /> {passwords.length > 0 ? "ပြန်လည်ထုတ်လုပ်မည်" : "ထုတ်လုပ်"}
          </Button>

          <p className="flex items-start gap-1.5 rounded-xl border border-emerald-300/70 bg-emerald-50/70 px-3 py-2 text-[11px] leading-relaxed text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            <span>စကားဝှက်ကို သင့်စက်ပစ္စည်းအတွင်း၌ပင် လုပ်ဆောင်ပြီး ဆာဗာသို့ မပို့ဆောင်၊ မသိမ်းဆည်းပါ။</span>
          </p>

          {errorMsg && (
            <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs font-semibold text-destructive">
              {errorMsg}
            </p>
          )}

          {passwords.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap gap-2">
                <SaveHistoryButton
                  onSave={() =>
                    onSaveRecord(
                      "စကားဝှက်ထုတ်လုပ်ခြင်း",
                      `${passwords.length} ခု (${activeLen} လုံးစီ)`,
                      passwords.join("\n")
                    )
                  }
                />
                <Button type="button" size="sm" variant="outline" onClick={copyAll} className="font-bold">
                  {copiedIdx === "all" ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  {copiedIdx === "all" ? "ကူးယူပြီး" : "ကူးယူရန်"}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={downloadTxt} className="font-bold">
                  <Download className="size-3.5" /> .txt
                </Button>
              </div>

              <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-muted/25 p-2">
                {passwords.map((pw, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2"
                  >
                    <code className="min-w-0 flex-1 break-all font-mono text-xs font-bold text-foreground sm:text-sm">
                      {pw}
                    </code>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Copy password"
                      onClick={() => void copyOne(pw, idx)}
                      className="size-8 shrink-0"
                    >
                      {copiedIdx === idx ? (
                        <Check className="size-4 text-emerald-600" />
                      ) : (
                        <Copy className="size-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* Optional Custom Formula Card */
function CustomCalculatorCard({ item, onSaveRecord }: { item: CalcFormula; onSaveRecord: SaveHandler }) {
  const [open, setOpen] = useState(false);
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const numericValues: Record<string, number> = {};
  let hasAnyInput = false;
  for (const f of item.fields) {
    const raw = toLatinDigits(inputs[f.key] ?? "").replace(/,/g, "").trim();
    if (raw !== "") hasAnyInput = true;
    const num = Number(raw);
    numericValues[f.key] = Number.isFinite(num) ? num : 0;
  }

  const result = hasAnyInput ? evaluateFormula(item.expression, numericValues) : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-sky-300/80 bg-card shadow-card dark:border-sky-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-sky-600 to-cyan-600 p-3.5 text-left font-bold text-white transition active:opacity-90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/20">
            <Calculator className="size-4" />
          </span>
          <span className="min-w-0 flex-1 break-words text-sm leading-relaxed">{item.title}</span>
        </div>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
      </button>

      {open && (
        <div className="space-y-3 p-3.5">
          {item.description ? <p className="text-xs text-muted-foreground">{item.description}</p> : null}
          <div className="space-y-2">
            {item.fields.map((f) => (
              <div key={f.id} className="space-y-1">
                <Label className="text-xs font-semibold">
                  {f.label} {f.unit ? `(${f.unit})` : ""}
                </Label>
                <Input
                  inputMode="decimal"
                  placeholder="0"
                  value={inputs[f.key] ?? ""}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="h-10 font-bold"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-300 bg-sky-50 p-3 dark:border-sky-800 dark:bg-sky-950/40">
            <div>
              <p className="text-xs text-muted-foreground">{item.result_label || "ရလဒ်"}</p>
              <p className="text-lg font-extrabold text-primary">
                {result !== null
                  ? `${result.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${item.result_unit || ""}`
                  : `0 ${item.result_unit || ""}`}
              </p>
            </div>
            {hasAnyInput && (
              <div className="flex items-center gap-1.5">
                {result !== null && (
                  <SaveHistoryButton
                    onSave={() => {
                      const fieldLines = item.fields
                        .map((f) => `${f.label}: ${inputs[f.key] ?? 0} ${f.unit ?? ""}`)
                        .join("\n");
                      onSaveRecord(
                        item.title,
                        `${result.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${item.result_unit || ""}`,
                        `${fieldLines}\nရလဒ်: ${result.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${item.result_unit || ""}`
                      );
                    }}
                  />
                )}
                <Button type="button" size="sm" variant="ghost" onClick={() => setInputs({})}>
                  <RotateCcw className="size-3.5" /> ရှင်းမည်
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* Saved History Drawer / Card Section */
function SavedHistorySection({
  entries,
  onDeleteOne,
  onClearAll,
}: {
  entries: SavedCalcEntry[];
  onDeleteOne: (id: string) => void;
  onClearAll: () => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyEntry(entry: SavedCalcEntry) {
    try {
      await navigator.clipboard.writeText(`${entry.category} (${entry.savedAt})\n${entry.details}`);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-primary/30 bg-card p-3.5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" />
          <h2 className="text-sm font-extrabold">
            ဖုန်းထဲ သိမ်းဆည်းထားသော မှတ်တမ်း ({entries.length})
          </h2>
        </div>
        {entries.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onClearAll}
            className="h-7 px-2 text-xs text-destructive"
          >
            <Trash2 className="size-3.5" /> အားလုံးဖျက်မည်
          </Button>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        ဤမှတ်တမ်းများကို သင့်ဖုန်းအတွင်း၌သာ သိမ်းဆည်းထားပြီး အင်တာနက်မရှိချိန်တွင်လည်း အမြဲပြန်ကြည့်နိုင်ပါသည်။
      </p>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-5 text-center text-xs text-muted-foreground">
          သိမ်းဆည်းထားသော တွက်ချက်မှုမှတ်တမ်း မရှိသေးပါ။ တွက်ချက်မှုတစ်ခုခု တွက်ပြီး “မှတ်တမ်းသိမ်းမည်” ကို နှိပ်၍ သိမ်းဆည်းနိုင်ပါသည်။
        </div>
      ) : (
        <div className="max-h-[65vh] space-y-2.5 overflow-y-auto pr-0.5">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="space-y-1.5 rounded-xl border border-border bg-muted/25 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-extrabold text-primary">
                    {entry.category}
                  </span>
                  <p className="mt-1 break-words text-sm font-extrabold text-foreground">
                    {entry.summary}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{entry.savedAt}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Copy"
                    onClick={() => void copyEntry(entry)}
                    className="size-7"
                  >
                    {copiedId === entry.id ? (
                      <Check className="size-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="size-3.5 text-muted-foreground" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="ဖျက်မည်"
                    onClick={() => onDeleteOne(entry.id)}
                    className="size-7 text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap break-words rounded-lg bg-background px-2.5 py-2 font-sans text-xs leading-relaxed text-foreground/90">
                {entry.details}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* Main Page */
export function DailyCalculationsPage() {
  const goHome = useGoHome();
  const online = useOnline();
  const [items, setItems] = useState<CalcFormula[]>(() => readCache<CalcFormula[]>(CALC_CACHE_KEY) ?? DEFAULT_CALCULATIONS);
  const [history, setHistory] = useState<SavedCalcEntry[]>(() => loadSavedHistory());
  const [showHistory, setShowHistory] = useState(false);

  const load = useCallback(async () => {
    try {
      const fresh = await fetchCalculations();
      setItems(fresh);
      writeCache(CALC_CACHE_KEY, fresh);
    } catch {
      // Keep cached or default calculators offline
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveRecord = useCallback((category: string, summary: string, details: string) => {
    const nowStr = new Date().toLocaleString("my-MM");
    const newEntry: SavedCalcEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category,
      summary,
      details,
      savedAt: nowStr,
    };
    setHistory((prev) => {
      const next = [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS);
      persistSavedHistory(next);
      return next;
    });
    toast.success("ဖုန်းထဲသို့ တွက်ချက်မှုမှတ်တမ်း သိမ်းဆည်းပြီးပါပြီ။");
  }, []);

  const handleDeleteOne = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSavedHistory(next);
      return next;
    });
    toast.success("မှတ်တမ်း ဖျက်ပြီးပါပြီ။");
  }, []);

  const handleClearAll = useCallback(() => {
    if (!window.confirm("သိမ်းဆည်းထားသော တွက်ချက်မှုမှတ်တမ်း အားလုံးကို ဖျက်ရန် သေချာပါသလား။")) return;
    setHistory([]);
    persistSavedHistory([]);
    toast.success("မှတ်တမ်းအားလုံး ရှင်းလင်းပြီးပါပြီ။");
  }, []);

  const visible = items.filter((x) => x.is_visible);

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="surface-header sticky top-0 z-20">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft />
          </Button>
          <Calculator className="shrink-0" />
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold">နေ့စဉ်သုံးတွက်ချက်မှုများ</h1>
          <Button
            variant={showHistory ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowHistory((s) => !s)}
            className="shrink-0 gap-1 px-2.5 text-xs font-bold"
          >
            <History className="size-4" /> မှတ်တမ်း ({history.length})
          </Button>
          <Button variant="ghost" size="icon" aria-label="အသစ်ရယူရန်" onClick={load}>
            <RefreshCw />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        <PageBanner />
        {!online && (
          <p className="rounded-xl bg-sun/25 p-3 text-xs text-sun-foreground">
            အင်တာနက် မရှိသော်လည်း တွက်ချက်မှုများနှင့် သိမ်းဆည်းထားသော မှတ်တမ်းများကို ပုံမှန်အတိုင်း အသုံးပြုနိုင်ပါသည်။
          </p>
        )}

        {/* Quick Toggle Bar for Saved Offline History */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold">
            <History className="size-4 text-primary" />
            <span>သိမ်းဆည်းထားသော တွက်ချက်မှုမှတ်တမ်း ({history.length} ခု)</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant={showHistory ? "default" : "outline"}
            onClick={() => setShowHistory((s) => !s)}
            className="h-8 text-xs font-bold"
          >
            {showHistory ? "မှတ်တမ်းပိတ်မည်" : "မှတ်တမ်းကြည့်မည်"}
          </Button>
        </div>

        {showHistory && (
          <SavedHistorySection
            entries={history}
            onDeleteOne={handleDeleteOne}
            onClearAll={handleClearAll}
          />
        )}

        <div className="space-y-3">
          {visible.map((item) => {
            if (item.builtin_key === "fuel") return <SmartFuelCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "meter") return <SmartMeterCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "gold") return <SmartGoldCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "timber") return <SmartTimberCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "interest") return <SmartInterestCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "distance") return <SmartDistanceCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "age") return <SmartAgeCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "land") return <SmartLandCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "lottery") return <SmartLotteryCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "team") return <SmartTeamCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            if (item.builtin_key === "password") return <SmartPasswordCard key={item.id} title={item.title} onSaveRecord={handleSaveRecord} />;
            return <CustomCalculatorCard key={item.id} item={item} onSaveRecord={handleSaveRecord} />;
          })}
        </div>
      </main>
    </div>
  );
}

export default DailyCalculationsPage;
