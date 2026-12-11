import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Bell, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { deleteLottery, fetchLottery, saveLottery } from "@/lib/lottery";
import {
  checkTicket,
  extractLotteryStore,
  LOTTERY_MAX_CHARS,
  LOTTERY_NOTICE_MAX_CHARS,
  LOTTERY_TITLE_MAX_CHARS,
  packLotteryStore,
  parseLottery,
  type LotteryDraw,
  type NoticeStyle,
} from "@/lib/lottery-rules";
import { Input } from "@/components/ui/input";
import { mmNum } from "@/lib/mm";

export function LotteryPanel() {
  const [savedRaw, setSavedRaw] = useState("");
  const [draws, setDraws] = useState<LotteryDraw[]>([{ id: "draw-0", title: "", body: "" }]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [noticeText, setNoticeText] = useState("");
  const [noticeStyle, setNoticeStyle] = useState<NoticeStyle>("marquee");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [trial, setTrial] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetchLottery();
      setSavedRaw(r.content);
      const { notice, draws: loadedDraws } = extractLotteryStore(r.content);
      setDraws(loadedDraws.length > 0 ? loadedDraws : [{ id: "draw-0", title: "", body: "" }]);
      setActiveIdx(0);
      setNoticeText(notice?.text ?? "");
      setNoticeStyle(notice?.style ?? "marquee");
      setError("");
    } catch {
      setError("ထီပေါက်စဉ် ရယူမရပါ။");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const currentDraw = draws[activeIdx] ?? { id: "draw-0", title: "", body: "" };

  const updateCurrentDraw = (patch: Partial<LotteryDraw>) => {
    setDraws((prev) =>
      prev.map((d, idx) => (idx === activeIdx ? { ...d, ...patch } : d))
    );
  };

  const handleAddDraw = () => {
    const newDraw: LotteryDraw = {
      id: `draw-${Date.now()}`,
      title: "",
      body: "",
    };
    setDraws((prev) => [newDraw, ...prev]);
    setActiveIdx(0);
  };

  const handleDeleteCurrentDraw = () => {
    if (draws.length <= 1) {
      updateCurrentDraw({ title: "", body: "" });
      return;
    }
    if (!confirm(`"${currentDraw.title || "ဤအကြိမ်ရေ"}" ကို ဖျက်ပစ်မလား။`)) return;
    const nextDraws = draws.filter((_, idx) => idx !== activeIdx);
    setDraws(nextDraws);
    setActiveIdx(0);
    const nextPacked = packLotteryStore(
      noticeText.trim() ? { text: noticeText, style: noticeStyle } : null,
      nextDraws
    );
    void run(() => saveLottery(nextPacked), "ရွေးထားသော အကြိမ်ရေကို ဖျက်ပြီးပါပြီ။");
  };

  const singleIndex = useMemo(
    () => parseLottery(currentDraw.body, currentDraw.title),
    [currentDraw.body, currentDraw.title]
  );
  const allIndex = useMemo(() => {
    const packed = packLotteryStore(null, draws);
    return parseLottery(packed);
  }, [draws]);

  const chars = Array.from(currentDraw.body).length;
  const noticeChars = Array.from(noticeText).length;
  const trialAnswer = trial.trim() ? checkTicket(allIndex, trial) : null;

  const packedCurrent = useMemo(
    () =>
      packLotteryStore(
        noticeText.trim() ? { text: noticeText, style: noticeStyle } : null,
        draws
      ),
    [noticeText, noticeStyle, draws]
  );

  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      await load();
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "မသိမ်းနိုင်ပါ။");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-lg font-bold text-primary">ထီတိုက်ရန်</h2>
        <Button size="icon" variant="outline" aria-label="အသစ်ရယူရန်" onClick={load} disabled={busy}>
          <RefreshCw className="size-4" />
        </Button>
      </div>

      {/* သတိပေးစာ စီမံခန့်ခွဲရန် အပိုင်း */}
      <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50/60 p-3 dark:border-amber-800 dark:bg-amber-950/30">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-sm font-bold text-amber-800 dark:text-amber-300">
            <Bell className="size-4" /> ထီဆိုင်ရာ သတိပေးစာ
          </p>
          <span className="text-xs text-muted-foreground">
            {mmNum(noticeChars)} / {mmNum(LOTTERY_NOTICE_MAX_CHARS)}
          </span>
        </div>

        <Textarea
          aria-label="ထီသတိပေးစာ"
          className="min-h-20 bg-background text-sm"
          maxLength={LOTTERY_NOTICE_MAX_CHARS}
          placeholder="ဥပမာ - ဆုမဲများကို သတ်မှတ်ရက်အတွင်း ထုတ်ယူပါရန်..."
          value={noticeText}
          onChange={(e) => setNoticeText(e.target.value)}
        />

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">ပြသမည့် ပုံစံ ရွေးချယ်ပါ -</p>
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              size="sm"
              variant={noticeStyle === "marquee" ? "default" : "outline"}
              onClick={() => setNoticeStyle("marquee")}
            >
              စာတန်းပြေးပြ
            </Button>
            <Button
              type="button"
              size="sm"
              variant={noticeStyle === "normal" ? "default" : "outline"}
              onClick={() => setNoticeStyle("normal")}
            >
              ရိုးရိုးပြ
            </Button>
            <Button
              type="button"
              size="sm"
              variant={noticeStyle === "blink" ? "default" : "outline"}
              onClick={() => setNoticeStyle("blink")}
            >
              မှိတ်တုတ်ပြ
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            className="flex-1"
            disabled={busy || packedCurrent === savedRaw}
            onClick={() => run(() => saveLottery(packedCurrent), "သတိပေးစာ သိမ်းပြီးပါပြီ။")}
          >
            <Save className="size-3.5" /> သတိပေးစာ သိမ်းမည်
          </Button>
          {noticeText.trim() ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (!confirm("သတိပေးစာကို ဖျက်ပစ်မလား။")) return;
                const withoutNotice = packLotteryStore(null, draws);
                setNoticeText("");
                void run(() => saveLottery(withoutNotice), "သတိပေးစာ ဖျက်ပြီးပါပြီ။");
              }}
            >
              <Trash2 className="size-3.5" /> ဖျက်မည်
            </Button>
          ) : null}
        </div>
      </div>

      {/* အကြိမ်ရေခွဲ ရွေးချယ်ရန်နှင့် အသစ်ထပ်တင်ရန် အပိုင်း */}
      <div className="space-y-3 rounded-lg border border-border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-bold text-primary">
            <Award className="size-4" /> အကြိမ်ရေ အလိုက် ထီပေါက်စဉ်များ
          </p>
          <Button type="button" size="sm" variant="outline" onClick={handleAddDraw} disabled={busy}>
            <Plus className="size-4" /> အကြိမ်ရေအသစ် ထပ်တင်မည်
          </Button>
        </div>

        {/* တင်ထားသော အကြိမ်ရေ ခလုတ်များ */}
        <div className="flex flex-wrap gap-1.5">
          {draws.map((d, idx) => (
            <Button
              key={d.id}
              type="button"
              size="sm"
              variant={idx === activeIdx ? "default" : "secondary"}
              onClick={() => setActiveIdx(idx)}
            >
              {d.title.trim() || `အကြိမ်ရေ (${mmNum(idx + 1)})`}
            </Button>
          ))}
        </div>

        <div className="space-y-1.5 pt-1">
          <label htmlFor="lottery-draw-title" className="block text-xs font-semibold text-foreground">
            ထီအကြိမ်ရေ ခေါင်းစဉ်
          </label>
          <Input
            id="lottery-draw-title"
            maxLength={LOTTERY_TITLE_MAX_CHARS}
            placeholder="ဥပမာ - (၈၃) ကြိမ်မြောက် အောင်ဘာလေထီပေါက်စဉ်"
            value={currentDraw.title}
            onChange={(e) => updateCurrentDraw({ title: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lottery-body" className="block text-xs font-semibold text-foreground">
            ဆုကြေးနှင့် ထီပေါက်စဉ် နံပါတ်များ
          </label>
          <Textarea
            id="lottery-body"
            aria-label="ထီပေါက်စဉ်"
            className="min-h-72 font-mono text-base"
            maxLength={LOTTERY_MAX_CHARS}
            placeholder={"(ဂဏန်း ၅ လုံး ထီစနစ် - ၅၀ ကြိမ်မြောက်)\n\nဆတိုးထီဆုကြီး စနစ် - ကျပ်သိန်း ၁၅၀၀\n· ထ - ၆၂၁၆၆"}
            value={currentDraw.body}
            onChange={(e) => updateCurrentDraw({ body: e.target.value })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            ဆု {mmNum(singleIndex.prizeCount)} မျိုး · ထီနံပါတ် {mmNum(singleIndex.ticketCount)} ခု
          </span>
          <span className={chars >= LOTTERY_MAX_CHARS ? "font-semibold text-destructive" : ""}>
            စာလုံးရေ {mmNum(chars)} / {mmNum(LOTTERY_MAX_CHARS)}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            className="min-h-11 flex-1"
            disabled={busy || packedCurrent === savedRaw}
            onClick={() => run(() => saveLottery(packedCurrent), "သိမ်းပြီးပါပြီ။")}
          >
            <Save className="size-4" /> သိမ်းမည်
          </Button>
          {draws.length > 1 ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 text-destructive hover:text-destructive"
              disabled={busy}
              onClick={handleDeleteCurrentDraw}
            >
              <Trash2 className="size-4" /> ဒီအကြိမ်ဖျက်မည်
            </Button>
          ) : null}
          <Button
            variant="destructive"
            className="min-h-11"
            disabled={busy || !savedRaw}
            onClick={() => {
              if (!confirm("ထီပေါက်စဉ် အကြိမ်ရေ အားလုံးကို ဖျက်မလား။")) return;
              void run(deleteLottery, "အားလုံးဖျက်ပြီးပါပြီ။");
            }}
          >
            <Trash2 className="size-4" /> အားလုံးဖျက်မည်
          </Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {/* စမ်းတိုက်ကြည့်ရန် အပိုင်း */}
      <div className="space-y-2 rounded-lg border border-border bg-card p-3">
        <p className="text-sm font-semibold text-foreground">စမ်းတိုက်ကြည့်ရန် (တင်ထားသမျှ အကြိမ်ရေ အားလုံးထဲမှ ရှာပေးမည်)</p>
        <Input aria-label="စမ်းတိုက်ရန် ထီနံပါတ်" placeholder="ဥပမာ ထ ၆၂၁၆၆" value={trial} onChange={(e) => setTrial(e.target.value)} />
        {trialAnswer?.status === "win" ? (
          <div className="space-y-1">
            {trialAnswer.matches.map((m, idx) => (
              <p key={idx} className="text-sm font-bold text-leaf">
                {m.drawTitle ? `[${m.drawTitle}] ` : ""}လူကြီးမင်း {m.prize} ထီပေါက်ပါသည်
              </p>
            ))}
          </div>
        ) : trialAnswer?.status === "lose" ? (
          <p className="text-sm font-bold text-muted-foreground">ထီမပေါက်ပါ</p>
        ) : trialAnswer ? (
          <p className="text-xs text-muted-foreground">ထီအက္ခရာနှင့် ဂဏန်း မှန်ကန်စွာ ရိုက်ပါ။</p>
        ) : null}
      </div>
    </div>
  );
}
