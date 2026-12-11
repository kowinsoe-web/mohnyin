import { useState } from "react";
import {
  ArrowLeft,
  Bike,
  BookmarkCheck,
  Car,
  Copy,
  Fuel,
  Navigation,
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

type SavedTripCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "trip-calculator-history-v1";

// စံနှုန်း - ၄၈ ကီလိုမီတာ = ၃၀ မိုင် (၁ မိုင် = ၁.၆ ကီလို)
const KM_PER_MILE = 1.6;
const CAR_SPEED_KMH = 80;
const MOTO_SPEED_KMH = 69;
const BIKE_SPEED_KMH = 15;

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

function formatDuration(km: number, speedKmh: number) {
  if (km <= 0 || speedKmh <= 0) {
    return { mainText: `${mmNum("0")} မိနစ်`, hoursText: `(${mmNum("0.00")} နာရီ)` };
  }
  const totalHours = km / speedKmh;
  const totalMinutes = Math.round(totalHours * 60);
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  const mainText =
    hrs > 0
      ? mins > 0
        ? `${mmNum(String(hrs))} နာရီ ${mmNum(String(mins))} မိနစ်`
        : `${mmNum(String(hrs))} နာရီ`
      : `${mmNum(String(totalMinutes))} မိနစ်`;

  return {
    mainText,
    hoursText: `(${mmNum(totalHours.toFixed(2))} နာရီ)`,
  };
}

export function TripCalculatorPage() {
  const goHome = useGoHome();
  const [kmInput, setKmInput] = useState("");
  const [mileInput, setMileInput] = useState("");
  const [kmPerLiter, setKmPerLiter] = useState("12");
  const [fuelPricePerLiter, setFuelPricePerLiter] = useState("");

  const [history, setHistory] = useState<SavedTripCalc[]>(() => readCache<SavedTripCalc[]>(HISTORY_KEY) ?? []);

  function handleKmChange(val: string) {
    setKmInput(val);
    const k = parseNum(val);
    if (k <= 0) {
      setMileInput("");
      return;
    }
    setMileInput(formatClean(k / KM_PER_MILE));
  }

  function handleMileChange(val: string) {
    setMileInput(val);
    const m = parseNum(val);
    if (m <= 0) {
      setKmInput("");
      return;
    }
    setKmInput(formatClean(m * KM_PER_MILE));
  }

  const km = parseNum(kmInput);
  const miles = parseNum(mileInput);
  const eff = parseNum(kmPerLiter);
  const rate = parseNum(fuelPricePerLiter);

  const carTime = formatDuration(km, CAR_SPEED_KMH);
  const motoTime = formatDuration(km, MOTO_SPEED_KMH);
  const bikeTime = formatDuration(km, BIKE_SPEED_KMH);

  const fuelLiters = km > 0 && eff > 0 ? km / eff : 0;
  const fuelLitersRounded = Math.round(fuelLiters * 100) / 100;
  const fuelGallonsRounded = Math.round((fuelLiters / 4.4) * 100) / 100;
  const fuelCost = Math.round(fuelLiters * rate);

  function buildSummaryText() {
    const lines = [
      `🧭 ခရီးအကွာအဝေး နှင့် ကြာချိန် / ဆီစားနှုန်း`,
      `• အကွာအဝေး: ${km} km (${miles} မိုင်)`,
      `• အိမ်စီးကား (80 km/h): ${carTime.mainText} ${carTime.hoursText}`,
      `• ဆိုင်ကယ် (69 km/h): ${motoTime.mainText} ${motoTime.hoursText}`,
      `• စက်ဘီး (15 km/h): ${bikeTime.mainText} ${bikeTime.hoursText}`,
      `• ဆီကုန်ကျမှု (၁ လီတာ = ${eff} km): ${fuelLitersRounded} လီတာ (${fuelGallonsRounded} ဂါလံ)`,
    ];
    if (fuelCost > 0) {
      lines.push(`• ခန့်မှန်း ဆီဖိုးကုန်ကျငွေ: ${fuelCost.toLocaleString("en-US")} ကျပ်`);
    }
    return lines.join("\n");
  }

  async function handleCopy() {
    if (km <= 0) {
      toast.info("ကီလိုမီတာ (km) သို့မဟုတ် မိုင် (Miles) အရင်ထည့်သွင်းပါ။");
      return;
    }
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("ခရီးအကွာအဝေးနှင့် ကြာချိန်ကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    if (km <= 0) {
      toast.info("ကီလိုမီတာ (km) သို့မဟုတ် မိုင် (Miles) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "🧭 ခရီးအကွာအဝေး နှင့် ကြာချိန် / ဆီစားနှုန်း", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (km <= 0) {
      toast.info("ကီလိုမီတာ (km) သို့မဟုတ် မိုင် (Miles) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title = `${km} km (${miles} မိုင်)`;
    const costPart = fuelCost > 0 ? ` · ${fuelCost.toLocaleString("en-US")} ကျပ်` : "";
    const summary = `ကား ${carTime.mainText} · ဆီ ${fuelLitersRounded} လီတာ${costPart}`;

    const next: SavedTripCalc[] = [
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
          <Navigation className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">ခရီးအကွာအဝေး နှင့် ကြာချိန် / ဆီစားနှုန်း</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Card (Matching Screenshot Design) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-sky-700 px-4 py-3 text-white">
            <Navigation className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              ခရီးအကွာအဝေး နှင့် ကြာချိန် / ဆီစားနှုန်း
            </h2>
          </div>

          <div className="space-y-3.5 p-4">
            {/* Standard Banner */}
            <div className="rounded-xl border border-sky-200/80 bg-sky-50/80 p-3.5 text-sm leading-relaxed text-sky-950 dark:border-sky-800/50 dark:bg-sky-950/30 dark:text-sky-100">
              စံနှုန်း — ၄၈ ကီလိုမီတာ = ၃၀ မိုင် (၁ မိုင် = ၁.၆ ကီလို) — ကီလို သို့မဟုတ် မိုင် တစ်ခုခုထည့်ရုံဖြင့် အပြန်အလှန် ပြောင်းပေးပါမည်။
            </div>

            {/* Kilometers Input */}
            <div className="space-y-1.5 rounded-2xl border border-border bg-background p-3.5">
              <Label htmlFor="trip-km" className="text-sm font-extrabold text-foreground">
                ကီလိုမီတာ (km)
              </Label>
              <Input
                id="trip-km"
                type="text"
                inputMode="decimal"
                value={kmInput}
                onChange={(e) => handleKmChange(e.target.value)}
                placeholder="ဥပမာ - 48"
                className="h-12 rounded-xl text-lg font-extrabold"
              />
            </div>

            {/* Miles Input */}
            <div className="space-y-1.5 rounded-2xl border border-border bg-background p-3.5">
              <Label htmlFor="trip-miles" className="text-sm font-extrabold text-foreground">
                မိုင် (Miles)
              </Label>
              <Input
                id="trip-miles"
                type="text"
                inputMode="decimal"
                value={mileInput}
                onChange={(e) => handleMileChange(e.target.value)}
                placeholder="ဥပမာ - 30"
                className="h-12 rounded-xl text-lg font-extrabold"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground"
                onClick={() => {
                  setKmInput("");
                  setMileInput("");
                }}
              >
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            </div>

            {/* 1. Car Travel Time (80 km/h) */}
            <div className="overflow-hidden rounded-2xl border border-blue-200 bg-card shadow-sm dark:border-blue-900/50">
              <div className="flex items-center gap-2 bg-blue-600 px-3.5 py-2 text-sm font-extrabold text-white">
                <Car className="size-4 shrink-0" />
                <span>အိမ်စီးကား (80 km/h)</span>
              </div>
              <div className="p-3.5">
                <p className="text-2xl font-extrabold text-blue-900 dark:text-blue-200">{carTime.mainText}</p>
                <p className="text-xs font-semibold text-muted-foreground">{carTime.hoursText}</p>
              </div>
            </div>

            {/* 2. Motorcycle Travel Time (69 km/h) */}
            <div className="overflow-hidden rounded-2xl border border-teal-200 bg-card shadow-sm dark:border-teal-900/50">
              <div className="flex items-center gap-2 bg-teal-600 px-3.5 py-2 text-sm font-extrabold text-white">
                <Navigation className="size-4 shrink-0" />
                <span>ဆိုင်ကယ် (69 km/h)</span>
              </div>
              <div className="p-3.5">
                <p className="text-2xl font-extrabold text-teal-900 dark:text-teal-200">{motoTime.mainText}</p>
                <p className="text-xs font-semibold text-muted-foreground">{motoTime.hoursText}</p>
              </div>
            </div>

            {/* 3. Bicycle Travel Time (15 km/h) */}
            <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-card shadow-sm dark:border-emerald-900/50">
              <div className="flex items-center gap-2 bg-emerald-600 px-3.5 py-2 text-sm font-extrabold text-white">
                <Bike className="size-4 shrink-0" />
                <span>စက်ဘီး (15 km/h)</span>
              </div>
              <div className="p-3.5">
                <p className="text-2xl font-extrabold text-emerald-900 dark:text-emerald-200">{bikeTime.mainText}</p>
                <p className="text-xs font-semibold text-muted-foreground">{bikeTime.hoursText}</p>
              </div>
            </div>

            {/* 4. Car Fuel Consumption Card */}
            <div className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/30 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/15">
              <div className="flex items-center justify-between gap-2 bg-amber-500 px-3.5 py-2.5 text-sm font-extrabold text-white">
                <div className="flex items-center gap-2">
                  <Fuel className="size-4 shrink-0" />
                  <span>အိမ်စီးကား ဆီကုန်ကျမှု</span>
                </div>
                <span className="text-right text-xs font-bold">
                  ခန့်မှန်း ၁ လီတာ = {mmNum(String(eff || 12))} km
                </span>
              </div>

              <div className="space-y-3 p-3.5">
                <div>
                  <p className="text-xs font-bold text-muted-foreground">စုစုပေါင်း ကုန်ကျမည့်ဆီ</p>
                  <p className="mt-0.5 text-2xl font-extrabold text-amber-950 dark:text-amber-200">
                    {mmNum(String(fuelLitersRounded))} လီတာ
                    {fuelGallonsRounded > 0 ? (
                      <span className="ml-2 text-sm font-bold text-muted-foreground">
                        ({mmNum(String(fuelGallonsRounded))} ဂါလံ)
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="car-km-per-l" className="text-xs font-bold text-foreground">
                      ၁ လီတာ ပြေးနှုန်း (km)
                    </Label>
                    <Input
                      id="car-km-per-l"
                      type="text"
                      inputMode="decimal"
                      value={kmPerLiter}
                      onChange={(e) => setKmPerLiter(e.target.value)}
                      placeholder="12"
                      className="h-10 rounded-xl bg-background text-base font-extrabold"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="car-fuel-price" className="text-xs font-bold text-foreground">
                      ၁ လီတာဈေး (ကျပ် - စိတ်ကြိုက်)
                    </Label>
                    <Input
                      id="car-fuel-price"
                      type="text"
                      inputMode="numeric"
                      value={fuelPricePerLiter}
                      onChange={(e) => setFuelPricePerLiter(e.target.value)}
                      placeholder="3000"
                      className="h-10 rounded-xl bg-background text-base font-extrabold"
                    />
                  </div>
                </div>

                {fuelCost > 0 ? (
                  <div className="rounded-xl bg-amber-500/15 px-3 py-2 text-center">
                    <p className="text-[11px] text-muted-foreground">ခန့်မှန်း ဆီဖိုးကုန်ကျငွေ</p>
                    <p className="text-lg font-extrabold text-amber-900 dark:text-amber-200">
                      {mmNum(fuelCost.toLocaleString("en-US"))} ကျပ်
                    </p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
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

        {/* Saved History */}
        {history.length > 0 ? (
          <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
            <h3 className="text-sm font-extrabold text-foreground">
              သိမ်းဆည်းထားသော ခရီးစဉ်မှတ်တမ်း ({mmNum(String(history.length))})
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
