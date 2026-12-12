import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Eye,
  RefreshCw,
  Wifi,
  WifiOff,
  ShoppingBag,
  Megaphone,
  Phone,
  TrainFront,
  Bus,
  MapPin,
  Flame,
  type LucideIcon,
} from "lucide-react";
import {
  fetchAppBundle,
  bumpViewers,
  fetchViewerCount,
  subscribeNotifications,
  type AppBundle,
} from "@/lib/data";
import { useCached, useOnline, useHydrated, readCache, writeCache } from "@/lib/offline";
import { useVersionCheck } from "@/lib/version";
import { mmNum } from "@/lib/mm";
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

type WebNavItem = {
  key: string;
  to: "/demu" | "/bus" | "/travel" | "/phones" | "/public-voice" | "/shopping" | "/update-news";
  label: string;
  description: string;
  icon: LucideIcon;
  badgeColor: string;
};

const WEB_SERVICES: WebNavItem[] = [
  {
    key: "demu",
    to: "/demu",
    label: "DEMU ရထားအချိန်ဇယား",
    description: "အမြန်ရထား အချိန်နှင့် လက်မှတ်ခများ",
    icon: TrainFront,
    badgeColor: "bg-sky-100 text-sky-700",
  },
  {
    key: "bus",
    to: "/bus",
    label: "အဝေးပြေး ယာဉ်လိုင်းများ",
    description: "ကားဂိတ်များနှင့် ထွက်ခွာချိန် စာရင်း",
    icon: Bus,
    badgeColor: "bg-indigo-100 text-indigo-700",
  },
  {
    key: "travel",
    to: "/travel",
    label: "ခရီးသွားလမ်းညွှန် & တည်းခိုခန်း",
    description: "ဒေသတွင်း လမ်းညွှန်နှင့် ဝန်ဆောင်မှုများ",
    icon: MapPin,
    badgeColor: "bg-emerald-100 text-emerald-700",
  },
  {
    key: "phones",
    to: "/phones",
    label: "အရေးကြီး ဖုန်းနံပါတ်များ",
    description: "ဘူတာရုံ၊ ဆေးရုံနှင့် ဝန်ဆောင်မှုဖုန်းများ",
    icon: Phone,
    badgeColor: "bg-teal-100 text-teal-700",
  },
  {
    key: "voice",
    to: "/public-voice",
    label: "ပြည်သူ့အသံ & အကြံပြုချက်",
    description: "ခရီးသွားပြည်သူများ၏ မျှဝေမှုများ",
    icon: Megaphone,
    badgeColor: "bg-amber-100 text-amber-700",
  },
  {
    key: "shopping",
    to: "/shopping",
    label: "ဒေသထွက်ကုန် ဈေးရောင်း/ဝယ်",
    description: "မိုးညှင်းဒေသတွင်း အရောင်းအဝယ်ကဏ္ဍ",
    icon: ShoppingBag,
    badgeColor: "bg-rose-100 text-rose-700",
  },
  {
    key: "news",
    to: "/update-news",
    label: "လမ်းပန်းဆက်သွယ်ရေး သတင်းများ",
    description: "နောက်ဆုံးရ ခရီးစဉ်နှင့် လမ်းအခြေအနေ",
    icon: Flame,
    badgeColor: "bg-red-100 text-red-700",
  },
];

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

