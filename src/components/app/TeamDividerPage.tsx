import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Copy,
  Crown,
  FlaskConical,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type SplitMode = "by_teams" | "by_members";

type TeamResult = {
  teamIndex: number;
  teamName: string;
  leaders: string[];
  members: string[];
};

type SavedTeamSplit = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

const HISTORY_KEY = "team-divider-history-v1";
const MAX_MEMBERS = 100;

const SAMPLE_NAMES = [
  "အောင်အောင်",
  "မောင်မောင်",
  "စုစု",
  "မေမေ",
  "ကိုကို",
  "သီရိ",
  "ကျော်ကျော်",
  "နန္ဒာ",
  "မင်းမင်း",
  "ဖြူဖြူ",
  "ဇော်ဇော်",
  "ခင်ခင်",
].join("\n");

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseIntClean(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9]/g, "");
  return normalized ? Number(normalized) : 0;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function TeamDividerPage() {
  const goHome = useGoHome();
  const [membersText, setMembersText] = useState("");
  const [splitMode, setSplitMode] = useState<SplitMode>("by_teams");
  const [countInput, setCountInput] = useState("2");
  const [pickLeaders, setPickLeaders] = useState(true);
  const [leadersPerTeamInput, setLeadersPerTeamInput] = useState("1");
  const [teams, setTeams] = useState<TeamResult[]>([]);

  const [history, setHistory] = useState<SavedTeamSplit[]>(
    () => readCache<SavedTeamSplit[]>(HISTORY_KEY) ?? []
  );

  const parsedMembers = useMemo(() => {
    return membersText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, MAX_MEMBERS);
  }, [membersText]);

  function handleFillSample() {
    setMembersText(SAMPLE_NAMES);
    setSplitMode("by_teams");
    setCountInput("3");
    setPickLeaders(true);
    setLeadersPerTeamInput("1");
    setTeams([]);
    toast.info("နမူနာ အဖွဲ့ဝင် ၁၂ ဦး ထည့်သွင်းပြီးပါပြီ။");
  }

  function handleResetAll() {
    setMembersText("");
    setSplitMode("by_teams");
    setCountInput("2");
    setPickLeaders(true);
    setLeadersPerTeamInput("1");
    setTeams([]);
    toast.info("အားလုံး ပြန်လည်သတ်မှတ်ပြီးပါပြီ။");
  }

  function handleDivideTeams() {
    if (parsedMembers.length < 2) {
      toast.info("အနည်းဆုံး အဖွဲ့ဝင် ၂ ဦး ထည့်သွင်းပါ။");
      return;
    }

    const numVal = parseIntClean(countInput);
    if (numVal < 1) {
      toast.info(
        splitMode === "by_teams"
          ? "အဖွဲ့အရေအတွက် (သင်း) ထည့်သွင်းပါ။"
          : "တစ်အသင်း အဖွဲ့ဝင် အရေအတွက် ထည့်သွင်းပါ။"
      );
      return;
    }

    const shuffled = shuffleArray(parsedMembers);
    const numTeams =
      splitMode === "by_teams"
        ? Math.min(numVal, shuffled.length)
        : Math.max(1, Math.ceil(shuffled.length / numVal));

    const buckets: string[][] = Array.from({ length: numTeams }, () => []);
    shuffled.forEach((person, idx) => {
      buckets[idx % numTeams].push(person);
    });

    const leaderQuota = pickLeaders ? Math.max(1, parseIntClean(leadersPerTeamInput)) : 0;

    const results: TeamResult[] = buckets.map((bucket, idx) => {
      const shuffledBucket = shuffleArray(bucket);
      const actualLeadersCount = Math.min(leaderQuota, shuffledBucket.length);
      const leaders = shuffledBucket.slice(0, actualLeadersCount);
      return {
        teamIndex: idx + 1,
        teamName: `အဖွဲ့ (${mmNum(String(idx + 1))})`,
        leaders,
        members: bucket,
      };
    });

    setTeams(results);
    toast.success(`အဖွဲ့ ${mmNum(String(results.length))} သင်း ခွဲခြားပြီးပါပြီ။`);
  }

  function buildSummaryText() {
    if (teams.length === 0) return "";
    const lines = [
      `👥 အဖွဲ့ခွဲခြားခြင်း နှင့် ဦးဆောင်သူရွေးချယ်ခြင်း (${teams.length} သင်း · စုစုပေါင်း ${parsedMembers.length} ဦး)`,
      "",
    ];
    for (const t of teams) {
      lines.push(`【 ${t.teamName} — ${t.members.length} ဦး 】`);
      if (t.leaders.length > 0) {
        lines.push(`👑 ဦးဆောင်သူ/ကိုယ်စားလှယ်: ${t.leaders.join("၊ ")}`);
      }
      t.members.forEach((m, idx) => {
        const isLeader = t.leaders.includes(m);
        lines.push(`  ${idx + 1}. ${m}${isLeader ? " (👑 ဦးဆောင်သူ)" : ""}`);
      });
      lines.push("");
    }
    return lines.join("\n").trim();
  }

  async function handleCopy() {
    const text = buildSummaryText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("အဖွဲ့ခွဲခြားမှု ရလဒ်ကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShare() {
    const text = buildSummaryText();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: "👥 အဖွဲ့ခွဲခြားခြင်း နှင့် ဦးဆောင်သူရွေးချယ်ခြင်း", text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  }

  function handleSaveHistory() {
    if (teams.length === 0) return;
    const title = `စုစုပေါင်း ${parsedMembers.length} ဦး → ${teams.length} သင်း`;
    const summary = teams
      .map((t) => `${t.teamName}${t.leaders.length > 0 ? ` (👑 ${t.leaders.join(", ")})` : ""}`)
      .join(" · ");

    const next: SavedTeamSplit[] = [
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
          <Users className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">
            အဖွဲ့ခွဲခြားခြင်း နှင့် ဦးဆောင်သူရွေးချယ်ခြင်း
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Main Card (Matching Screenshot Design) */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-white">
            <Users className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold leading-snug">
              အဖွဲ့ခွဲခြားခြင်း နှင့် ဦးဆောင်သူရွေးချယ်ခြင်း
            </h2>
          </div>

          <div className="space-y-4 p-4">
            {/* Description + Sample & Reset Buttons */}
            <div className="space-y-2.5">
              <p className="text-xs leading-relaxed text-muted-foreground">
                ကျပန်း အသင်းခွဲကာ အစီအစဉ် တာဝန်ခံ / ကိုယ်စားလှယ်ကို ရွေးချယ်ပေးပါသည်။
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 rounded-full text-xs font-bold"
                  onClick={handleFillSample}
                >
                  <FlaskConical className="size-3.5" /> နမူနာ
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 rounded-full text-xs font-bold"
                  onClick={handleResetAll}
                >
                  <RotateCcw className="size-3.5" /> ပြန်လည်သတ်မှတ်ရန်
                </Button>
              </div>
            </div>

            {/* Members Input Box */}
            <div className="space-y-2 rounded-2xl border border-blue-200/80 bg-blue-50/30 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/15">
              <Label htmlFor="team-members" className="text-sm font-extrabold text-foreground">
                အဖွဲ့ဝင်အမည် ({mmNum(String(parsedMembers.length))} / {mmNum(String(MAX_MEMBERS))} ဦး)
              </Label>
              <Textarea
                id="team-members"
                value={membersText}
                onChange={(e) => setMembersText(e.target.value)}
                rows={5}
                placeholder="အဖွဲ့ဝင်အမည်များကို ဤနေရာတွင် ထည့်သွင်းပါ။ (ကြောင်းကူးဖြင့် ခွဲထားပြီး အများဆုံး ၁၀၀ ဦးထိ)"
                className="rounded-xl bg-background text-sm leading-relaxed"
              />
            </div>

            {/* Split Method Selection */}
            <div className="space-y-3 rounded-2xl border border-border bg-background p-3.5">
              <p className="text-sm font-extrabold text-foreground">ခွဲနည်း ရွေးချယ်ရန်</p>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSplitMode("by_teams")}
                  className={`min-h-16 rounded-2xl border px-3 py-2.5 text-center text-sm font-extrabold leading-snug transition ${
                    splitMode === "by_teams"
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-border bg-card text-foreground"
                  }`}
                >
                  အသင်း
                  <br />
                  အရေအတွက်
                </button>

                <button
                  type="button"
                  onClick={() => setSplitMode("by_members")}
                  className={`min-h-16 rounded-2xl border px-3 py-2.5 text-center text-xs font-extrabold leading-snug transition ${
                    splitMode === "by_members"
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-border bg-card text-foreground"
                  }`}
                >
                  တစ်အသင်းအဖွဲ့ဝင်
                  <br />
                  အရေအတွက်
                </button>
              </div>

              <div className="space-y-1">
                <Label htmlFor="team-count-val" className="text-xs font-bold text-foreground">
                  {splitMode === "by_teams"
                    ? "အဖွဲ့အရေအတွက် (သင်း)"
                    : "တစ်သင်းလျှင် အဖွဲ့ဝင် အရေအတွက် (ဦး)"}
                </Label>
                <Input
                  id="team-count-val"
                  type="text"
                  inputMode="numeric"
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  placeholder="2"
                  className="h-11 rounded-xl text-base font-extrabold"
                />
              </div>
            </div>

            {/* Leader / Representative Toggle & Count */}
            <div className="space-y-3 rounded-2xl border border-border bg-muted/35 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-extrabold leading-snug text-foreground">
                  အဖွဲ့တိုင်း၏ ဦးဆောင်သူ / ကိုယ်စားလှယ် ရွေးချယ်မည်
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pickLeaders}
                  onClick={() => setPickLeaders((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    pickLeaders ? "bg-sky-600" : "bg-muted-foreground/30"
                  }`}
                >
                  <span
                    className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                      pickLeaders ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {pickLeaders ? (
                <div className="space-y-1">
                  <Label htmlFor="leaders-per-team" className="text-xs font-bold text-muted-foreground">
                    အစီအစဉ်တာဝန်ခံ / ကိုယ်စားလှယ် အရေအတွက် (တစ်သင်းလျှင်)
                  </Label>
                  <Input
                    id="leaders-per-team"
                    type="text"
                    inputMode="numeric"
                    value={leadersPerTeamInput}
                    onChange={(e) => setLeadersPerTeamInput(e.target.value)}
                    placeholder="1"
                    className="h-11 rounded-xl bg-background text-base font-extrabold"
                  />
                </div>
              ) : null}
            </div>

            {/* Execute Button */}
            <Button
              type="button"
              onClick={handleDivideTeams}
              className="h-12 w-full gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-base font-extrabold text-white shadow-card hover:opacity-95"
            >
              <Play className="size-4 fill-current" /> လုပ်ဆောင် (အဖွဲ့ခွဲမည်)
            </Button>

            {/* Result Area */}
            {teams.length === 0 ? (
              <div className="rounded-2xl border border-border bg-muted/40 p-5 text-center text-sm leading-relaxed text-muted-foreground">
                အဖွဲ့ဝင်အမည်များ ထည့်သွင်းပြီး “လုပ်ဆောင်” ကို နှိပ်ပါက အဖွဲ့ခွဲခြားမှု ရလဒ်ကို ဤနေရာတွင် ပြသပါမည်။
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                {teams.map((team) => (
                  <div
                    key={team.teamIndex}
                    className="overflow-hidden rounded-2xl border border-blue-200 bg-background shadow-sm dark:border-blue-900/50"
                  >
                    <div className="flex items-center justify-between bg-blue-600 px-3.5 py-2 text-sm font-extrabold text-white">
                      <span>{team.teamName}</span>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs">
                        {mmNum(String(team.members.length))} ဦး
                      </span>
                    </div>

                    <div className="space-y-2 p-3.5">
                      {team.leaders.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-300/70 bg-amber-50/80 px-3 py-2 text-xs font-extrabold text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
                          <Crown className="size-4 shrink-0 text-amber-500" />
                          <span>ဦးဆောင်သူ / ကိုယ်စားလှယ်:</span>
                          <span className="text-foreground">{team.leaders.join("၊ ")}</span>
                        </div>
                      ) : null}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {team.members.map((member, idx) => {
                          const isLeader = team.leaders.includes(member);
                          return (
                            <span
                              key={`${member}-${idx}`}
                              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                                isLeader
                                  ? "border-amber-400 bg-amber-500/15 text-amber-950 dark:text-amber-200"
                                  : "border-border bg-card text-foreground"
                              }`}
                            >
                              {isLeader ? <Crown className="size-3 text-amber-500" /> : null}
                              {mmNum(String(idx + 1))}. {member}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}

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
              သိမ်းဆည်းထားသော အဖွဲ့ခွဲမှတ်တမ်း ({mmNum(String(history.length))})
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
