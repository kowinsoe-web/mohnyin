import { RouteNewsPanel } from "@/components/admin/RouteNewsPanel";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Bot,
  Bus,
  Calculator,
  CloudUpload,
  Compass,
  Eye,
  FileSpreadsheet,
  Flame,
  LayoutGrid,
  LogOut,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Music,
  Phone,
  Radio,
  RefreshCw,
  Rocket,
  Scale,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Ticket,
  TrainFront,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { adminSignIn, adminSignOut, isAdminSession } from "@/lib/admin-auth";
import { readCache, useOnline, writeCache } from "@/lib/offline";
import {
  flushAdminQueue,
  getAdminQueue,
  subscribeAdminQueue,
} from "@/lib/admin-offline-queue";
import {
  fetchAudios,
  fetchDemuSchedules,
  fetchLiveBoardSettings,
  fetchLiveNotices,
  fetchNoticeLetters,
  fetchNoticeVideos,
  fetchMarquees,
  fetchPosts,
  fetchReports,
  fetchSections,
  fetchSplashSlides,
  fetchStations,
  fetchNotifications,
  fetchTrains,
  fetchViewerCount,
  type Audio,
  type DemuSchedule,
  type LiveBoardSettings,
  type LiveNotice,
  type NoticeLetter,
  type NoticeVideo,
  type Marquee,
  type Post,
  type Report,
  type Section,
  type SplashSlide,
  type Station,
  type AppNotification,
  type TrainWithStops,
} from "@/lib/data";
import {
  AudiosPanel,
  DemuPanel,
  LiveBoardPanel,
  MarqueesPanel,
  SectionsPanel,
  SplashPanel,
  StationsPanel,
  TrainsPanel,
  ViewersPanel,
} from "@/components/admin/AdminPanels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AiInfoPanel } from "@/components/admin/AiInfoPanel";
import { AiQuestionsPanel } from "@/components/admin/AiQuestionsPanel";
import { BusLinesPanel } from "@/components/admin/BusLinesPanel";
import { NotificationsPanel } from "@/components/admin/NotificationsPanel";
import { TravelPanel } from "@/components/admin/TravelPanel";
import { CsvImportPanel } from "@/components/admin/CsvImportPanel";
import { ShoppingPanel } from "@/components/admin/ShoppingPanel";
import { PublicVoicePanel } from "@/components/admin/PublicVoicePanel";
import { PhoneContactsPanel } from "@/components/admin/PhoneContactsPanel";
import { LotteryPanel } from "@/components/admin/LotteryPanel";
import { PageBannerPanel } from "@/components/admin/PageBannerPanel";
import { CalculationsPanel } from "@/components/admin/CalculationsPanel";
import { AdminAppUpdateSection } from "@/components/admin/AdminAppUpdateSection";
import { LawSectionsPanel } from "@/components/admin/LawSectionsPanel";
import { UpdateNewsPanel } from "@/components/admin/UpdateNewsPanel";
import { MobileOperatorsPanel } from "@/components/admin/MobileOperatorsPanel";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin App | မိုးညှင်း ရထားခရီးစဉ်" },
      { name: "description", content: "မိုးညှင်း ရထားခရီးစဉ်နှင့် ဝန်ဆောင်မှုများ စီမံခန့်ခွဲမှု။" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type AdminData = {
  stations: Station[];
  trains: TrainWithStops[];
  posts: Post[];
  reports: Report[];
  notifications: AppNotification[];
  audios: Audio[];
  marquees: Marquee[];
  splash: SplashSlide[];
  sections: Section[];
  liveNotices: LiveNotice[];
  liveSettings: LiveBoardSettings | null;
  demu: DemuSchedule[];
  noticeLetters: NoticeLetter[];
  noticeVideos: NoticeVideo[];
  viewers: number;
};

const EMPTY: AdminData = {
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
  viewers: 0,
};

const ADMIN_DATA_CACHE = "admin-bundle-cache-v1";
const ADMIN_AUTH_CACHE = "admin-authed-cache-v1";
const ADMIN_STARRED_CACHE = "admin-starred-menu-v1";

type AdminMenuItem = {
  key: string;
  label: string;
  subtitle: string;
  icon: LucideIcon;
  gradient: string;
};

const ADMIN_MENU_ITEMS: AdminMenuItem[] = [
  {
    key: "update_news",
    label: "BREAKING NEWS",
    subtitle: "အရေးပေါ်သတင်း & လင့်ခ်တင်ရန်",
    icon: Flame,
    gradient: "bg-gradient-to-br from-red-700 via-red-600 to-rose-600 text-white",
  },
  {
    key: "app_update",
    label: "ဗားရှင်းအသစ်",
    subtitle: "App Update စာသား & Download",
    icon: Rocket,
    gradient: "bg-gradient-to-br from-fuchsia-600 to-pink-500 text-white",
  },
  {
    key: "mobile_operators",
    label: "Mobile အော်ပရေတာ",
    subtitle: "MPT, Atom, U9, Mytel ကုဒ်များ",
    icon: Smartphone,
    gradient: "bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white",
  },
  {
    key: "law_sections",
    label: "ဥပဒေရေးရာ",
    subtitle: "ပုဒ်မအစဉ် & Comment စီမံရန်",
    icon: Scale,
    gradient: "bg-gradient-to-br from-amber-700 to-orange-600 text-white",
  },
  {
    key: "shopping",
    label: "Shopping",
    subtitle: "ဈေးရောင်း / ဝယ် ကြော်ငြာများ",
    icon: ShoppingBag,
    gradient: "bg-gradient-to-br from-pink-600 to-rose-500 text-white",
  },
  {
    key: "voice",
    label: "ပြည်သူ့အသံ",
    subtitle: "ပြည်သူ့အသံ ပို့စ်များ စစ်ဆေးရန်",
    icon: Megaphone,
    gradient: "bg-gradient-to-br from-orange-600 to-amber-500 text-white",
  },
  {
    key: "phones",
    label: "ဖုန်းနံပါတ်များ",
    subtitle: "အရေးကြီး ဖုန်းနံပါတ် စာရင်း",
    icon: Phone,
    gradient: "bg-gradient-to-br from-teal-600 to-emerald-500 text-white",
  },
  {
    key: "travel",
    label: "ခရီးသွားလမ်းညွှန်",
    subtitle: "လမ်းညွှန် & အိမ်ခြံမြေကြော်ငြာ",
    icon: Compass,
    gradient: "bg-gradient-to-br from-emerald-600 to-teal-500 text-white",
  },
  {
    key: "posts",
    label: "အဝေးပြေး ယာဉ်လိုင်း",
    subtitle: "ကားလိုင်းအချိန်ဇယား & လက်မှတ်ခ",
    icon: Bus,
    gradient: "bg-gradient-to-br from-blue-600 to-indigo-600 text-white",
  },
  {
    key: "trains",
    label: "ရထားများ",
    subtitle: "ရထားအချိန်ဇယား & ဘူတာစဉ်",
    icon: TrainFront,
    gradient: "bg-gradient-to-br from-sky-700 to-blue-600 text-white",
  },
  {
    key: "demu",
    label: "DEMU ရထား",
    subtitle: "DEMU အချိန်ဇယား စီမံရန်",
    icon: TrainFront,
    gradient: "bg-gradient-to-br from-sky-600 to-cyan-500 text-white",
  },
  {
    key: "stations",
    label: "ဘူတာများ",
    subtitle: "ဘူတာအမည် & အစဉ်သတ်မှတ်ရန်",
    icon: MapPin,
    gradient: "bg-gradient-to-br from-cyan-700 to-teal-600 text-white",
  },
  {
    key: "route_news",
    label: "လမ်းကြောင်းသတင်း",
    subtitle: "လမ်းအခြေအနေ သတင်းတင်ရန်",
    icon: MessageSquareWarning,
    gradient: "bg-gradient-to-br from-amber-600 to-yellow-600 text-white",
  },
  {
    key: "audios",
    label: "အသံဖိုင် (MP3)",
    subtitle: "အသံဖိုင်များ တင်ရန် / ဖျက်ရန်",
    icon: Music,
    gradient: "bg-gradient-to-br from-violet-600 to-purple-600 text-white",
  },
  {
    key: "live",
    label: "အသိပေးဘုတ်",
    subtitle: "တိုက်ရိုက် အသိပေးချက်များ",
    icon: Radio,
    gradient: "bg-gradient-to-br from-rose-600 to-red-500 text-white",
  },
  {
    key: "notifications",
    label: "နိုတီ (Notifications)",
    subtitle: "အသိပေးစာ ပေးပို့ရန်",
    icon: Bell,
    gradient: "bg-gradient-to-br from-indigo-600 to-blue-500 text-white",
  },
  {
    key: "lottery",
    label: "ထီတိုက်ရန်",
    subtitle: "ထီပေါက်စဉ် ထည့်သွင်းရန်",
    icon: Ticket,
    gradient: "bg-gradient-to-br from-amber-500 to-yellow-500 text-white",
  },
  {
    key: "ai",
    label: "AI နဲ့အတူရှာပါ",
    subtitle: "AI အချက်အလက် & မေးခွန်းများ",
    icon: Bot,
    gradient: "bg-gradient-to-br from-purple-600 to-indigo-600 text-white",
  },
  {
    key: "calculations",
    label: "တွက်နည်းများ",
    subtitle: "ရွှေဈေး၊ မီတာခ နှုန်းထားများ",
    icon: Calculator,
    gradient: "bg-gradient-to-br from-slate-800 to-slate-700 text-white",
  },
  {
    key: "page_banner",
    label: "စာမျက်နှာ စာတန်း/MP3",
    subtitle: "စာမျက်နှာအလိုက် Banner & MP3",
    icon: ScrollText,
    gradient: "bg-gradient-to-br from-teal-700 to-cyan-600 text-white",
  },
  {
    key: "marquees",
    label: "စာတန်းပြေး",
    subtitle: "အပေါ်/အောက် စာတန်းပြေး",
    icon: ScrollText,
    gradient: "bg-gradient-to-br from-emerald-700 to-green-600 text-white",
  },
  {
    key: "splash",
    label: "ဖွင့်ချိန်ပြ (Splash)",
    subtitle: "App စဖွင့်ချိန် ပေါ်မည့်ပုံ/စာ",
    icon: Sparkles,
    gradient: "bg-gradient-to-br from-fuchsia-700 to-purple-600 text-white",
  },
  {
    key: "sections",
    label: "ခေါင်းစဉ်များ",
    subtitle: "ပင်မစာမျက်နှာ ကဏ္ဍအစီအစဉ်",
    icon: LayoutGrid,
    gradient: "bg-gradient-to-br from-blue-700 to-sky-600 text-white",
  },
  {
    key: "csv",
    label: "CSV တင်သွင်းရန်",
    subtitle: "Excel / CSV ဖိုင်ဖြင့် အမြန်တင်ရန်",
    icon: FileSpreadsheet,
    gradient: "bg-gradient-to-br from-green-700 to-emerald-600 text-white",
  },
  {
    key: "viewers",
    label: "ကြည့်ရှုသူ အရေအတွက်",
    subtitle: "App အသုံးပြုသူ ကြည့်ရှုမှုစာရင်း",
    icon: Eye,
    gradient: "bg-gradient-to-br from-slate-700 to-indigo-700 text-white",
  },
];

function AdminPage() {
  const online = useOnline();
  const initialCachedAuth = readCache<boolean>(ADMIN_AUTH_CACHE) === true;
  const [checking, setChecking] = useState(!initialCachedAuth);
  const [authed, setAuthed] = useState(initialCachedAuth);
  const [data, setData] = useState<AdminData>(() => readCache<AdminData>(ADMIN_DATA_CACHE) ?? EMPTY);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState<number>(() => getAdminQueue().length);
  const [syncingNow, setSyncingNow] = useState(false);
  const [starredKeys, setStarredKeys] = useState<string[]>(
    () => readCache<string[]>(ADMIN_STARRED_CACHE) ?? []
  );

  function handleToggleStar(key: string, label: string) {
    setStarredKeys((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((k) => k !== key) : [key, ...prev];
      writeCache(ADMIN_STARRED_CACHE, next);
      toast.success(
        exists
          ? `"${label}" ကို ကြယ်ပွင့် ဖြုတ်လိုက်ပါပြီ။`
          : `⭐ "${label}" ကို အပေါ်ဆုံးမှာ အရင်ပြပေးပါမည်။`
      );
      return next;
    });
  }

  const load = useCallback(async () => {
    try {
      const [
        stations,
        trains,
        posts,
        reports,
        notifications,
        audios,
        marquees,
        splash,
        sections,
        liveNotices,
        liveSettings,
        demu,
        noticeLetters,
        noticeVideos,
        viewers,
      ] = await Promise.all([
        fetchStations(),
        fetchTrains(true),
        fetchPosts(),
        fetchReports(),
        fetchNotifications(),
        fetchAudios(),
        fetchMarquees(),
        fetchSplashSlides(),
        fetchSections(true),
        fetchLiveNotices(),
        fetchLiveBoardSettings(),
        fetchDemuSchedules(),
        fetchNoticeLetters(),
        fetchNoticeVideos(),
        fetchViewerCount(),
      ]);
      const next: AdminData = {
        stations,
        trains,
        posts,
        reports,
        notifications,
        audios,
        marquees,
        splash,
        sections,
        liveNotices,
        liveSettings,
        demu,
        noticeLetters,
        noticeVideos,
        viewers,
      };
      setData(next);
      writeCache(ADMIN_DATA_CACHE, next);
    } catch {
      // Keep offline cached data when offline
    }
  }, []);

  const runAutoSync = useCallback(
    async (notifyIfSynced = true) => {
      if (typeof window !== "undefined" && !window.navigator.onLine) return;
      setSyncingNow(true);
      try {
        const res = await flushAdminQueue();
        setPendingCount(res.remaining);
        if (res.synced > 0) {
          if (notifyIfSynced) {
            toast.success(
              `✅ အင်တာနက်ပြန်ရသဖြင့် စောင့်ဆိုင်းနေသော (${res.synced}) ခုကို အလိုအလျောက် တင်ပြီးပါပြီ။`
            );
          }
          await load();
        }
      } finally {
        setSyncingNow(false);
      }
    },
    [load]
  );

  useEffect(() => {
    const unsub = subscribeAdminQueue((count) => setPendingCount(count));
    return unsub;
  }, []);

  useEffect(() => {
    if (online && authed) {
      void runAutoSync(true);
    }
  }, [online, authed, runAutoSync]);

  useEffect(() => {
    if (!authed) return;
    const onOnline = () => void runAutoSync(true);
    const timer = window.setInterval(() => {
      if (window.navigator.onLine && getAdminQueue().length > 0) {
        void runAutoSync(true);
      }
    }, 15_000);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.clearInterval(timer);
    };
  }, [authed, runAutoSync]);

  useEffect(() => {
    let active = true;
    const cachedAuth = readCache<boolean>(ADMIN_AUTH_CACHE) === true;

    if (cachedAuth) {
      setAuthed(true);
      setChecking(false);
      void load();
    }

    isAdminSession()
      .then(async (ok) => {
        if (!active) return;
        if (ok) {
          setAuthed(true);
          writeCache(ADMIN_AUTH_CACHE, true);
          setChecking(false);
          await load();
        } else if (!cachedAuth) {
          setAuthed(false);
          setChecking(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthed(cachedAuth);
        setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [load]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        စစ်ဆေးနေသည်…
      </div>
    );
  }

  if (!authed) {
    return (
      <AdminLogin
        onSuccess={async () => {
          setAuthed(true);
          writeCache(ADMIN_AUTH_CACHE, true);
          await load();
        }}
      />
    );
  }

  const activeItem = ADMIN_MENU_ITEMS.find((m) => m.key === activeKey) ?? null;

  const starredSet = new Set(starredKeys);
  const itemByKey = new Map(ADMIN_MENU_ITEMS.map((i) => [i.key, i]));
  const topStarredItems: AdminMenuItem[] = starredKeys
    .map((k) => itemByKey.get(k))
    .filter((v): v is AdminMenuItem => Boolean(v));
  const remainingMenuItems = ADMIN_MENU_ITEMS.filter((i) => !starredSet.has(i.key));
  const sortedMenuItems = [...topStarredItems, ...remainingMenuItems];

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="surface-header sticky top-0 z-20 flex items-center gap-2 px-4 py-3 shadow-card">
        {activeItem ? (
          <Button
            size="icon"
            variant="ghost"
            aria-label="ခေါင်းစဉ်များသို့ ပြန်သွားရန်"
            onClick={() => setActiveKey(null)}
            className="text-primary-foreground hover:bg-white/20"
          >
            <ArrowLeft className="size-5" />
          </Button>
        ) : (
          <ShieldCheck className="size-5 text-primary-foreground" />
        )}

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-extrabold text-primary-foreground">
            {activeItem ? activeItem.label : "Admin Control App"}
          </h1>
          <p className="truncate text-[11px] text-primary-foreground/85">
            {activeItem ? activeItem.subtitle : "စီမံခန့်ခွဲလိုသော ခေါင်းစဉ်ကို ရွေးချယ်ပါ"}
          </p>
        </div>

        <span
          className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${
            online ? "bg-leaf text-leaf-foreground" : "bg-amber-500 text-white"
          }`}
        >
          {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
          {online ? "Online" : "Offline"}
        </span>

        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            writeCache(ADMIN_AUTH_CACHE, false);
            setAuthed(false);
            try {
              await adminSignOut();
            } catch {
              // Ignore offline signout error
            }
          }}
        >
          <LogOut className="size-4" /> ထွက်မည်
        </Button>
      </header>

      {/* Offline / Pending Sync Status Banner */}
      {(!online || pendingCount > 0) ? (
        <div className="mx-auto max-w-3xl px-3 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs">
            <div className="space-y-0.5">
              <p className="font-extrabold text-amber-900 dark:text-amber-200">
                {!online
                  ? "📴 အင်တာနက် မရှိပါ — Offline စနစ်ဖြင့် စိတ်ချစွာ တင်/ပြင်နိုင်ပါသည်"
                  : `⏳ အင်တာနက်သို့ ပို့ရန် စောင့်ဆိုင်းနေသည် (${pendingCount} ခု)`}
              </p>
              <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
                အင်တာနက် ပြန်ရသည်နှင့် Database ထဲသို့ အလိုအလျောက် (Auto) တင်ပေးပါမည်။
              </p>
            </div>
            {online && pendingCount > 0 ? (
              <Button
                type="button"
                size="sm"
                disabled={syncingNow}
                onClick={() => void runAutoSync(true)}
                className="h-8 gap-1.5 rounded-xl text-xs font-extrabold"
              >
                {syncingNow ? (
                  <RefreshCw className="size-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="size-3.5" />
                )}
                ယခုချက်ချင်း Sync လုပ်မည်
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-3xl px-3 py-4">
        {!activeItem ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-extrabold text-primary">
                စီမံခန့်ခွဲမှု ကဏ္ဍများ
              </p>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <Star className="size-3 fill-amber-400 text-amber-400" /> နှိပ်၍ အပေါ်တင်ပါ
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {sortedMenuItems.map((item) => {
                const Icon = item.icon;
                const isStarred = starredSet.has(item.key);
                const dynamicLabel =
                  item.key === "route_news"
                    ? data.sections.find((s) => s.key === "route_news")?.label ?? item.label
                    : item.label;

                return (
                  <div
                    key={item.key}
                    className={`relative rounded-2xl shadow-card transition active:scale-[0.98] ${
                      isStarred ? "ring-2 ring-amber-400" : ""
                    } ${item.gradient}`}
                  >
                    <button
                      type="button"
                      aria-label={isStarred ? "ကြယ်ပွင့် ဖြုတ်ရန်" : "အပေါ်ဆုံးတင်ရန် ကြယ်ပွင့်ပြမည်"}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleStar(item.key, dynamicLabel);
                      }}
                      className="absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-full bg-black/25 transition hover:bg-black/40"
                    >
                      <Star
                        className={`size-4 transition ${
                          isStarred
                            ? "fill-amber-300 text-amber-300 drop-shadow"
                            : "text-white/85"
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveKey(item.key);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="flex min-h-[104px] w-full flex-col items-start justify-between p-3.5 pr-9 text-left hover:opacity-95"
                    >
                      <div className="flex size-9 items-center justify-center rounded-xl bg-white/20">
                        <Icon className="size-5 shrink-0" />
                      </div>
                      <div className="mt-2.5 w-full space-y-0.5">
                        <p className="break-words text-sm font-extrabold leading-snug">
                          {dynamicLabel}
                        </p>
                        <p className="line-clamp-1 text-[11px] font-medium text-white/85">
                          {item.subtitle}
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveKey(null)}
              className="w-full justify-center gap-1.5 rounded-xl font-extrabold"
            >
              <ArrowLeft className="size-4" /> ခေါင်းစဉ်များ အားလုံးသို့ ပြန်သွားရန်
            </Button>

            {activeKey === "update_news" ? <UpdateNewsPanel /> : null}
            {activeKey === "app_update" ? <AdminAppUpdateSection /> : null}
            {activeKey === "mobile_operators" ? <MobileOperatorsPanel /> : null}
            {activeKey === "law_sections" ? <LawSectionsPanel /> : null}
            {activeKey === "calculations" ? <CalculationsPanel /> : null}
            {activeKey === "route_news" ? (
              <RouteNewsPanel sections={data.sections} refreshSections={load} />
            ) : null}
            {activeKey === "page_banner" ? <PageBannerPanel /> : null}
            {activeKey === "sections" ? <SectionsPanel rows={data.sections} refresh={load} /> : null}
            {activeKey === "csv" ? <CsvImportPanel refresh={load} /> : null}
            {activeKey === "shopping" ? <ShoppingPanel /> : null}
            {activeKey === "voice" ? <PublicVoicePanel /> : null}
            {activeKey === "phones" ? <PhoneContactsPanel /> : null}
            {activeKey === "lottery" ? <LotteryPanel /> : null}
            {activeKey === "trains" ? (
              <TrainsPanel rows={data.trains} stations={data.stations} refresh={load} />
            ) : null}
            {activeKey === "stations" ? <StationsPanel rows={data.stations} refresh={load} /> : null}
            {activeKey === "posts" ? <BusLinesPanel /> : null}
            {activeKey === "travel" ? (
              <TravelPanel sections={data.sections} refreshSections={load} />
            ) : null}
            {activeKey === "notifications" ? (
              <NotificationsPanel rows={data.notifications} refresh={load} />
            ) : null}
            {activeKey === "audios" ? <AudiosPanel rows={data.audios} refresh={load} /> : null}
            {activeKey === "live" ? (
              <LiveBoardPanel rows={data.liveNotices} settings={data.liveSettings} refresh={load} />
            ) : null}
            {activeKey === "marquees" ? <MarqueesPanel rows={data.marquees} refresh={load} /> : null}
            {activeKey === "splash" ? <SplashPanel rows={data.splash} refresh={load} /> : null}
            {activeKey === "demu" ? <DemuPanel rows={data.demu} refresh={load} /> : null}
            {activeKey === "viewers" ? <ViewersPanel count={data.viewers} refresh={load} /> : null}
            {activeKey === "ai" ? (
              <div className="space-y-4">
                <AiQuestionsPanel />
                <AiInfoPanel />
              </div>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}

function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await adminSignIn(username, password);
    setBusy(false);
    if (err) return setError(err);
    onSuccess();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-6 shadow-card"
      >
        <div className="flex items-center gap-2 text-primary">
          <ShieldCheck className="size-5" />
          <h1 className="text-lg font-bold">Admin Control App</h1>
        </div>
        <div className="space-y-1">
          <Label htmlFor="u">အသုံးပြုသူအမည်</Label>
          <Input
            id="u"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p">စကားဝှက်</Label>
          <Input
            id="p"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={busy}>
          ဝင်ရောက်မည်
        </Button>
      </form>
    </div>
  );
}
