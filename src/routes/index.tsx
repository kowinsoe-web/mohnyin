import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  RefreshCw,
  Wifi,
  WifiOff,
  ShoppingBag,
  Megaphone,
  Phone,
  Ticket,
  Bot,
  TrainFront,
  Bus,
  NotebookPen,
  Globe,
  Blocks,
  Trees,
  LandPlot,
  Coins,
  Zap,
  Fuel,
  Cake,
  Navigation,
  Percent,
  Dices,
  Users,
  KeyRound,
  Truck,
  Star,
  Rocket,
  Scale,
  Flame,
  Laptop,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchAppBundle,
  bumpViewers,
  fetchViewerCount,
  subscribeNotifications,
  type AppBundle,
} from "@/lib/data";
import { listOutbox } from "@/lib/outbox";
import { useCached, useOnline, useHydrated, readCache, writeCache } from "@/lib/offline";
import { useVersionCheck } from "@/lib/version";
import { mmNum } from "@/lib/mm";
import { Splash } from "@/components/app/Splash";
import { MarqueeBar } from "@/components/app/MarqueeBar";
import { ScheduleSection } from "@/components/app/ScheduleSection";
import { LiveBoard } from "@/components/app/LiveBoard";
import { NotificationsBell } from "@/components/app/NotificationsSection";
import { orderedSections } from "@/lib/section-rules";
import { AudioSection } from "@/components/app/AudioSection";
import { Button } from "@/components/ui/button";
import { RouteNewsSection } from "@/components/app/RouteNewsSection";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "မိုးညှင်း ရထားခရီးစဉ် | အချိန်ဇယားနှင့် လက်မှတ်ခ" },
      {
        name: "description",
        content:
          "မိုးညှင်း ရထားအချိန်ဇယား၊ လက်မှတ်ခ၊ DEMU နှင့် အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား။",
      },
      { property: "og:title", content: "မိုးညှင်း ရထားခရီးစဉ် | အချိန်ဇယားနှင့် လက်မှတ်ခ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "မိုးညှင်း ရထားအချိန်ဇယား၊ လက်မှတ်ခ၊ DEMU နှင့် အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား။",
      },
    ],
  }),
  component: Home,
});

type AppRoutePath =
  | "/demu"
  | "/bus"
  | "/travel"
  | "/public-voice"
  | "/shopping"
  | "/phones"
  | "/lottery"
  | "/ask-ai"
  | "/calculations"
  | "/world-clock"
  | "/eye-check"
  | "/brick-calculator"
  | "/wood-calculator"
  | "/land-calculator"
  | "/gold-calculator"
  | "/electricity-calculator"
  | "/fuel-calculator"
  | "/age-calculator"
  | "/trip-calculator"
  | "/interest-calculator"
  | "/lucky-draw"
  | "/team-divider"
  | "/password-generator"
  | "/driver-ledger"
  | "/law-sections"
  | "/pc-guide"
  | "/mobile-operators";

type GridNavItem = {
  key: string;
  to: AppRoutePath;
  label: string;
  icon: LucideIcon;
  gradient: string;
};

const SECTION_LINKS: Record<
  string,
  {
    to: AppRoutePath;
    icon: LucideIcon;
    gradient: string;
    shortLabel?: string;
  }