function Home() {
  useVersionCheck();
  const hydrated = useHydrated();
  const online = useOnline();
  const { data, loading, refresh } = useCached<AppBundle>("app-bundle", fetchAppBundle);
  const bundle = data ?? EMPTY;
  const [viewers, setViewers] = useState<number | null>(null);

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
      }
    };
    const timer = setInterval(tick, 45_000);
    const onFocus = () => tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const unsubNotif = subscribeNotifications(() => {
      void refresh();
    });
    return () => {
      unsubNotif();
    };
  }, [refresh]);

  const sections = orderedSections(bundle.sections).filter((s) => s.is_visible);

  return (
    <div className="min-h-screen bg-slate-50/70 text-foreground flex flex-col">
      {/* Website Top Header */}
      <header className="surface-header sticky top-0 z-30 border-b border-white/15 px-4 py-3.5 shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl">🚆</span>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold text-primary-foreground">
                မိုးညှင်း - မြစ်ကြီးနား ရထားခရီးစဉ်
              </h1>
              <p className="truncate text-xs text-primary-foreground/85">
                ရထားအချိန်ဇယား · ဘူတာစာရင်း · လက်မှတ်ခနှင့် ခရီးသွားလမ်းညွှန်
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hydrated ? <NotificationsBell rows={bundle.notifications} /> : null}
            <span className="hidden sm:flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold text-primary">
              <Eye className="size-3.5" />
              {viewers === null ? "…" : mmNum(viewers.toLocaleString("en-US"))} ဦး
            </span>
            <span
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                online ? "bg-leaf text-leaf-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
              {online ? "Online" : "Offline"}
            </span>
          </div>
        </div>
      </header>

      <MarqueeBar items={bundle.marquees} position="top" />

      {/* Main Website Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-6">
        {!online && bundle.fetchedAt ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            အင်တာနက် ချိတ်ဆက်မှု မရှိပါ။ နောက်ဆုံး သိမ်းဆည်းထားသော အချက်အလက်များကို ပြသနေပါသည်။
          </div>
        ) : null}

        {/* 1. Primary Train Schedule & Live Board */}
        <section id="schedule" className="space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2">
              <span className="h-5 w-1.5 rounded-full bg-leaf" />
              <h2 className="text-lg font-bold text-primary">ရထားအချိန်ဇယားနှင့် လက်မှတ်ခ</h2>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading}
              className="h-8 text-xs"
            >
              <RefreshCw className={`mr-1.5 size-3.5 ${loading ? "animate-spin" : ""}`} />
              အချက်အလက်သစ်ရယူရန်
            </Button>
          </div>

          <ScheduleSection trains={bundle.trains} stations={bundle.stations} />
          <LiveBoard trains={bundle.trains} notices={bundle.liveNotices} settings={bundle.liveSettings} />
        </section>

        {/* 2. Audio Announcements (If active) */}
        {sections.some((s) => s.key === "audio") && bundle.audios.length > 0 ? (
          <section id="audio" className="space-y-3">
            <div className="flex items-center gap-2 border-b pb-2">
              <span className="h-5 w-1.5 rounded-full bg-leaf" />
              <h2 className="text-lg font-bold text-primary">အသံလွှင့် ကြေညာချက်များ</h2>
            </div>
            <AudioSection audios={bundle.audios} />
          </section>
        ) : null}

        {/* 3. Clean Website Directory / Services */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b pb-2">
            <span className="h-5 w-1.5 rounded-full bg-primary" />
            <h2 className="text-lg font-bold text-primary">ခရီးသွားနှင့် ဒေသတွင်း ဝန်ဆောင်မှုများ</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WEB_SERVICES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  className="group flex items-start gap-3.5 rounded-xl border bg-card p-4 shadow-sm transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.badgeColor}`}>
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                      {item.label}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Route News */}
        {bundle.routeNews && bundle.routeNews.length > 0 ? (
          <section id="route_news" className="space-y-3">
            <div className="flex items-center gap-2 border-b pb-2">
              <span className="h-5 w-1.5 rounded-full bg-leaf" />
              <h2 className="text-lg font-bold text-primary">လမ်းကြောင်းဆိုင်ရာ နောက်ဆုံးရသတင်းများ</h2>
            </div>
            <RouteNewsSection rows={bundle.routeNews} />
          </section>
        ) : null}
      </main>

      <MarqueeBar items={bundle.marquees} position="bottom" />

      {/* Clean Website Footer */}
      <footer className="border-t bg-card py-6 px-4 text-center text-xs text-muted-foreground">
        <div className="mx-auto max-w-5xl space-y-1">
          <p className="font-semibold text-foreground">မိုးညှင်း - မြစ်ကြီးနား ရထားခရီးစဉ် အချက်အလက်ဝက်ဘ်ဆိုက်</p>
          <p>ခရီးသွားပြည်သူများ အဆင်ပြေချောမွေ့စေရန် အချိန်နှင့်တစ်ပြေးညီ မျှဝေပေးနေပါသည်။</p>
        </div>
      </footer>
    </div>
  );
}
