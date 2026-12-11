import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Award, Bell, PartyPopper, RefreshCw, Search, Ticket, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchLottery, type LotteryResult } from "@/lib/lottery";
import {
  buildDisplayBlocks,
  checkTicket,
  extractLotteryStore,
  parseLottery,
  type LotteryCheck,
} from "@/lib/lottery-rules";
import { readCache, writeCache, useOnline } from "@/lib/offline";
import { useGoHome } from "@/lib/native-back";
import { mmNum, mmRelative } from "@/lib/mm";

const CACHE = "lottery-results";

export function LotteryPage() {
  const goHome = useGoHome();
  const online = useOnline();
  const [result, setResult] = useState<LotteryResult | null>(() => readCache<LotteryResult>(CACHE));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState<LotteryCheck | null>(null);
  const [selectedDrawIdx, setSelectedDrawIdx] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const fresh = await fetchLottery();
      setResult(fresh);
      writeCache(CACHE, fresh);
      setError("");
    } catch {
      setError(readCache(CACHE) ? "" : "ထီပေါက်စဉ် ရယူမရပါ။ အင်တာနက် ရှိမှ ပြန်ကြိုးစားပါ။");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const { notice, draws } = useMemo(() => extractLotteryStore(result?.content ?? ""), [result?.content]);
  const index = useMemo(() => parseLottery(result?.content ?? ""), [result?.content]);
  const hasResults = index.ticketCount > 0 || draws.some((d) => d.body.trim().length > 0);

  // Keep selectedDrawIdx within range when draws update
  const safeDrawIdx = selectedDrawIdx < draws.length ? selectedDrawIdx : 0;
  const activeDraw = draws[safeDrawIdx] ?? null;
  const activeBlocks = useMemo(
    () => (activeDraw ? buildDisplayBlocks(activeDraw.body) : []),
    [activeDraw]
  );

  useEffect(() => {
    setAnswer((prev) => (prev && query.trim() ? checkTicket(index, query) : prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  return (
    <div className="min-h-screen bg-background pb-10">
      <style>{`
        @keyframes lottery-marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-lottery-marquee {
          display: inline-block;
          white-space: nowrap;
          animation: lottery-marquee 16s linear infinite;
        }
        @keyframes lottery-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.25; }
        }
        .animate-lottery-blink {
          animation: lottery-blink 1.2s ease-in-out infinite;
        }
      `}</style>

      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Ticket className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-lg font-bold text-primary-foreground">ထီတိုက်ရန်</h1>
          <Button variant="ghost" size="icon" aria-label="အသစ်ရယူရန်" onClick={load} disabled={loading}>
            <RefreshCw className={`text-primary-foreground ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {!online ? (
          <p className="rounded-lg bg-sun/25 p-3 text-xs text-sun-foreground">
            အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားသော ထီပေါက်စဉ်ဖြင့် တိုက်ပေးနေပါသည်။
          </p>
        ) : null}

        {/* Admin ဘက်မှ သတိပေးစာ ထည့်ထားလျှင် ပြသမည့် အပိုင်း */}
        {notice && notice.text.trim() ? (
          <div className="overflow-hidden rounded-lg border border-amber-300 bg-amber-50 p-3 shadow-sm dark:border-amber-800 dark:bg-amber-950/40">
            {notice.style === "marquee" ? (
              <div className="flex items-center gap-2 overflow-hidden">
                <Bell className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="w-full overflow-hidden">
                  <p className="animate-lottery-marquee text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {notice.text}
                  </p>
                </div>
              </div>
            ) : notice.style === "blink" ? (
              <div className="flex items-start gap-2">
                <Bell className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="animate-lottery-blink text-sm font-semibold text-amber-900 dark:text-amber-200">
                  {notice.text}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <Bell className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  {notice.text}
                </p>
              </div>
            )}
          </div>
        ) : null}

        {/* ထီနံပါတ် ရိုက်ရှာရန် အပိုင်း */}
        <form
          className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            setAnswer(checkTicket(index, query));
          }}
        >
          <label htmlFor="lottery-query" className="block text-sm font-semibold text-foreground">
            ထီနံပါတ် ရိုက်ထည့်ပါ
          </label>
          <div className="flex gap-2">
            <Input
              id="lottery-query"
              className="h-12 text-lg font-bold tracking-wider"
              placeholder="ဥပမာ ထ ၆၂၁၆၆"
              maxLength={30}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAnswer(null);
              }}
            />
            <Button type="submit" className="h-12 px-4" disabled={!query.trim() || !hasResults}>
              <Search className="size-5" />ရှာမည်
            </Button>
          </div>
          {result?.updated_at && hasResults ? (
            <p className="text-xs text-muted-foreground">ထီပေါက်စဉ် ပြင်ဆင်ချိန် — {mmRelative(result.updated_at)}</p>
          ) : null}
        </form>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!hasResults && !error && !loading ? (
          <p className="rounded-lg bg-muted p-4 text-center text-sm text-muted-foreground">ထီပေါက်စဉ် မထည့်ရသေးပါ။</p>
        ) : null}

        {/* ထီတိုက် ရလဒ် ပြသရန် အပိုင်း */}
        <div aria-live="polite">
          {answer?.status === "win" ? (
            <div className="rounded-xl border-2 border-leaf bg-leaf-soft p-5 text-center shadow-card">
              <PartyPopper className="mx-auto mb-2 size-10 text-leaf" />
              <div className="space-y-1.5">
                {answer.matches.map((m, idx) => (
                  <div key={idx}>
                    {m.drawTitle ? (
                      <p className="text-xs font-bold text-primary">{m.drawTitle}</p>
                    ) : null}
                    <p className="text-lg font-bold text-foreground">လူကြီးမင်း {m.prize}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-2xl font-extrabold text-leaf">ထီပေါက်ပါသည်</p>
            </div>
          ) : null}
          {answer?.status === "lose" ? (
            <div className="rounded-xl border-2 border-border bg-muted p-5 text-center shadow-card">
              <XCircle className="mx-auto mb-2 size-10 text-muted-foreground" />
              <p className="text-2xl font-bold text-foreground">ထီမပေါက်ပါ</p>
              {answer.missingLetter ? (
                <p className="mt-2 text-xs text-muted-foreground">ထီအက္ခရာ (ဥပမာ ထ) ပါ ထည့်ရိုက်ပြီး ပြန်ရှာကြည့်ပါ။</p>
              ) : null}
            </div>
          ) : null}
          {answer?.status === "invalid" ? (
            <p role="alert" className="rounded-lg bg-sun/25 p-3 text-center text-sm text-sun-foreground">
              ထီအက္ခရာနှင့် ဂဏန်း မှန်ကန်စွာ ရိုက်ပါ (ဥပမာ ထ ၆၂၁၆၆)။
            </p>
          ) : null}
        </div>

        {/* အကြိမ်ရေခွဲ ရွေးချယ်ရန်နှင့် ထီပေါက်စဉ် စာရင်းအပြည့်အစုံ ပြသမည့် အပိုင်း */}
        {draws.length > 0 && activeDraw ? (
          <section className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
            {/* အကြိမ်ရေ ၁ ခုထက်ပိုပါက အကြိမ်ရေခွဲ ရွေးချယ်ရန် ခလုတ်များ ပြသမည် */}
            {draws.length > 1 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground">အကြိမ်ရေ ရွေးချယ်ကြည့်ရှုရန် -</p>
                <div className="flex flex-wrap gap-2">
                  {draws.map((d, idx) => (
                    <Button
                      key={d.id}
                      type="button"
                      size="sm"
                      variant={idx === safeDrawIdx ? "default" : "outline"}
                      onClick={() => setSelectedDrawIdx(idx)}
                    >
                      {d.title.trim() || `အကြိမ်ရေ (${mmNum(idx + 1)})`}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* ရွေးထားသော အကြိမ်ရေ ခေါင်းစဉ် */}
            <div className="border-b border-border pb-2.5">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-primary">
                <Award className="size-5 shrink-0" />
                <span>{activeDraw.title.trim() || "ထီပေါက်စဉ် စာရင်းအပြည့်အစုံ"}</span>
              </h2>
            </div>

            {/* ဆုကြေးခေါင်းစဉ်များနှင့် ထီနံပါတ်များ အားလုံး အပြည့်အစုံ */}
            <div className="space-y-3">
              {activeBlocks.map((block, idx) =>
                block.type === "system" ? (
                  <div
                    key={`sys-${idx}`}
                    className="rounded-lg bg-primary/10 px-3 py-2 text-center text-sm font-extrabold text-primary"
                  >
                    {block.text}
                  </div>
                ) : (
                  <div key={`prize-${idx}`} className="rounded-lg border border-border/70 bg-muted/40 p-3">
                    <p className="mb-2 text-sm font-bold text-foreground">{block.text}</p>
                    {block.tickets.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {block.tickets.map((t, tIdx) => (
                          <span
                            key={`${t}-${tIdx}`}
                            className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-foreground shadow-2xs"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )
              )}
            </div>
          </section>
        ) : null}

        <Button variant="outline" className="min-h-11 w-full" onClick={goHome}>
          <ArrowLeft className="size-4" />ပင်မစာမျက်နှာသို့ ပြန်သွားမည်
        </Button>
      </main>
    </div>
  );
}
