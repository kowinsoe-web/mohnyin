import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Palette,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type TestMode = "menu" | "acuity" | "astigmatism" | "color";
type EyeSide = "right" | "left";
type DistanceMode = "50cm" | "1m";

type SavedEyeResult = {
  id: string;
  typeLabel: string;
  summary: string;
  createdAt: string;
};

const RESULTS_KEY = "eye-check-saved-results-v1";

const DIRECTIONS = [
  { id: "up", label: "အပေါ် ↑", angle: -90 },
  { id: "up-right", label: "အပေါ်ညာ ↗", angle: -45 },
  { id: "right", label: "ညာ →", angle: 0 },
  { id: "down-right", label: "အောက်ညာ ↘", angle: 45 },
  { id: "down", label: "အောက် ↓", angle: 90 },
  { id: "down-left", label: "အောက်ဘယ် ↙", angle: 135 },
  { id: "left", label: "ဘယ် ←", angle: 180 },
  { id: "up-left", label: "အပေါ်ဘယ် ↖", angle: -135 },
] as const;

const ACUITY_LEVELS = [
  { snellen: "20/100", basePx: 64 },
  { snellen: "20/70", basePx: 46 },
  { snellen: "20/50", basePx: 34 },
  { snellen: "20/40", basePx: 26 },
  { snellen: "20/30", basePx: 20 },
  { snellen: "20/25", basePx: 16 },
  { snellen: "20/20", basePx: 13 },
  { snellen: "20/10", basePx: 9 },
];

const COLOR_PLATES = [
  { answer: "7", fg: "#d9534f", bg: "#7cb342", seed: 11 },
  { answer: "12", fg: "#e65100", bg: "#66bb6a", seed: 23 },
  { answer: "8", fg: "#c62828", bg: "#8bc34a", seed: 37 },
  { answer: "29", fg: "#ef6c00", bg: "#4caf50", seed: 41 },
  { answer: "5", fg: "#ad1457", bg: "#81c784", seed: 53 },
  { answer: "3", fg: "#d84315", bg: "#9ccc65", seed: 67 },
  { answer: "15", fg: "#b71c1c", bg: "#7cb342", seed: 79 },
  { answer: "74", fg: "#e53935", bg: "#689f38", seed: 97 },
];

function LandoltCSvg({ sizePx, angle }: { sizePx: number; angle: number }) {
  const s = Math.max(14, sizePx);
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 100 100"
      style={{ transform: `rotate(${angle}deg)` }}
      className="mx-auto transition-transform duration-200"
      aria-label="Landolt C"
    >
      <path
        d="M 88 38 A 40 40 0 1 0 88 62"
        fill="none"
        stroke="currentColor"
        strokeWidth="16"
        strokeLinecap="butt"
      />
    </svg>
  );
}

