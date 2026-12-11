import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Copy,
  Percent,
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

type InterestMode = "simple" | "compound";

type SavedInterestCalc = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "interest-calculator-history-v1";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseNum(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9.]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function InterestCalculatorPage() {
  const goHome = useGoHome();
  const [mode, setMode] = useState<InterestMode>("simple");
  const [principalInput, setPrincipalInput] = useState("");
  const [rateInput, setRateInput] = useState("");
  const [monthsInput, setMonthsInput] = useState("");

  const [history, setHistory] = useState<SavedInterestCalc[]>(
    () => readCache<SavedInterestCalc[]>(HISTORY_KEY) ?? []
  );

  const result = useMemo(() => {
    const P = parseNum(principalInput);
    const r = parseNum(rateInput);
    const m = parseNum(monthsInput);

    const monthlyInterest = Math.round((P * r) / 100);

    if (mode === "simple") {
      const totalInterest = Math.round(((P * r) / 100) * m);
      const grandTotal = Math.round(P + totalInterest);
      return {
        P,
        r,
        m,
        monthlyInterest,
        totalInterest,
        grandTotal,
      };
    } else {
      const grandTotal = P > 0 && m > 0 ? Math.round(P * Math.pow(1 + r / 100, m)) : Math.round(P);
      const totalInterest = Math.max(0, grandTotal - Math.round(P));
      return {
        P,
        r,
        m,
        monthlyInterest,
        totalInterest,
        grandTotal,
      };
    }
  }, [principalInput, rateInput, monthsInput, mode]);

  function buildSummaryText() {
    const modeLabel = mode === "simple" ? "ရိုးရိုးအတိုး (Simple)" : "အတိုးပေါ်အတိုးဆင့် (Compound)";
    return [
      `% အတိုးနှုန်းတွက်နည်း (လစဉ်) — ${modeLabel}`,
      `• အရင်းငွေ: ${result.P.toLocaleString("en-US")} ကျပ်`,
      `• တစ်လအတိုးနှုန်း: ${result.r}%`,
      `• လအရေအတွက်: ${result.m} လ`,
      `• ၁ လ အတိုးငွေ: ${result.monthlyInterest.toLocaleString("en-US")} ကျပ်`,
      `• စုစုပေါင်း အတိုးငွေ: ${result.totalInterest.toLocaleString("en-US")} ကျပ်`,
      `• အရင်း + အတိုး စုစုပေါင်း: ${result.grandTotal.toLocaleString("en-US")} ကျပ်`,
    ].join("\n");
  }

  async function handleCopy() {
    if (result.P <= 0) {
      toast.info("အရင်းငွေ (ကျပ်) အရင်ထည့်သွင်းပါ။");
      return;
    }
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success("အတိုးနှုန်း တွက်ချက်မှုကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    if (result.P <= 0) {
      toast.info("အရင်းငွေ (ကျပ်) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "% အတိုးနှုန်းတွက်နည်း (လစဉ်)", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (result.P <= 0) {
      toast.info("အရင်းငွေ (ကျပ်) အရင်ထည့်သွင်းပါ။");
      return;
    }
    const title = `အရင်း ${result.P.toLocaleString("en-US")} ကျပ် (${result.r}% × ${result.m} လ)`;
    const summary = `အတိုး ${result.totalInterest.toLocaleString("en-US")} ကျပ် · စုစုပေါင်း ${result.grandTotal.toLocaleString("en-US")} ကျပ်`;

    const next: SavedInterestCalc[] = [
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
          <Percent className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">အတိုးနှုန်းတွက်နည်း (လစဉ်)</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Card (Matching Screenshot Design) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-purple-600 px-4 py-3 text-white">
            <Percent className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              အတိုးနှုန်းတွက်နည်း (လစဉ်)
            </h2>
          </div>

          <div className="space-y-3.5 p-4">
            {/* Simple vs Compound Optional Switch */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted p-1">
              <button
                type="button"
                onClick={() => setMode("simple")}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  mode === "simple"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-foreground"
                }`}
              >
                လစဉ် ရိုးရိုးအတိုး
              </button>
              <button
                type="button"
                onClick={() => setMode("compound")}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  mode === "compound"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-foreground"
                }`}
              >
                အတိုးပေါ်အတိုးဆင့်
              </button>
            </div>

            {/* Principal Input */}
            <div className="space-y-1.5">
              <Label htmlFor="int-principal" className="text-sm font-extrabold text-foreground">
                အရင်းငွေ (ကျပ်)
              </Label>
              <Input
                id="int-principal"
                type="text"
                inputMode="numeric"
                value={principalInput}
                onChange={(e) => setPrincipalInput(e.target.value)}
                placeholder="ဥပမာ - 1000000"
                className="h-12 rounded-xl text-lg font-extrabold"
              />
            </div>

            {/* Monthly Interest Rate Input */}
            <div className="space-y-1.5">
              <Label htmlFor="int-rate" className="text-sm font-extrabold text-foreground">
                တစ်လအတိုးနှုန်း (%)
              </Label>
              <Input
                id="int-rate"
                type="text"
                inputMode="decimal"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                placeholder="ဥပမာ - 3"
                className="h-12 rounded-xl text-lg font-extrabold"
              />
            </div>

            {/* Months Input */}
            <div className="space-y-1.5">
              <Label htmlFor="int-months" className="text-sm font-extrabold text-foreground">
                လအရေအတွက် (လ)
              </Label>
              <Input
                id="int-months"
                type="text"
                inputMode="decimal"
                value={monthsInput}
                onChange={(e) => setMonthsInput(e.target.value)}
                placeholder="ဥပမာ - 6"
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
                  setPrincipalInput("");
                  setRateInput("");
                  setMonthsInput("");
                }}
              >
                <RotateCcw className="size-3.5" /> ရှင်းမည်
              </Button>
            </div>

            {/* 1. Monthly Interest Card */}
            <div className="overflow-hidden rounded-2xl border border-purple-200 bg-card shadow-sm dark:border-purple-900/50">
              <div className="bg-purple-600 px-3.5 py-2 text-sm font-extrabold text-white">
                ၁ လ အတိုးငွေ
              </div>
              <div className="p-3.5">
                <p className="text-2xl font-extrabold text-purple-900 dark:text-purple-200">
                  {mmNum(result.monthlyInterest.toLocaleString("en-US"))} ကျပ်
                </p>
              </div>
            </div>

            {/* 2. Total Interest Card */}
            <div className="overflow-hidden rounded-2xl border border-violet-200 bg-card shadow-sm dark:border-violet-900/50">
              <div className="bg-violet-600 px-3.5 py-2 text-sm font-extrabold text-white">
                စုစုပေါင်း အတိုးငွေ
              </div>
              <div className="p-3.5">
                <p className="text-2xl font-extrabold text-violet-900 dark:text-violet-200">
                  {mmNum(result.totalInterest.toLocaleString("en-US"))} ကျပ်
                </p>
              </div>
            </div>

            {/* 3. Principal + Interest Total Card */}
            <div className="overflow-hidden rounded-2xl border border-fuchsia-200 bg-fuchsia-50/30 shadow-sm dark:border-fuchsia-900/50 dark:bg-fuchsia-950/15">
              <div className="bg-fuchsia-600 px-3.5 py-2 text-sm font-extrabold text-white">
                အရင်း + အတိုး စုစုပေါင်း
              </div>
              <div className="p-3.5">
                <p className="text-2xl font-extrabold text-fuchsia-900 dark:text-fuchsia-200">
                  {mmNum(result.grandTotal.toLocaleString("en-US"))} ကျပ်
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
