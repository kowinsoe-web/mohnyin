import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Cake,
  CalendarDays,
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

type SavedAgeCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "age-calculator-history-v1";

const WEEKDAYS_MM = [
  "တနင်္ဂနွေနေ့",
  "တနင်္လာနေ့",
  "အင်္ဂါနေ့",
  "ဗုဒ္ဓဟူးနေ့",
  "ကြာသပတေးနေ့",
  "သောကြာနေ့",
  "စနေနေ့",
];

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseIntClean(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9]/g, "");
  if (!normalized) return 0;
  return Number(normalized);
}

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

function buildValidDate(year: number, month: number, day: number): Date | null {
  if (year < 1 || year > 9999) return null;
  if (month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function AgeCalculatorPage() {
  const goHome = useGoHome();
  const today = useMemo(() => new Date(), []);

  // Birth date (Default empty so prompt placeholder shows, or user types Year/Month/Day)
  const [birthYear, setBirthYear] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");

  // Target / Reference date (Default today)
  const [refYear, setRefYear] = useState(() => String(today.getFullYear()));
  const [refMonth, setRefMonth] = useState(() => String(today.getMonth() + 1));
  const [refDay, setRefDay] = useState(() => String(today.getDate()));

  const [history, setHistory] = useState<SavedAgeCalc[]>(() => readCache<SavedAgeCalc[]>(HISTORY_KEY) ?? []);

  function resetDates() {
    const now = new Date();
    setBirthYear("");
    setBirthMonth("");
    setBirthDay("");
    setRefYear(String(now.getFullYear()));
    setRefMonth(String(now.getMonth() + 1));
    setRefDay(String(now.getDate()));
  }

  const calculation = useMemo(() => {
    const bY = parseIntClean(birthYear);
    const bM = parseIntClean(birthMonth);
    const bD = parseIntClean(birthDay);

    const rY = parseIntClean(refYear);
    const rM = parseIntClean(refMonth);
    const rD = parseIntClean(refDay);

    if (!bY || !bM || !bD) {
      return { status: "empty" as const };
    }

    const birthDate = buildValidDate(bY, bM, bD);
    const refDate = buildValidDate(rY, rM, rD);

    if (!birthDate || !refDate) {
      return { status: "invalid" as const };
    }

    if (refDate.getTime() < birthDate.getTime()) {
      return { status: "future_birth" as const };
    }

    // Exact Years, Months, Days calculation
    let years = rY - bY;
    let months = rM - bM;
    let days = rD - bD;

    if (days < 0) {
      months -= 1;
      const prevMonth = rM === 1 ? 12 : rM - 1;
      const prevMonthYear = rM === 1 ? rY - 1 : rY;
      days += daysInMonth(prevMonthYear, prevMonth);
    }

    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const msPerDay = 24 * 60 * 60 * 1000;
    const totalDays = Math.round((refDate.getTime() - birthDate.getTime()) / msPerDay);
    const totalWeeks = Math.floor(totalDays / 7);
    const remWeekDays = totalDays % 7;
    const totalMonths = years * 12 + months;
    const totalHours = totalDays * 24;
    const birthWeekday = WEEKDAYS_MM[birthDate.getDay()];

    // Next birthday from refDate
    let nextBdayYear = rY;
    const bDayThisYear = Math.min(bD, daysInMonth(nextBdayYear, bM));
    let nextBday = new Date(nextBdayYear, bM - 1, bDayThisYear, 12, 0, 0, 0);
    if (nextBday.getTime() < refDate.getTime()) {
      nextBdayYear += 1;
      const bDayNextYear = Math.min(bD, daysInMonth(nextBdayYear, bM));
      nextBday = new Date(nextBdayYear, bM - 1, bDayNextYear, 12, 0, 0, 0);
    }
    const daysUntilNextBday = Math.round((nextBday.getTime() - refDate.getTime()) / msPerDay);

    return {
      status: "ok" as const,
      bY,
      bM,
      bD,
      rY,
      rM,
      rD,
      years,
      months,
      days,
      totalMonths,
      totalWeeks,
      remWeekDays,
      totalDays,
      totalHours,
      birthWeekday,
      daysUntilNextBday,
    };
  }, [birthYear, birthMonth, birthDay, refYear, refMonth, refDay]);

  function buildSummaryText() {
    if (calculation.status !== "ok") return "";
    return [
      `🎂 အသက်တွက်ချက်မှု ရလဒ်`,
      `• မွေးနေ့: ${calculation.bY} ခုနှစ်၊ ${calculation.bM} လ၊ ${calculation.bD} ရက် (${calculation.birthWeekday})`,
      `• အခြေခံရက်စွဲ: ${calculation.rY} ခုနှစ်၊ ${calculation.rM} လ၊ ${calculation.rD} ရက်`,
      `• အသက်အတိအကျ: ${calculation.years} နှစ်၊ ${calculation.months} လ၊ ${calculation.days} ရက်`,
      `• စုစုပေါင်း: ${calculation.totalMonths.toLocaleString("en-US")} လ (သို့) ${calculation.totalDays.toLocaleString("en-US")} ရက်`,
    ].join("\n");
  }

  async function handleCopy() {
    const text = buildSummaryText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("အသက်တွက်ချက်မှု ရလဒ်ကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "🎂 အသက်တွက်ချက်ခြင်း (နှစ် / လ / ရက်)", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (calculation.status !== "ok") {
      toast.info("မွေးနေ့ (နှစ် / လ / ရက်) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title = `မွေးနေ့ ${calculation.bY}-${String(calculation.bM).padStart(2, "0")}-${String(calculation.bD).padStart(2, "0")} (${calculation.birthWeekday})`;
    const summary = `${calculation.years} နှစ်၊ ${calculation.months} လ၊ ${calculation.days} ရက် (စုစုပေါင်း ${calculation.totalDays.toLocaleString("en-US")} ရက်)`;

    const next: SavedAgeCalc[] = [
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
          <Cake className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">အသက်တွက်ချက်ခြင်း (နှစ် / လ / ရက်)</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Card (Matching Screenshot Design) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-rose-600 px-4 py-3 text-white">
            <CalendarDays className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              အသက်တွက်ချက်ခြင်း (နှစ် / လ / ရက်)
            </h2>
          </div>

          <div className="space-y-4 p-4">
            {/* Intro + Reset button */}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                မွေးနေ့မှ စတင်၍ အသက်ကို နှစ်/လ/ရက် အထိ တိတိကျကျ တွက်ချက်ပေးပါသည်။
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5 rounded-full text-xs font-bold"
                onClick={resetDates}
              >
                <RotateCcw className="size-3.5" /> ပြန်လည်သတ်မှတ်
              </Button>
            </div>

            {/* Birth Date Box */}
            <div className="space-y-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 p-3.5 dark:border-rose-900/40 dark:bg-rose-950/15">
              <p className="text-sm font-extrabold text-rose-700 dark:text-rose-300">
                မွေးနေ့ (နှစ် / လ / ရက်)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="birth-year" className="text-xs font-bold text-muted-foreground">
                    နှစ်
                  </Label>
                  <Input
                    id="birth-year"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    placeholder="1990"
                    className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="birth-month" className="text-xs font-bold text-muted-foreground">
                    လ
                  </Label>
                  <Input
                    id="birth-month"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value)}
                    placeholder="5"
                    className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="birth-day" className="text-xs font-bold text-muted-foreground">
                    ရက်
                  </Label>
                  <Input
                    id="birth-day"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    placeholder="1"
                    className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                  />
                </div>
              </div>
            </div>

            {/* Reference Date Box */}
            <div className="space-y-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 p-3.5 dark:border-rose-900/40 dark:bg-rose-950/15">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-extrabold text-rose-700 dark:text-rose-300">
                  အခြေခံရက် (ယနေ့ရက်စွဲ)
                </p>
                <span className="text-right text-[11px] leading-tight text-muted-foreground">
                  အတိတ်/အနာဂတ် ပြောင်းနိုင်သည်
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="ref-year" className="text-xs font-bold text-muted-foreground">
                    နှစ်
                  </Label>
                  <Input
                    id="ref-year"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={refYear}
                    onChange={(e) => setRefYear(e.target.value)}
                    className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ref-month" className="text-xs font-bold text-muted-foreground">
                    လ
                  </Label>
                  <Input
                    id="ref-month"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={refMonth}
                    onChange={(e) => setRefMonth(e.target.value)}
                    className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ref-day" className="text-xs font-bold text-muted-foreground">
                    ရက်
                  </Label>
                  <Input
                    id="ref-day"
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={refDay}
                    onChange={(e) => setRefDay(e.target.value)}
                    className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                  />
                </div>
              </div>
            </div>

            {/* Result Area */}
            {calculation.status === "empty" ? (
              <div className="rounded-2xl border border-border bg-muted/40 p-5 text-center text-sm leading-relaxed text-muted-foreground">
                မွေးနေ့ (နှစ် / လ / ရက်) ထည့်သွင်းပါက ဤနေရာတွင် အသက်ကို အသေးစိတ် ပြသပါမည်။
              </div>
            ) : calculation.status === "invalid" ? (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-center text-xs font-bold text-destructive">
                ရက်စွဲ မှားယွင်းနေပါသည်။ နှစ်၊ လ (၁-၁၂) နှင့် ရက် (၁-၃၁) ကို မှန်ကန်စွာ စစ်ဆေးပါ။
              </div>
            ) : calculation.status === "future_birth" ? (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-50 p-4 text-center text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                မွေးနေ့သည် အခြေခံရက်စွဲထက် နောက်ကျနေပါသည်။
              </div>
            ) : (
              <div className="space-y-3">
                {/* Main Years / Months / Days */}
                <div className="rounded-2xl border border-rose-300/70 bg-rose-500/10 p-4 text-center">
                  <p className="text-xs font-bold text-muted-foreground">အသက် အတိအကျ</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-card p-2.5 shadow-sm">
                      <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                        {mmNum(String(calculation.years))}
                      </p>
                      <p className="text-xs font-bold text-foreground">နှစ်</p>
                    </div>
                    <div className="rounded-xl bg-card p-2.5 shadow-sm">
                      <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                        {mmNum(String(calculation.months))}
                      </p>
                      <p className="text-xs font-bold text-foreground">လ</p>
                    </div>
                    <div className="rounded-xl bg-card p-2.5 shadow-sm">
                      <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                        {mmNum(String(calculation.days))}
                      </p>
                      <p className="text-xs font-bold text-foreground">ရက်</p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                    မွေးဖွားသည့် နေ့နံ — {calculation.birthWeekday}
                  </p>
                </div>

                {/* Detailed Breakdown */}
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <p className="text-[10px] text-muted-foreground">စုစုပေါင်း လ</p>
                    <p className="mt-0.5 text-sm font-extrabold text-foreground">
                      {mmNum(calculation.totalMonths.toLocaleString("en-US"))} လ ({mmNum(String(calculation.days))} ရက်)
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <p className="text-[10px] text-muted-foreground">စုစုပေါင်း ရက်သတ္တပတ်</p>
                    <p className="mt-0.5 text-sm font-extrabold text-foreground">
                      {mmNum(calculation.totalWeeks.toLocaleString("en-US"))} ပတ် ({mmNum(String(calculation.remWeekDays))} ရက်)
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <p className="text-[10px] text-muted-foreground">စုစုပေါင်း ရက်ပေါင်း</p>
                    <p className="mt-0.5 text-sm font-extrabold text-foreground">
                      {mmNum(calculation.totalDays.toLocaleString("en-US"))} ရက်
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-2.5">
                    <p className="text-[10px] text-muted-foreground">နောက်မွေးနေ့ ရောက်ရန်</p>
                    <p className="mt-0.5 text-sm font-extrabold text-primary">
                      {calculation.daysUntilNextBday === 0
                        ? "ယနေ့ မွေးနေ့ပါ 🎂"
                        : `${mmNum(calculation.daysUntilNextBday.toLocaleString("en-US"))} ရက် လိုသေးသည်`}
                    </p>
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
            )}
          </div>
        </section>

        {/* Saved History */}
        {history.length > 0 ? (
          <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
            <h3 className="text-sm font-extrabold text-foreground">
              သိမ်းဆည်းထားသော အသက်မှတ်တမ်း ({mmNum(String(history.length))})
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