> = {
  demu: {
    to: "/demu",
    icon: TrainFront,
    gradient: "bg-gradient-to-br from-sky-600 to-cyan-500 text-white",
    shortLabel: "DEMU ရထား",
  },
  bus: {
    to: "/bus",
    icon: Bus,
    gradient: "bg-gradient-to-br from-blue-600 to-indigo-500 text-white",
    shortLabel: "အဝေးပြေးကား",
  },
  voice: {
    to: "/public-voice",
    icon: Megaphone,
    gradient: "bg-gradient-to-br from-orange-600 to-amber-500 text-white",
    shortLabel: "ပြည်သူ့အသံ",
  },
  shopping: {
    to: "/shopping",
    icon: ShoppingBag,
    gradient: "bg-gradient-to-br from-pink-600 to-rose-500 text-white",
    shortLabel: "ဈေးရောင်း / ဝယ်",
  },
  phones: {
    to: "/phones",
    icon: Phone,
    gradient: "bg-gradient-to-br from-teal-600 to-emerald-500 text-white",
    shortLabel: "ဖုန်းနံပါတ်များ",
  },
  mobile_operators: {
    to: "/mobile-operators",
    icon: Smartphone,
    gradient: "bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white",
    shortLabel: "Mobile အော်ပရေတာများ",
  },
  lottery: {
    to: "/lottery",
    icon: Ticket,
    gradient: "bg-gradient-to-br from-amber-500 to-yellow-500 text-white",
    shortLabel: "ထီတိုက်ရန်",
  },
  ask_ai: {
    to: "/ask-ai",
    icon: Bot,
    gradient: "bg-gradient-to-br from-indigo-600 to-purple-500 text-white",
    shortLabel: "AI နဲ့အတူရှာပါ",
  },
  driver_ledger: {
    to: "/driver-ledger",
    icon: Truck,
    gradient: "bg-gradient-to-br from-sky-700 to-blue-600 text-white",
    shortLabel: "ကားဆရာမှတ်တမ်း",
  },
  calculations: {
    to: "/calculations",
    icon: NotebookPen,
    gradient: "bg-gradient-to-br from-slate-800 to-slate-700 text-white",
    shortLabel: "နေ့စဉ်အသုံးစရိတ်",
  },
  law_sections: {
    to: "/law-sections",
    icon: Scale,
    gradient: "bg-gradient-to-br from-amber-700 to-orange-600 text-white",
    shortLabel: "ဥပဒေရေးရာ",
  },
  pc_guide: {
    to: "/pc-guide",
    icon: Laptop,
    gradient: "bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white",
    shortLabel: "ကွန်ပျူတာ အသုံးပြုနည်း",
  },
  world_clock: {
    to: "/world-clock",
    icon: Globe,
    gradient: "bg-gradient-to-br from-cyan-600 to-sky-500 text-white",
    shortLabel: "ကမ္ဘာ့နာရီ",
  },
  eye_check: {
    to: "/eye-check",
    icon: Eye,
    gradient: "bg-gradient-to-br from-blue-600 to-cyan-500 text-white",
    shortLabel: "မျက်စိစစ်ဆေးရန်",
  },
  brick_calculator: {
    to: "/brick-calculator",
    icon: Blocks,
    gradient: "bg-gradient-to-br from-red-600 to-orange-500 text-white",
    shortLabel: "အုတ်နံရံတွက်နည်း",
  },
  wood_calculator: {
    to: "/wood-calculator",
    icon: Trees,
    gradient: "bg-gradient-to-br from-amber-700 to-yellow-600 text-white",
    shortLabel: "သစ်တန်ဖိုးတွက်နည်း",
  },
  land_calculator: {
    to: "/land-calculator",
    icon: LandPlot,
    gradient: "bg-gradient-to-br from-emerald-600 to-green-500 text-white",
    shortLabel: "အိမ်ခြံမြေတွက်နည်း",
  },
  gold_calculator: {
    to: "/gold-calculator",
    icon: Coins,
    gradient: "bg-gradient-to-br from-yellow-600 to-amber-500 text-white",
    shortLabel: "ရွှေဈေးတွက်နည်း",
  },
  electricity_calculator: {
    to: "/electricity-calculator",
    icon: Zap,
    gradient: "bg-gradient-to-br from-indigo-600 to-blue-500 text-white",
    shortLabel: "မီတာခတွက်နည်း",
  },
  fuel_calculator: {
    to: "/fuel-calculator",
    icon: Fuel,
    gradient: "bg-gradient-to-br from-orange-500 to-amber-500 text-white",
    shortLabel: "စက်သုံးဆီတွက်နည်း",
  },
  age_calculator: {
    to: "/age-calculator",
    icon: Cake,
    gradient: "bg-gradient-to-br from-rose-600 to-pink-500 text-white",
    shortLabel: "အသက်တွက်နည်း",
  },
  trip_calculator: {
    to: "/trip-calculator",
    icon: Navigation,
    gradient: "bg-gradient-to-br from-sky-700 to-teal-600 text-white",
    shortLabel: "ခရီးအကွာအဝေး",
  },
  interest_calculator: {
    to: "/interest-calculator",
    icon: Percent,
    gradient: "bg-gradient-to-br from-purple-600 to-fuchsia-500 text-white",
    shortLabel: "အတိုးနှုန်းတွက်နည်း",
  },
  lucky_draw: {
    to: "/lucky-draw",
    icon: Dices,
    gradient: "bg-gradient-to-br from-fuchsia-600 to-purple-600 text-white",
    shortLabel: "မဲနှိုက်ခြင်း / ဆုမဲ",
  },
  team_divider: {
    to: "/team-divider",
    icon: Users,
    gradient: "bg-gradient-to-br from-blue-600 to-indigo-600 text-white",
    shortLabel: "အဖွဲ့ခွဲ & ဦးဆောင်သူ",
  },
  password_generator: {
    to: "/password-generator",
    icon: KeyRound,
    gradient: "bg-gradient-to-br from-slate-800 to-indigo-700 text-white",
    shortLabel: "Password ထုတ်ရန်",
  },
};

