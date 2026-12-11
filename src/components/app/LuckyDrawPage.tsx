import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Copy,
  Dices,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { mmNum } from "@/lib/mm";

type DrawMode = "list" | "number";

type WinnerRecord = {
  id: string;
  round: number;
  value: string;
  drawnAt: string;
};

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseIntClean(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9]/g, "");
  return normalized ? Number(normalized) : 0;
}

export function LuckyDrawPage() {
  const goHome = useGoHome();
  const [mode, setMode] = useState<DrawMode>("list");

  // List mode
  const [listText, setListText] = useState("");
  const [hideList, setHideList] = useState(false);

  // Number range mode
  const [startNum, setStartNum] = useState("1");
  const [endNum, setEndNum] = useState("50");

  // Remove drawn option & animation state
  const [removeDrawn, setRemoveDrawn] = useState(true);
  const [drawnItems, setDrawnItems] = useState<string[]>([]);
  const [winners, setWinners] = useState<WinnerRecord[]>([]);
  const [currentDisplay, setCurrentDisplay] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  const rawPool = useMemo(() => {
    if (mode === "list") {
      return listText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    }
    const s = parseIntClean(startNum);
    const e = parseIntClean(endNum);
    if (s <= 0 || e < s) return [];
    const cappedEnd = Math.min(e, s + 4999);
    const arr: string[] = [];
    for (let i = s; i <= cappedEnd; i++) {
      arr.push(String(i));
    }
    return arr;
  }, [mode, listText, startNum, endNum]);

  const availablePool = useMemo(() => {
    if (!removeDrawn || drawnItems.length === 0) return rawPool;
    const usedCounts = new Map<string, number>();
    for (const item of drawnItems) {
      usedCounts.set(item, (usedCounts.get(item) ?? 0) + 1);
    }
    const remaining: string[] = [];
    for (const item of rawPool) {
      const used = usedCounts.get(item) ?? 0;
      if (used > 0) {
        usedCounts.set(item, used - 1);
      } else {
        remaining.push(item);
      }
    }
    return remaining;
  }, [rawPool, removeDrawn, drawnItems]);

  function handleResetAll() {
    setListText("");
    setHideList(false);
    setStartNum("1");
    setEndNum("50");
    setDrawnItems([]);
    setWinners([]);
    setCurrentDisplay(null);
    setIsRolling(false);
    toast.info("အားလုံး ပြန်လည်သတ်မှတ်ပြီးပါပြီ။");
  }

  function handleDraw() {
    if (isRolling) return;
    if (availablePool.length === 0) {
      toast.info(
        rawPool.length === 0
          ? "မဲနှိုက်ရန် စာရင်း သို့မဟုတ် ဂဏန်း အရင်ထည့်သွင်းပါ။"
          : "မဲနှိုက်ရန် ကျန်ရှိသော အရာ မရှိတော့ပါ။"
      );
      return;
    }

    setIsRolling(true);
    let ticks = 0;
    const maxTicks = 14;

    const timer = window.setInterval(() => {
      ticks += 1;
      const randIdx = Math.floor(Math.random() * availablePool.length);
      setCurrentDisplay(availablePool[randIdx]);

      if (ticks >= maxTicks) {
        window.clearInterval(timer);
        const finalIdx = Math.floor(Math.random() * availablePool.length);
        const picked = availablePool[finalIdx];
        setCurrentDisplay(picked);
        setIsRolling(false);

        if (removeDrawn) {
          setDrawnItems((prev) => [...prev, picked]);
        }
        setWinners((prev) => [
          {
            id: crypto.randomUUID(),
            round: prev.length + 1,
            value: picked,
            drawnAt: new Date().toLocaleTimeString("my-MM"),
          },
          ...prev,
        ]);
      }
    }, 55);
  }

  function buildWinnersText() {
    if (winners.length === 0) return "";
    const ordered = [...winners].reverse();
    return [
      `🎲 မဲနှိုက်ခြင်း / ဆုမဲ ရလဒ်များ`,
      ...ordered.map((w) => `• အကြိမ် (${w.round}): ${w.value}`),
    ].join("\n");
  }

  async function handleCopy() {
    const text = buildWinnersText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("မဲပေါက်စာရင်းကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildWinnersText();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "🎲 မဲနှိုက်ခြင်း / ဆုမဲ ရလဒ်", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Dices className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">မဲနှိုက်ခြင်း / ဆုမဲ (ကျပန်း ရွေးချယ်)</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Card (Matching Screenshot Design) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-fuchsia-600 to-purple-600 px-4 py-3 text-white">
            <Dices className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              မဲနှိုက်ခြင်း / ဆုမဲ (ကျပန်း ရွေးချယ်)
            </h2>
          </div>

          <div className="space-y-4 p-4">
            {/* Description + Reset Button */}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                ကိန်းဂဏန်း သို့မဟုတ် အမည်စာရင်းမှ တစ်ခုကို ကျပန်း ရွေးချယ်ပါ။
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5 rounded-full text-xs font-bold"
                onClick={handleResetAll}
              >
                <RotateCcw className="size-3.5" /> အားလုံးပြန်လည်သတ်မှတ်
              </Button>
            </div>

            {/* Mode Toggle: List Input vs Number Input */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode("list");
                  setDrawnItems([]);
                }}
                className={`min-h-14 rounded-2xl border px-3 py-2.5 text-center text-sm font-extrabold leading-snug transition ${
                  mode === "list"
                    ? "border-fuchsia-600 bg-fuchsia-600 text-white shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                စာရင်း
                <br />
                ထည့်သွင်းမှု
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("number");
                  setDrawnItems([]);
                }}
                className={`min-h-14 rounded-2xl border px-3 py-2.5 text-center text-sm font-extrabold leading-snug transition ${
                  mode === "number"
                    ? "border-fuchsia-600 bg-fuchsia-600 text-white shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                ဂဏန်း
                <br />
                ထည့်သွင်းမှု
              </button>
            </div>

            {/* LIST INPUT MODE */}
            {mode === "list" ? (
              <div className="space-y-2 rounded-2xl border border-fuchsia-200/80 bg-fuchsia-50/30 p-3.5 dark:border-fuchsia-900/40 dark:bg-fuchsia-950/15">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-fuchsia-700 dark:text-fuchsia-300">
                    မဲနှိုက်စာရင်း ({mmNum(String(availablePool.length))} ခု)
                  </span>
                  <button
                    type="button"
                    onClick={() => setHideList((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
                  >
                    {hideList ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                    {hideList ? "စာရင်းကို ပြန်ပြရန်" : "စာရင်းကို ဖျောက်ရန်"}
                  </button>
                </div>

                {!hideList ? (
                  <Textarea
                    value={listText}
                    onChange={(e) => setListText(e.target.value)}
                    rows={5}
                    placeholder={"မဲနှိုက်မည့် အမည် သို့မဟုတ် အရာများကို တစ်ကြောင်းချင်း ထည့်သွင်းပါ...\nဥပမာ -\nအောင်အောင်\nမောင်မောင်\nစုစု"}
                    className="rounded-xl bg-background text-sm leading-relaxed"
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-border bg-background/70 p-4 text-center text-xs text-muted-foreground">
                    စာရင်း ({mmNum(String(rawPool.length))} ခု) ကို ဖျောက်ထားပါသည်
                  </div>
                )}
              </div>
            ) : (
              /* NUMBER INPUT MODE */
              <div className="space-y-2.5 rounded-2xl border border-fuchsia-200/80 bg-fuchsia-50/30 p-3.5 dark:border-fuchsia-900/40 dark:bg-fuchsia-950/15">
                <p className="text-sm font-extrabold text-fuchsia-700 dark:text-fuchsia-300">
                  မဲနှိုက်ဂဏန်း အပိုင်းအခြား ({mmNum(String(availablePool.length))} ခု)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="draw-start" className="text-xs font-bold text-muted-foreground">
                      စတင်ဂဏန်း (မှ)
                    </Label>
                    <Input
                      id="draw-start"
                      type="text"
                      inputMode="numeric"
                      value={startNum}
                      onChange={(e) => {
                        setStartNum(e.target.value);
                        setDrawnItems([]);
                      }}
                      placeholder="1"
                      className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="draw-end" className="text-xs font-bold text-muted-foreground">
                      အဆုံးဂဏန်း (အထိ)
                    </Label>
                    <Input
                      id="draw-end"
                      type="text"
                      inputMode="numeric"
                      value={endNum}
                      onChange={(e) => {
                        setEndNum(e.target.value);
                        setDrawnItems([]);
                      }}
                      placeholder="50"
                      className="h-11 rounded-xl bg-background text-center text-base font-extrabold"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Remove Drawn Switch */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/35 px-3.5 py-3">
              <span className="text-xs font-bold leading-snug text-foreground">
                မဲနှိုက်ပြီးသော အရာများ ဖယ်ရှား (ထပ်မပေါက်စေရန်)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={removeDrawn}
                onClick={() => setRemoveDrawn((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  removeDrawn ? "bg-sky-600" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                    removeDrawn ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {/* Draw Action Button */}
            <Button
              type="button"
              onClick={handleDraw}
              disabled={isRolling}
              className="h-12 w-full gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-base font-extrabold text-white shadow-card hover:opacity-95"
            >
              <Play className="size-4 fill-current" />
              {isRolling ? "မဲနှိုက်နေပါသည်..." : "လုပ်ဆောင် (မဲနှိုက်မည်)"}
            </Button>

            {/* Winner Spotlight Box */}
            {currentDisplay !== null ? (
              <div className="rounded-2xl border-2 border-fuchsia-400/60 bg-gradient-to-br from-fuchsia-500/15 to-purple-500/15 p-5 text-center">
                <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300">
                  <Sparkles className="size-4" />
                  {isRolling ? "ရွေးချယ်နေပါသည်..." : `ပေါက်မဲ ရလဒ် (အကြိမ် ${mmNum(String(winners.length))})`}
                </p>
                <p className="mt-2 break-words text-3xl font-extrabold text-foreground">
                  {currentDisplay}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        {/* Winners History List */}
        {winners.length > 0 ? (
          <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">
                <Trophy className="size-4 text-amber-500" /> မဲပေါက်ပြီးစာရင်း ({mmNum(String(winners.length))} ဦး/ခု)
              </h3>
              <div className="flex gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs font-bold" onClick={() => void handleCopy()}>
                  <Copy className="size-3.5" /> Copy
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs font-bold" onClick={() => void handleShare()}>
                  <Share2 className="size-3.5" /> မျှဝေ
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              {winners.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-full bg-fuchsia-600/15 px-2.5 py-0.5 text-xs font-extrabold text-fuchsia-700 dark:text-fuchsia-300">
                      #{mmNum(String(w.round))}
                    </span>
                    <span className="text-sm font-extrabold text-foreground">{w.value}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">{w.drawnAt}</span>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