function AstigmatismFanSvg() {
  const lines = Array.from({ length: 12 }, (_, i) => i * 15);
  return (
    <svg viewBox="0 0 240 240" className="mx-auto size-56 text-foreground" aria-label="Astigmatism Dial">
      {lines.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 120 120)`}>
          <line x1="120" y1="16" x2="120" y2="96" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="120" y1="144" x2="120" y2="224" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="120" cy="120" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
      <circle cx="120" cy="120" r="4" fill="currentColor" />
    </svg>
  );
}

function IshiharaPlateSvg({ answer, fg, bg, seed }: { answer: string; fg: string; bg: string; seed: number }) {
  const dots = useMemo(() => {
    const canvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
    const size = 220;
    let ctx: CanvasRenderingContext2D | null = null;
    if (canvas) {
      canvas.width = size;
      canvas.height = size;
      ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#000";
        ctx.font = "900 104px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(answer, size / 2, size / 2 + 6);
      }
    }
    const imgData = ctx ? ctx.getImageData(0, 0, size, size).data : null;

    let s = seed * 9973;
    const rand = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };

    const placed: { x: number; y: number; r: number; isFg: boolean; shade: number }[] = [];
    for (let attempt = 0; attempt < 2200 && placed.length < 430; attempt++) {
      const r = 3.2 + rand() * 4.2;
      const angle = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * (size / 2 - r - 4);
      const x = size / 2 + Math.cos(angle) * dist;
      const y = size / 2 + Math.sin(angle) * dist;

      let overlaps = false;
      for (const p of placed) {
        const dx = p.x - x;
        const dy = p.y - y;
        if (dx * dx + dy * dy < (p.r + r + 1.4) * (p.r + r + 1.4)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      let isFg = false;
      if (imgData) {
        const px = Math.min(size - 1, Math.max(0, Math.round(x)));
        const py = Math.min(size - 1, Math.max(0, Math.round(y)));
        isFg = imgData[(py * size + px) * 4 + 3] > 80;
      }
      placed.push({ x, y, r, isFg, shade: rand() });
    }
    return placed;
  }, [answer, seed]);

  return (
    <svg viewBox="0 0 220 220" className="mx-auto size-56" aria-label={`Color plate ${answer}`}>
      {dots.map((d, idx) => {
        const opacity = 0.72 + d.shade * 0.28;
        return (
          <circle
            key={idx}
            cx={d.x}
            cy={d.y}
            r={d.r}
            fill={d.isFg ? fg : bg}
            opacity={opacity}
          />
        );
      })}
    </svg>
  );
}

export function EyeCheckPage() {
  const goHome = useGoHome();
  const [mode, setMode] = useState<TestMode>("menu");
  const [showSaved, setShowSaved] = useState(false);
  const [savedResults, setSavedResults] = useState<SavedEyeResult[]>(() => readCache<SavedEyeResult[]>(RESULTS_KEY) ?? []);

  // 1. Visual Acuity state
  const [distance, setDistance] = useState<DistanceMode>("1m");
  const [screenInch, setScreenInch] = useState("6.5");
  const [showCalibrate, setShowCalibrate] = useState(false);
  const [acuityStarted, setAcuityStarted] = useState(false);
  const [acuityEye, setAcuityEye] = useState<EyeSide>("right");
  const [acuityLevelIdx, setAcuityLevelIdx] = useState(0);
  const [acuityDirIdx, setAcuityDirIdx] = useState(2);
  const [rightAcuity, setRightAcuity] = useState<string | null>(null);
  const [leftAcuity, setLeftAcuity] = useState<string | null>(null);

  // 2. Astigmatism state
  const [astigEye, setAstigEye] = useState<EyeSide>("right");
  const [rightAstig, setRightAstig] = useState<string | null>(null);
  const [leftAstig, setLeftAstig] = useState<string | null>(null);

  // 3. Color Vision state
  const [colorIdx, setColorIdx] = useState(0);
  const [colorScore, setColorScore] = useState(0);
  const [colorDone, setColorDone] = useState(false);

  function saveResult(typeLabel: string, summary: string) {
    const entry: SavedEyeResult = {
      id: crypto.randomUUID(),
      typeLabel,
      summary,
      createdAt: new Date().toLocaleString("my-MM"),
    };
    const next = [entry, ...savedResults].slice(0, 50);
    setSavedResults(next);
    writeCache(RESULTS_KEY, next);
  }

  function removeSaved(id: string) {
    const next = savedResults.filter((r) => r.id !== id);
    setSavedResults(next);
    writeCache(RESULTS_KEY, next);
  }

  function resetToMenu() {
    setMode("menu");
    setAcuityStarted(false);
    setAcuityEye("right");
    setAcuityLevelIdx(0);
    setRightAcuity(null);
    setLeftAcuity(null);
    setAstigEye("right");
    setRightAstig(null);
    setLeftAstig(null);
    setColorIdx(0);
    setColorScore(0);
    setColorDone(false);
  }

  function nextRandomDir(current: number) {
    const pick = Math.floor(Math.random() * DIRECTIONS.length);
    return pick === current ? (pick + 1) % DIRECTIONS.length : pick;
  }

  function startAcuity() {
    setAcuityStarted(true);
    setAcuityEye("right");
    setAcuityLevelIdx(0);
    setRightAcuity(null);
    setLeftAcuity(null);
    setAcuityDirIdx(nextRandomDir(0));
  }

  function handleAcuityAnswer(chosenDirId: string) {
    const correct = DIRECTIONS[acuityDirIdx].id === chosenDirId;
    const currentSnellen = ACUITY_LEVELS[acuityLevelIdx].snellen;

    if (correct && acuityLevelIdx < ACUITY_LEVELS.length - 1) {
      setAcuityLevelIdx((i) => i + 1);
      setAcuityDirIdx((d) => nextRandomDir(d));
      return;
    }

    const finalScore = correct ? currentSnellen : acuityLevelIdx > 0 ? ACUITY_LEVELS[acuityLevelIdx - 1].snellen : "20/100 အောက်";

    if (acuityEye === "right") {
      setRightAcuity(finalScore);
      setAcuityEye("left");
      setAcuityLevelIdx(0);
      setAcuityDirIdx((d) => nextRandomDir(d));
      toast.info("ညာမျက်စိ ပြီးပါပြီ — ယခု ညာမျက်စိကို ဖုံးအုပ်ပြီး ဘယ်မျက်စိဖြင့် ဆက်လက်စစ်ဆေးပါ။");
    } else {
      setLeftAcuity(finalScore);
      const rText = rightAcuity ?? finalScore;
      saveResult("မျက်စိတိုင်းတာခြင်း", `ညာမျက်စိ: ${rText} · ဘယ်မျက်စိ: ${finalScore}`);
      toast.success("မျက်စိတိုင်းတာခြင်း ပြီးဆုံးပါပြီ။");
    }
  }

  function handleAstigAnswer(uniform: boolean) {
    const resultText = uniform ? "ပုံမှန် (မျဉ်းအားလုံး တူညီစွာ မြင်ရသည်)" : "မျက်စိမှုန်ခြင်း လက္ခဏာ ရှိနိုင်သည်";
    if (astigEye === "right") {
      setRightAstig(resultText);
      setAstigEye("left");
      toast.info("ညာမျက်စိ ပြီးပါပြီ — ယခု ညာမျက်စိကို ဖုံးအုပ်ပြီး ဘယ်မျက်စိဖြင့် ကြည့်ပါ။");
    } else {
      setLeftAstig(resultText);
      const rText = rightAstig ?? resultText;
      saveResult("မျက်စိမှုန်ခြင်း စစ်ဆေးမှု", `ညာမျက်စိ: ${rText} · ဘယ်မျက်စိ: ${resultText}`);
      toast.success("မျက်စိမှုန်ခြင်း စစ်ဆေးမှု ပြီးဆုံးပါပြီ။");
    }
  }

  function handleColorAnswer(choice: string) {
    const isCorrect = COLOR_PLATES[colorIdx].answer === choice;
    const nextScore = isCorrect ? colorScore + 1 : colorScore;
    setColorScore(nextScore);

    if (colorIdx + 1 < COLOR_PLATES.length) {
      setColorIdx((i) => i + 1);
    } else {
      setColorDone(true);
      const status =
        nextScore >= 7
          ? "အရောင်မြင်ကွင်း ပုံမှန်ဖြစ်သည်"
          : nextScore >= 5
            ? "အရောင်ခွဲခြားမှု အနည်းငယ် အားနည်းနိုင်သည်"
            : "အရောင်မြင်ကွင်း အားနည်းချက် ရှိနိုင်သည် (ဆရာဝန်နှင့် စစ်ဆေးပါ)";
      saveResult("အရောင်မြင်ကွင်း စစ်ဆေးမှု", `ရမှတ် ${mmNum(String(nextScore))}/${mmNum(String(COLOR_PLATES.length))} — ${status}`);
    }
  }

  async function handleShare() {
    const latest = savedResults[0];
    const text = latest
      ? `👁️ အွန်လိုင်းမျက်စိစစ်ဆေးခြင်း\n${latest.typeLabel}\n${latest.summary}`
      : "👁️ အွန်လိုင်းမျက်စိစစ်ဆေးခြင်း — ဖုန်းမျက်နှာပြင်ဖြင့် မျက်စိအတိုင်းအတာ၊ မျက်စိမှုန်ခြင်းနှင့် အရောင်မြင်ကွင်းကို လွယ်ကူစွာ စစ်ဆေးပါ။";

    if (navigator.share) {
      try {
        await navigator.share({ title: "👁️ အွန်လိုင်းမျက်စိစစ်ဆေးခြင်း", text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success("စစ်ဆေးမှု အချက်အလက်ကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.info("မျှဝေရန် အဆင်သင့်ဖြစ်ပါပြီ။");
    }
  }

  const inchNum = Math.min(18, Math.max(4, Number(screenInch) || 6.5));
  const distScale = distance === "50cm" ? 0.55 : 1;
  const screenScale = inchNum / 6.5;
  const currentPx = Math.round(ACUITY_LEVELS[acuityLevelIdx].basePx * distScale * screenScale);

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Eye className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">အွန်လိုင်းမျက်စိစစ်ဆေးခြင်း</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Header Intro & Top Buttons */}
        <section className="space-y-3 text-center">
          <div className="space-y-1.5">
            <h2 className="flex items-center justify-center gap-2 text-2xl font-extrabold leading-tight text-foreground">
              <span>👁️</span> အွန်လိုင်းမျက်စိစစ်ဆေးခြင်း
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              ဖုန်း သို့မဟုတ် ကွန်ပျူတာ မျက်နှာပြင်ဖြင့် မျက်စိအတိုင်းအတာ၊ မျက်စိမှုန်ခြင်းနှင့် အရောင်မြင်ကွင်းကို လွယ်ကူစွာ စစ်ဆေးပါ
            </p>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button type="button" variant="outline" size="sm" className="gap-1.5 rounded-xl bg-card" onClick={() => void handleShare()}>
              <Share2 className="size-4" /> မျှဝေ
            </Button>
            <Button
              type="button"
              variant={showSaved ? "default" : "outline"}
              size="sm"
              className="gap-1.5 rounded-xl"
              onClick={() => setShowSaved((v) => !v)}
            >
              <Star className={`size-4 ${showSaved ? "fill-current" : ""}`} />
              နှစ်သက်ရာများ ({mmNum(String(savedResults.length))})
            </Button>
          </div>
        </section>

        {/* Saved Results Drawer */}
        {showSaved ? (
          <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-foreground">သိမ်းဆည်းထားသော စစ်ဆေးမှု ရလဒ်များ</h3>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowSaved(false)}>
                ပိတ်မည်
              </Button>
            </div>
            {savedResults.length === 0 ? (
              <p className="py-3 text-center text-xs text-muted-foreground">
                သိမ်းဆည်းထားသော စစ်ဆေးမှု မှတ်တမ်း မရှိသေးပါ။
              </p>
            ) : (
              <div className="space-y-2">
                {savedResults.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl border border-border/70 p-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-primary">{item.typeLabel}</p>
                      <p className="text-xs text-foreground">{item.summary}</p>
                      <p className="text-[10px] text-muted-foreground">{item.createdAt}</p>
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label="ဖျက်မည်" onClick={() => removeSaved(item.id)}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {/* MENU VIEW */}
        {mode === "menu" ? (
          <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <h3 className="text-base font-extrabold text-foreground">စစ်ဆေးလိုသော အမျိုးအစားကို ရွေးချယ်ပါ</h3>

            {/* 1. Visual Acuity */}
            <button
              type="button"
              onClick={() => setMode("acuity")}
              className="w-full space-y-2.5 rounded-2xl border border-border bg-background/60 p-4 text-left transition hover:border-primary"
            >
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 font-bold text-foreground shadow-sm">
                <Eye className="size-4 text-primary" /> မျက်စိတိုင်းတာခြင်း
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                C ပုံသဏ္ဌာန်၏ ကွာဟနေရာ ဦးတည်ချက်ကို ဖြေဆိုပြီး ညာမျက်စိနှင့် ဘယ်မျက်စိ၏ မျက်စိအတိုင်းအတာ ခန့်မှန်းချက်ကို တိုင်းတာသည်
              </p>
            </button>

            {/* 2. Astigmatism */}
            <button
              type="button"
              onClick={() => {
                setAstigEye("right");
                setRightAstig(null);
                setLeftAstig(null);
                setMode("astigmatism");
              }}
              className="w-full space-y-2.5 rounded-2xl border border-border bg-background/60 p-4 text-left transition hover:border-primary"
            >
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 font-bold text-foreground shadow-sm">
                <Sparkles className="size-4 text-primary" /> မျက်စိမှုန်ခြင်း စစ်ဆေးမှု
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                ပြန့်ကျဲနေသော မျဉ်းများ၏ မြင်ပုံမှ မျက်စိမှုန်ခြင်း ခံယူချက်ကို လွယ်ကူစွာ စစ်ဆေးသည်
              </p>
            </button>

            {/* 3. Color Vision */}
            <button
              type="button"
              onClick={() => {
                setColorIdx(0);
                setColorScore(0);
                setColorDone(false);
                setMode("color");
              }}
              className="w-full space-y-2.5 rounded-2xl border border-border bg-background/60 p-4 text-left transition hover:border-primary"
            >
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 font-bold text-foreground shadow-sm">
                <Palette className="size-4 text-primary" /> အရောင်မြင်ကွင်း စစ်ဆေးမှု
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                အရောင်အစက်များအတွင်း ဖုံးကွယ်ထားသော ဂဏန်းများကို ဖတ်ပြီး အရောင်ခွဲခြားနိုင်မှုကို လွယ်ကူစွာ စစ်ဆေးသည်
              </p>
            </button>

            {/* Medical Disclaimer */}
            <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
              ဤကိရိယာ၏ ရလဒ်သည် မျက်စိနှင့် မြင်ကွင်း၏ ခန့်မှန်းချက်သာ ဖြစ်ပြီး၊ ဆေးဘက်ဆိုင်ရာ ရောဂါရှာဖွေမှုကို ပြုလုပ်ခြင်း မဟုတ်ပါ။ မြင်ကွင်းနှင့် ပတ်သက်၍ စိုးရိမ်ပါက မျက်စိဆရာဝန်နှင့် တိုင်ပင်ပါ။
            </div>
          </section>
        ) : null}

        {/* 1. VISUAL ACUITY MODE */}
        {mode === "acuity" ? (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-foreground">
                {acuityStarted ? "မျက်စိတိုင်းတာခြင်း" : "တိုင်းတာမှု ပြင်ဆင်ခြင်း"}
              </h3>
              <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={resetToMenu}>
                ပထမဆုံးစာမျက်နှာသို့ ပြန်သွားပါ
              </Button>
            </div>

            {!acuityStarted ? (
              <div className="space-y-4">
                <p className="text-lg font-extrabold leading-snug text-foreground">
                  မျက်နှာပြင်မှ {distance === "1m" ? "1m (ခန့်မှန်း 40 လက်မ)" : "50cm (ခန့်မှန်း 20 လက်မ)"} အကွာသို့ ခွာပါ
                </p>

                <div className="inline-flex rounded-xl border border-border bg-muted p-1">
                  <button
                    type="button"
                    onClick={() => setDistance("50cm")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                      distance === "50cm" ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground"
                    }`}
                  >
                    50cm
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistance("1m")}
                    className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                      distance === "1m" ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground"
                    }`}
                  >
                    1m
                  </button>
                </div>

                <p className="text-xs text-muted-foreground">ဤစက်ပစ္စည်းဖြင့် 20/10 အထိ တိုင်းတာနိုင်ပါသည်</p>

                <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <span>
                    မျက်နှာပြင်အရွယ်အစား ချိန်ညှိမထားသောကြောင့် ရလဒ်တွင် အမှားအယွင်း ဖြစ်နိုင်သည်
                  </span>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="h-auto w-full whitespace-normal py-2.5 text-xs font-bold"
                  onClick={() => setShowCalibrate((v) => !v)}
                >
                  ပိုမိုတိကျစွာ တိုင်းတာရန် (မျက်နှာပြင်အရွယ်အစား ထည့်သွင်းရန်)
                </Button>

                {showCalibrate ? (
                  <div className="space-y-1.5 rounded-xl border border-border bg-muted/40 p-3">
                    <label htmlFor="screen-inch" className="text-xs font-bold text-foreground">
                      ဖုန်း / ကွန်ပျူတာ မျက်နှာပြင် အရွယ်အစား (လက်မ / Inch)
                    </label>
                    <Input
                      id="screen-inch"
                      type="number"
                      step="0.1"
                      min="4"
                      max="18"
                      value={screenInch}
                      onChange={(e) => setScreenInch(e.target.value)}
                    />
                  </div>
                ) : null}

                <Button type="button" className="min-h-11 w-full text-base font-bold" onClick={startAcuity}>
                  တိုင်းတာမှု စတင်မည်
                </Button>
              </div>
            ) : leftAcuity ? (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto size-10 text-leaf" />
                <h4 className="text-lg font-extrabold text-foreground">မျက်စိတိုင်းတာမှု ရလဒ်</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">ညာမျက်စိ</p>
                    <p className="mt-1 text-xl font-extrabold text-primary">{rightAcuity}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">ဘယ်မျက်စိ</p>
                    <p className="mt-1 text-xl font-extrabold text-primary">{leftAcuity}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={startAcuity}>
                    <RotateCcw className="size-4" /> ထပ်မံတိုင်းတာမည်
                  </Button>
                  <Button type="button" className="flex-1" onClick={resetToMenu}>
                    ပြီးပါပြီ
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  {acuityEye === "right" ? "ညာမျက်စိ တိုင်းတာနေသည်" : "ဘယ်မျက်စိ တိုင်းတာနေသည်"}
                </div>
                <p className="text-sm font-bold text-foreground">
                  {acuityEye === "right"
                    ? "ဘယ်မျက်စိကို လက်ဖြင့် ဖုံးအုပ်ပြီး ညာမျက်စိဖြင့် ကြည့်ပါ"
                    : "ညာမျက်စိကို လက်ဖြင့် ဖုံးအုပ်ပြီး ဘယ်မျက်စိဖြင့် ကြည့်ပါ"}
                </p>
                <p className="text-xs text-muted-foreground">
                  အဆင့် {mmNum(String(acuityLevelIdx + 1))} / {mmNum(String(ACUITY_LEVELS.length))} ({ACUITY_LEVELS[acuityLevelIdx].snellen}) — C ပုံသဏ္ဌာန် ပွင့်နေသော ဦးတည်ချက်ကို ရွေးပါ
                </p>

                <div className="flex min-h-48 items-center justify-center rounded-2xl border border-border bg-background p-6 text-foreground">
                  <LandoltCSvg sizePx={currentPx} angle={DIRECTIONS[acuityDirIdx].angle} />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {DIRECTIONS.map((dir) => (
                    <Button
                      key={dir.id}
                      type="button"
                      variant="outline"
                      className="h-11 font-bold"
                      onClick={() => handleAcuityAnswer(dir.id)}
                    >
                      {dir.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : null}

        {/* 2. ASTIGMATISM MODE */}
        {mode === "astigmatism" ? (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                {astigEye === "right" ? "ညာမျက်စိ တိုင်းတာနေသည်" : "ဘယ်မျက်စိ တိုင်းတာနေသည်"}
              </span>
              <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={resetToMenu}>
                ရပ်တန့်ပြီး ပထမဆုံးစာမျက်နှာသို့ ပြန်သွားပါ
              </Button>
            </div>

            {leftAstig ? (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto size-10 text-leaf" />
                <h3 className="text-lg font-extrabold text-foreground">မျက်စိမှုန်ခြင်း စစ်ဆေးမှု ရလဒ်</h3>
                <div className="space-y-2 text-left">
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-xs font-bold text-primary">ညာမျက်စိ</p>
                    <p className="text-sm text-foreground">{rightAstig}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-xs font-bold text-primary">ဘယ်မျက်စိ</p>
                    <p className="text-sm text-foreground">{leftAstig}</p>
                  </div>
                </div>
                <Button type="button" className="w-full" onClick={resetToMenu}>
                  ပထမဆုံးစာမျက်နှာသို့ ပြန်သွားပါ
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-muted-foreground">မျက်စိမှုန်ခြင်း စစ်ဆေးမှု</p>
                <h3 className="text-lg font-extrabold leading-snug text-foreground">
                  {astigEye === "right"
                    ? "ဘယ်မျက်စိကို လက်ဖြင့် ဖုံးအုပ်ပြီး ညာမျက်စိဖြင့် ကြည့်ပါ"
                    : "ညာမျက်စိကို လက်ဖြင့် ဖုံးအုပ်ပြီး ဘယ်မျက်စိဖြင့် ကြည့်ပါ"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  ပုံ၏ အလယ်ဗဟိုကို ကြည့်ပြီး ပြန့်ကျဲနေသော မျဉ်းများ မည်သို့မြင်ရသည်ကို ရွေးပါ
                </p>

                <div className="flex items-center justify-center rounded-2xl border border-border bg-background p-4">
                  <AstigmatismFanSvg />
                </div>

                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-auto min-h-12 w-full whitespace-normal py-3 text-sm font-bold"
                    onClick={() => handleAstigAnswer(true)}
                  >
                    မျဉ်းအားလုံး တူညီစွာ မှောင်မှောင်မြင်ရသည်
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-auto min-h-12 w-full whitespace-normal py-3 text-sm font-bold"
                    onClick={() => handleAstigAnswer(false)}
                  >
                    အချို့မျဉ်းများ ပိုမှောင်မှောင် မြင်ရသည်
                  </Button>
                </div>
              </div>
            )}
          </section>
        ) : null}

        {/* 3. COLOR VISION MODE */}
        {mode === "color" ? (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-foreground">
                {mmNum(String(colorIdx + 1))} / {mmNum(String(COLOR_PLATES.length))}
              </span>
              <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={resetToMenu}>
                ရပ်တန့်ပြီး ပထမဆုံးစာမျက်နှာသို့ ပြန်သွားပါ
              </Button>
            </div>

            {colorDone ? (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto size-10 text-leaf" />
                <h3 className="text-lg font-extrabold text-foreground">အရောင်မြင်ကွင်း စစ်ဆေးမှု ရလဒ်</h3>
                <p className="text-3xl font-extrabold text-primary">
                  {mmNum(String(colorScore))} / {mmNum(String(COLOR_PLATES.length))}
                </p>
                <p className="text-sm text-foreground">
                  {colorScore >= 7
                    ? "အရောင်မြင်ကွင်း ပုံမှန်ဖြစ်ပါသည်။"
                    : colorScore >= 5
                      ? "အရောင်ခွဲခြားနိုင်မှု အနည်းငယ် အားနည်းနိုင်ပါသည်။"
                      : "အရောင်မြင်ကွင်း အားနည်းချက် ရှိနိုင်ပါသည်။ မျက်စိဆရာဝန်နှင့် စစ်ဆေးပါ။"}
                </p>
                <Button type="button" className="w-full" onClick={resetToMenu}>
                  ပထမဆုံးစာမျက်နှာသို့ ပြန်သွားပါ
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="text-lg font-extrabold text-foreground">အရောင်မြင်ကွင်း စစ်ဆေးမှု</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  ပုံအတွင်းမြင်ရသော ဂဏန်းကို ရွေးပါ။ ဂဏန်းမမြင်ရပါက 'မမြင်ရပါ' ကို ရွေးပါ
                </p>

                <div className="flex items-center justify-center rounded-2xl border border-border bg-background p-4">
                  <IshiharaPlateSvg
                    answer={COLOR_PLATES[colorIdx].answer}
                    fg={COLOR_PLATES[colorIdx].fg}
                    bg={COLOR_PLATES[colorIdx].bg}
                    seed={COLOR_PLATES[colorIdx].seed}
                  />
                </div>

                {COLOR_PLATES[colorIdx].answer.length === 1 ? (
                  <div className="grid grid-cols-5 gap-2">
                    {["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                      <Button
                        key={num}
                        type="button"
                        variant="outline"
                        className="h-11 text-base font-bold"
                        onClick={() => handleColorAnswer(num)}
                      >
                        {mmNum(num)}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from(
                      new Set([
                        COLOR_PLATES[colorIdx].answer,
                        String(Number(COLOR_PLATES[colorIdx].answer) + 13),
                        String(Math.max(10, Number(COLOR_PLATES[colorIdx].answer) - 9)),
                        "42",
                      ])
                    )
                      .slice(0, 4)
                      .sort()
                      .map((num) => (
                        <Button
                          key={num}
                          type="button"
                          variant="outline"
                          className="h-11 text-base font-bold"
                          onClick={() => handleColorAnswer(num)}
                        >
                          {mmNum(num)}
                        </Button>
                      ))}
                  </div>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-11 w-full text-sm font-bold"
                  onClick={() => handleColorAnswer("none")}
                >
                  မမြင်ရပါ
                </Button>
              </div>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