const COUNT_CACHE_KEY = "home-section-counts-v1";
const STARRED_KEYS_CACHE = "home-starred-services-v1";
type SectionCounts = Record<string, number>;

async function fetchExactCount(table: string): Promise<number> {
  const { count, error } = await (supabase.from(table as never) as unknown as {
    select: (cols: string, opts: { count: "exact"; head: boolean }) => Promise<{ count: number | null; error: unknown }>;
  }).select("*", { count: "exact", head: true });
  if (error || typeof count !== "number") return 0;
  return count;
}

async function fetchSectionCounts(): Promise<SectionCounts> {
  const [shopping, voice, phones, bus, travel, estate, demu, lottery, askAi, outbox] = await Promise.all([
    fetchExactCount("shopping_posts"),
    fetchExactCount("voice_posts"),
    fetchExactCount("phone_contacts"),
    fetchExactCount("bus_posts"),
    fetchExactCount("travel_posts"),
    fetchExactCount("estate_listings"),
    fetchExactCount("demu_schedules"),
    fetchExactCount("lottery_results"),
    fetchExactCount("ai_questions"),
    listOutbox().catch(() => []),
  ]);

  const pendingBySection: Record<string, number> = {
    shopping: outbox.filter((i) => i.kind === "shopping_post").length,
    voice: outbox.filter((i) => i.kind === "voice_post").length,
    phones: outbox.filter((i) => i.kind === "phone_contact").length,
    bus: outbox.filter((i) => i.kind === "bus_post").length,
    travel: outbox.filter((i) => i.kind === "travel_post" || i.kind === "estate_listing").length,
  };

  return {
    shopping: shopping + pendingBySection.shopping,
    voice: voice + pendingBySection.voice,
    phones: phones + pendingBySection.phones,
    bus: bus + pendingBySection.bus,
    travel: travel + estate + pendingBySection.travel,
    demu,
    lottery,
    ask_ai: askAi,
  };
}

const EMPTY: AppBundle = {
  stations: [],
  trains: [],
  posts: [],
  reports: [],
  notifications: [],
  audios: [],
  marquees: [],
  splash: [],
  sections: [],
  liveNotices: [],
  liveSettings: null,
  demu: [],
  noticeLetters: [],
  noticeVideos: [],
  fetchedAt: "",
};

function GridLinkCard({
  item,
  isStarred,
  onToggleStar,
}: {
  item: GridNavItem;
  isStarred: boolean;
  onToggleStar: (key: string, label: string) => void;
}) {
  const Icon = item.icon;
  return (
    <div
      className={`relative flex min-h-[82px] flex-col items-center justify-center rounded-2xl shadow-card transition active:scale-[0.98] ${
        isStarred ? "ring-2 ring-amber-400" : ""
      } ${item.gradient}`}
    >
      <button
        type="button"
        aria-label={isStarred ? "ကြယ်ပွင့် ဖြုတ်ရန်" : "အပေါ်ဆုံးတင်ရန် ကြယ်ပွင့်ပြမည်"}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleStar(item.key, item.label);
        }}
        className="absolute right-1.5 top-1.5 z-10 flex size-7 items-center justify-center rounded-full bg-black/20 transition hover:bg-black/35"
      >
        <Star
          className={`size-3.5 transition ${
            isStarred
              ? "fill-amber-300 text-amber-300 drop-shadow"
              : "text-white/80"
          }`}
        />
      </button>

      <Link
        to={item.to}
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-2 py-3 text-center"
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/20">
          <Icon className="size-4 shrink-0" />
        </div>
        <span className="w-full break-words text-xs font-extrabold leading-snug">
          {item.label}
        </span>
      </Link>
    </div>
  );
}

