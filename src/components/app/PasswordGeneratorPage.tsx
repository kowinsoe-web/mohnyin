import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { mmNum } from "@/lib/mm";

const UPPER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER_CHARS = "abcdefghijklmnopqrstuvwxyz";
const DIGIT_CHARS = "0123456789";
const SYMBOL_CHARS = "!@#$%^&*()-_=+[]{}|;:,.<>?/~";
const AMBIGUOUS_SET = new Set(["0", "O", "1", "l", "I"]);

const QUICK_LENGTHS = [8, 12, 16, 20, 32, 64];

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseIntClean(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9]/g, "");
  return normalized ? Number(normalized) : 0;
}

function secureRandomInt(max: number): number {
  if (max <= 1) return 0;
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let val = 0;
  do {
    crypto.getRandomValues(arr);
    val = arr[0];
  } while (val >= limit);
  return val % max;
}

function shuffleChars(chars: string[]): string[] {
  const arr = [...chars];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function PasswordGeneratorPage() {
  const goHome = useGoHome();
  const [lengthInput, setLengthInput] = useState("16");
  const [countInput, setCountInput] = useState("10");

  const [includeUpper, setIncludeUpper] = useState(true);
  const [includeLower, setIncludeLower] = useState(true);
  const [includeDigits, setIncludeDigits] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(false);

  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);
  const [customExclude, setCustomExclude] = useState("");

  const [passwords, setPasswords] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  function handleReset() {
    setLengthInput("16");
    setCountInput("10");
    setIncludeUpper(true);
    setIncludeLower(true);
    setIncludeDigits(true);
    setIncludeSymbols(false);
    setExcludeAmbiguous(true);
    setCustomExclude("");
    setPasswords([]);
    setCopiedIndex(null);
    toast.info("မူလသတ်မှတ်ချက်အတိုင်း ပြန်လည်သတ်မှတ်ပြီးပါပြီ။");
  }

  function handleGenerate() {
    const rawLen = parseIntClean(lengthInput);
    const rawCount = parseIntClean(countInput);

    const length = Math.min(64, Math.max(4, rawLen || 16));
    const count = Math.min(100, Math.max(1, rawCount || 1));

    setLengthInput(String(length));
    setCountInput(String(count));

    const customExcludeSet = new Set(customExclude.split(""));
    const filterSet = (chars: string) =>
      chars
        .split("")
        .filter((ch) => (!excludeAmbiguous || !AMBIGUOUS_SET.has(ch)) && !customExcludeSet.has(ch));

    const pools: string[][] = [];
    if (includeUpper) {
      const p = filterSet(UPPER_CHARS);
      if (p.length > 0) pools.push(p);
    }
    if (includeLower) {
      const p = filterSet(LOWER_CHARS);
      if (p.length > 0) pools.push(p);
    }
    if (includeDigits) {
      const p = filterSet(DIGIT_CHARS);
      if (p.length > 0) pools.push(p);
    }
    if (includeSymbols) {
      const p = filterSet(SYMBOL_CHARS);
      if (p.length > 0) pools.push(p);
    }

    const combinedPool = pools.flat();
    if (combinedPool.length === 0) {
      toast.error("အနည်းဆုံး အက္ခရာအမျိုးအစား တစ်ခုကို ရွေးချယ်ပါ (ဖယ်ထုတ်အက္ခရာ များလွန်းနေပါသည်)။");
      return;
    }

    const generated: string[] = [];
    for (let i = 0; i < count; i++) {
      const picked: string[] = [];
      // Ensure at least 1 character from each selected character group if length permits
      for (const pool of pools) {
        if (picked.length < length) {
          picked.push(pool[secureRandomInt(pool.length)]);
        }
      }
      while (picked.length < length) {
        picked.push(combinedPool[secureRandomInt(combinedPool.length)]);
      }
      generated.push(shuffleChars(picked).join(""));
    }

    setPasswords(generated);
    setCopiedIndex(null);
    toast.success(`စကားဝှက် ${mmNum(String(generated.length))} ခု ထုတ်လုပ်ပြီးပါပြီ။`);
  }

  async function copyOne(pwd: string, idx: number) {
    try {
      await navigator.clipboard.writeText(pwd);
      setCopiedIndex(idx);
      toast.success("စကားဝှက်ကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function copyAll() {
    if (passwords.length === 0) return;
    try {
      await navigator.clipboard.writeText(passwords.join("\n"));
      toast.success(`စကားဝှက် ${mmNum(String(passwords.length))} ခုလုံးကို Copy ကူးပြီးပါပြီ။`);
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function shareAll() {
    if (passwords.length === 0) return;
    const text = passwords.join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: "🔑 ထုတ်လုပ်ထားသော စကားဝှက်များ", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await copyAll();
  }

  const currentLenNum = parseIntClean(lengthInput);

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <KeyRound className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">
            စကားဝှက်ထုတ်လုပ်ခြင်း (Password)
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Card (Matching Screenshot Design) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-slate-800 via-indigo-800 to-blue-700 px-4 py-3 text-white">
            <KeyRound className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              စကားဝှက်ထုတ်လုပ်ခြင်း (Password)
            </h2>
          </div>

          <div className="space-y-4 p-4">
            {/* Description + Reset Button */}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                လုံခြုံသော ကျပန်း password ကို ထုတ်လုပ်ပါ။
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5 rounded-full text-xs font-bold"
                onClick={handleReset}
              >
                <RotateCcw className="size-3.5" /> ပြန်လည်သတ်မှတ်ရန်
              </Button>
            </div>

            {/* Password Length (4 ~ 64) */}
            <div className="space-y-2.5 rounded-2xl border border-border bg-background p-3.5">
              <Label htmlFor="pwd-length" className="text-sm font-extrabold text-foreground">
                စကားဝှက်အရှည် (၄ ~ ၆၄ လုံး)
              </Label>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_LENGTHS.map((len) => {
                  const active = currentLenNum === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setLengthInput(String(len))}
                      className={`min-w-11 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        active
                          ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                          : "border-border bg-muted/40 text-foreground hover:bg-muted"
                      }`}
                    >
                      {len}
                    </button>
                  );
                })}
              </div>

              <Input
                id="pwd-length"
                type="text"
                inputMode="numeric"
                value={lengthInput}
                onChange={(e) => setLengthInput(e.target.value)}
                placeholder="16"
                className="h-11 rounded-xl text-center text-base font-extrabold text-blue-700 dark:text-blue-300"
              />
            </div>

            {/* Password Count (1 ~ 100) */}
            <div className="space-y-1.5">
              <Label htmlFor="pwd-count" className="text-sm font-extrabold text-foreground">
                ထုတ်လုပ်သောအရေအတွက် (၁ ~ ၁၀၀ ခု)
              </Label>
              <Input
                id="pwd-count"
                type="text"
                inputMode="numeric"
                value={countInput}
                onChange={(e) => setCountInput(e.target.value)}
                placeholder="10"
                className="h-11 rounded-xl text-base font-extrabold text-blue-700 dark:text-blue-300"
              />
            </div>

            {/* Character Set Checkboxes */}
            <div className="space-y-2 rounded-2xl border border-border bg-background p-3.5">
              <p className="text-sm font-extrabold text-foreground">
                စကားဝှက်တွင် ထည့်သွင်းမည့် အက္ခရာ
              </p>

              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-sm font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={includeUpper}
                    onChange={(e) => setIncludeUpper(e.target.checked)}
                    className="size-4 accent-blue-600"
                  />
                  <span>အင်္ဂလိပ်စာလုံးကြီး (A~Z)</span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-sm font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={includeLower}
                    onChange={(e) => setIncludeLower(e.target.checked)}
                    className="size-4 accent-blue-600"
                  />
                  <span>အင်္ဂလိပ်စာလုံးသေး (a~z)</span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-sm font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={includeDigits}
                    onChange={(e) => setIncludeDigits(e.target.checked)}
                    className="size-4 accent-blue-600"
                  />
                  <span>ဂဏန်း (0~9)</span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-sm font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={includeSymbols}
                    onChange={(e) => setIncludeSymbols(e.target.checked)}
                    className="size-4 accent-blue-600"
                  />
                  <span>သင်္ကေတများ (!@#$%^&*...)</span>
                </label>
              </div>
            </div>

            {/* Exclude Ambiguous & Custom Characters */}
            <div className="space-y-3 rounded-2xl border border-border bg-muted/35 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-extrabold leading-snug text-foreground">
                  မှားယွင်းနိုင်သော အက္ခရာများ မပါဝင်စေရန် (0, O, 1, l, I)
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={excludeAmbiguous}
                  onClick={() => setExcludeAmbiguous((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    excludeAmbiguous ? "bg-sky-600" : "bg-muted-foreground/30"
                  }`}
                >
                  <span
                    className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                      excludeAmbiguous ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1">
                <Label htmlFor="pwd-exclude" className="text-xs font-bold text-muted-foreground">
                  ဖယ်ထုတ်မည့်အက္ခရာများ
                </Label>
                <Input
                  id="pwd-exclude"
                  type="text"
                  value={customExclude}
                  onChange={(e) => setCustomExclude(e.target.value)}
                  placeholder="ဥပမာ : abc123"
                  className="h-10 rounded-xl bg-background text-sm font-bold"
                />
              </div>
            </div>

            {/* Generate Button */}
            <Button
              type="button"
              onClick={handleGenerate}
              className="h-12 w-full gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-base font-extrabold text-white shadow-card hover:opacity-95"
            >
              <Sparkles className="size-4" /> ထုတ်လုပ်
            </Button>

            {/* Local Privacy Notice */}
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/25 dark:text-emerald-200">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                စကားဝှက်ကို သင့်စက်ပစ္စည်းအတွင်း၌ပင် လုပ်ဆောင်ပြီး ဆာဗာသို့ မပို့ဆောင်၊ မသိမ်းဆည်းပါ။
              </span>
            </div>
          </div>
        </section>

        {/* Generated Passwords List */}
        {passwords.length > 0 ? (
          <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-foreground">
                ထုတ်လုပ်ပြီး စကားဝှက်များ ({mmNum(String(passwords.length))} ခု)
              </h3>
              <div className="flex gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs font-bold" onClick={() => void copyAll()}>
                  <Copy className="size-3.5" /> အားလုံး Copy
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs font-bold" onClick={() => void shareAll()}>
                  <Share2 className="size-3.5" /> မျှဝေ
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              {passwords.map((pwd, idx) => (
                <div
                  key={`${idx}-${pwd}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <span className="mr-2 text-[11px] font-bold text-muted-foreground">
                      #{mmNum(String(idx + 1))}
                    </span>
                    <code className="break-all font-mono text-sm font-bold text-foreground">
                      {pwd}
                    </code>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Copy"
                    onClick={() => void copyOne(pwd, idx)}
                  >
                    {copiedIndex === idx ? (
                      <Check className="size-4 text-emerald-600" />
                    ) : (
                      <Copy className="size-4 text-primary" />
                    )}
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