function Home() {
  useVersionCheck();
  const hydrated = useHydrated();
  const online = useOnline();
  const { data, loading, refresh } = useCached<AppBundle>("app-bundle", fetchAppBundle);
  const bundle = data ?? EMPTY;
  const [viewers, setViewers] = useState<number | null>(null);
  const [, setCounts] = useState<SectionCounts>(() => readCache<SectionCounts>(COUNT_CACHE_KEY) ?? {});
  const [starredKeys, setStarredKeys] = useState<string[]>(
    () => readCache<string[]>(STARRED_KEYS_CACHE) ?? []
  );

  function handleToggleStar(key: string, label: string) {
    setStarredKeys((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((k) => k !== key) : [key, ...prev];
      writeCache(STARRED_KEYS_CACHE, next);
      toast.success(
        exists
          ? `"${label}" ကို ကြယ်ပွင့် ဖြုတ်လိုက်ပါပြီ။`
          : `⭐ "${label}" ကို အပေါ်ဆုံးမှာ ထားပေးပါပြီ။`
      );
      return next;
    });
  }

  const refreshCounts = useCallback(async () => {
    try {
      const next = await fetchSectionCounts();
      setCounts(next);
      writeCache(COUNT_CACHE_KEY, next);
    } catch {
      // Keep last cached counts when offline
    }
  }, []);

  useEffect(() => {
    void refreshCounts();
  }, [refreshCounts]);

  useEffect(() => {
    let active = true;
    const cached = readCache<number>("viewers");
    if (cached !== null) setViewers(cached);
    const save = (n: number) => {
      if (!active) return;
      setViewers(n);
      writeCache("viewers", n);
    };
    bumpViewers()
      .then(save)
      .catch(() => {
        fetchViewerCount()
          .then(save)
          .catch(() => undefined);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const tick = () => {
      if (typeof window !== "undefined" && window.navigator.onLine) {
        void refresh();
        void refreshCounts();
      }
    };
    const timer = setInterval(tick, 45_000);
    const onFocus = () => tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    const onOutboxUpdate = () => {
      void refreshCounts();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    window.addEventListener("mohnyin-outbox-change", onOutboxUpdate);
    window.addEventListener("mohnyin-outbox-sent", onOutboxUpdate);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      window.removeEventListener("mohnyin-outbox-change", onOutboxUpdate);
      window.removeEventListener("mohnyin-outbox-sent", onOutboxUpdate);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, refreshCounts]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const unsubNotif = subscribeNotifications(() => {
      void refresh();
    });
    const channel = supabase
      .channel("home-section-counts-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "shopping_posts" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "voice_posts" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "phone_contacts" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "bus_posts" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "travel_posts" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "estate_listings" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "demu_schedules" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "lottery_results" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "ai_questions" }, () => void refreshCounts())
      .subscribe();
    return () => {
      unsubNotif();
      void supabase.removeChannel(channel);
    };
  }, [refresh, refreshCounts]);

  const sections = orderedSections(bundle.sections).filter((s) => s.is_visible);

  const seenKeys = new Set<string>(["travel"]);
  const primaryGridItems: GridNavItem[] = [];

  for (const s of sections) {
    if (s.key === "travel") continue;
    const link = SECTION_LINKS[s.key];
    if (!link) continue;

    if (s.key === "calculations" && !seenKeys.has("driver_ledger")) {
      const dl = SECTION_LINKS.driver_ledger;
      primaryGridItems.push({
        key: "driver_ledger",
        to: dl.to,
        label: dl.shortLabel ?? "ကားဆရာမှတ်တမ်း",
        icon: dl.icon,
        gradient: dl.gradient,
      });
      seenKeys.add("driver_ledger");
    }

    primaryGridItems.push({
      key: s.key,
      to: link.to,
      label: link.shortLabel ?? s.label,
      icon: link.icon,
      gradient: link.gradient,
    });
    seenKeys.add(s.key);
  }

  const fallbackOrder = [
    "mobile_operators",
    "driver_ledger",
    "calculations",
    "law_sections",
    "pc_guide",
    "world_clock",
    "eye_check",
    "brick_calculator",
    "wood_calculator",
    "land_calculator",
    "gold_calculator",
    "electricity_calculator",
    "fuel_calculator",
    "age_calculator",
    "trip_calculator",
    "interest_calculator",
    "lucky_draw",
    "team_divider",
    "password_generator",
  ];

  const utilityGridItems: GridNavItem[] = [];
  for (const key of fallbackOrder) {
    if (seenKeys.has(key)) continue;
    const link = SECTION_LINKS[key];
    if (!link) continue;
    utilityGridItems.push({
      key,
      to: link.to,
      label: link.shortLabel ?? key,
      icon: link.icon,
      gradient: link.gradient,
    });
    seenKeys.add(key);
  }

  const combinedGridItems = [...primaryGridItems, ...utilityGridItems];

  const starredSet = new Set(starredKeys);
  const itemByKey = new Map(combinedGridItems.map((i) => [i.key, i]));
  const topStarredItems: GridNavItem[] = starredKeys
    .map((k) => itemByKey.get(k))
    .filter((v): v is GridNavItem => Boolean(v));
  const remainingGridItems = combinedGridItems.filter((i) => !starredSet.has(i.key));
  const sortedGridItems = [...topStarredItems, ...remainingGridItems];

  const inlineSections = sections.filter((s) => !SECTION_LINKS[s.key] && s.key !== "travel");

  return (
    <div className="min-h-screen bg-background pb-10">
      {hydrated ? <Splash slides={bundle.splash} /> : null}

      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <span className="text-2xl">🚆</span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold text-primary-foreground">
              မိုးညှင်း ရထားခရီးစဉ်
            </h1>
            <p className="truncate text-[11px] text-primary-foreground/85">
              အချိန်ဇယား · ဘူတာ · လက်မှတ်ခ
            </p>
          </div>
          {hydrated ? <NotificationsBell rows={bundle.notifications} /> : null}
          <span className="flex items-center gap-1 rounded-full bg-card/85 px-2 py-1 text-[11px] font-semibold text-primary">
            <Eye className="size-3.5" />
            {viewers === null ? "…" : mmNum(viewers.toLocaleString("en-US"))} ဦး
          </span>
          <span
            className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${
              online ? "bg-leaf text-leaf-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
            {online ? "Online" : "Offline"}
          </span>
        </div>
      </header>

      <MarqueeBar items={bundle.marquees} position="top" />

      <main className="mx-auto max-w-2xl space-y-6 px-3 py-4">
        {!online && bundle.fetchedAt ? (
          <p className="rounded-xl bg-sun/25 p-3 text-xs text-sun-foreground">
            အင်တာနက် မရှိပါ။ နောက်ဆုံး သိမ်းဆည်းထားသော အချက်အလက်များကို ပြသနေပါသည်။
          </p>
        ) : null}

        {/* 1. Train Schedule & Live Board */}
        {inlineSections
          .filter((s) => s.key === "schedule")
          .map((section) => (
            <section key={section.key} id={section.key} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-leaf" />
                <h2 className="text-base font-bold text-primary">{section.label}</h2>
              </div>
              <ScheduleSection trains={bundle.trains} stations={bundle.stations} />
              <LiveBoard trains={bundle.trains} notices={bundle.liveNotices} settings={bundle.liveSettings} />
            </section>
          ))}

        {/* 3. Audio Section */}
        {inlineSections
          .filter((s) => s.key === "audio")
          .map((section) => (
            <section key={section.key} id={section.key} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-leaf" />
                <h2 className="text-base font-bold text-primary">{section.label}</h2>
              </div>
              <AudioSection audios={bundle.audios} />
            </section>
          ))}

        {/* 4. Useful Services (2-Column Grid) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-5 w-1.5 rounded-full bg-primary" />
              <h2 className="text-sm font-extrabold text-primary">အသုံးဝင်သော ဝန်ဆောင်မှုများ</h2>
            </div>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
              <Star className="size-3 fill-amber-400 text-amber-400" /> နှိပ်၍ အပေါ်တင်ပါ
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {sortedGridItems.map((item) => (
              <GridLinkCard
                key={item.key}
                item={item}
                isStarred={starredSet.has(item.key)}
                onToggleStar={handleToggleStar}
              />
            ))}
          </div>
        </section>

        {/* 5. Remaining Inline Sections */}
        {inlineSections
          .filter((s) => s.key !== "schedule" && s.key !== "audio")
          .map((section) => (
            <section key={section.key} id={section.key} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-leaf" />
                <h2 className="text-base font-bold text-primary">{section.label}</h2>
              </div>
              {section.key === "route_news" ? <RouteNewsSection rows={bundle.routeNews ?? []} /> : null}
            </section>
          ))}

        <div className="flex justify-center pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refresh();
              void refreshCounts();
            }}
            disabled={loading}
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /> အသစ်ရယူရန်
          </Button>
        </div>

        {/* BREAKING NEWS Button (Directly above ဗားရှင်းအသစ်ရယူပါ) */}
        <div className="pt-1">
          <Link
            to="/update-news"
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-rose-600 px-5 py-4 text-center text-white shadow-card transition active:scale-[0.98] hover:opacity-95"
          >
            <Flame className="size-5 shrink-0" />
            <span className="text-base font-extrabold tracking-wider drop-shadow-sm">
              BREAKING NEWS
            </span>
          </Link>
        </div>

        {/* Bottom Colorful Button: ဗားရှင်းအသစ်ရယူပါ */}
        <div className="pt-1">
          <Link
            to="/app-update"
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 px-5 py-4 text-center text-white shadow-card transition active:scale-[0.98] hover:opacity-95"
          >
            <Rocket className="size-5 shrink-0" />
            <span className="text-base font-extrabold tracking-wide drop-shadow-sm">
              ဗားရှင်းအသစ်ရယူပါ
            </span>
          </Link>
        </div>
      </main>

      <MarqueeBar items={bundle.marquees} position="bottom" />
    </div>
  );
}
