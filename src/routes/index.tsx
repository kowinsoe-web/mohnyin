import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  Eye,
  RefreshCw,
  Wifi,
  WifiOff,
  ShoppingBag,
  Megaphone,
  Phone,
  Ticket,
  TrainFront,
  Bus,
  MapPin,
  Search,
  Coins,
  Zap,
  Fuel,
  LandPlot,
  Scale,
  Laptop,
  Smartphone,
  Flame,
  Calculator,
  ChevronRight,
  Download,
  Clock,
  CalendarDays,
  Volume2,
  ExternalLink,
  Copy,
  Share2,
  X,
  Facebook,
  Archive,
  Compass,
  Play,
  CloudRain,
  Maximize2,
  Minimize2,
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
import { useCached, useOnline, useHydrated, readCache, writeCache } from "@/lib/offline";
import { useVersionCheck } from "@/lib/version";
import { mmNum } from "@/lib/mm";
import { Button } from "@/components/ui/button";
import { MarqueeBar } from "@/components/app/MarqueeBar";
import { ScheduleSection } from "@/components/app/ScheduleSection";
import { LiveBoard } from "@/components/app/LiveBoard";
import { NotificationsBell } from "@/components/app/NotificationsSection";
import { AudioSection } from "@/components/app/AudioSection";
import { RouteNewsSection } from "@/components/app/RouteNewsSection";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "မိုးညှင်း-မြစ်ကြီးနား-မိုးညှင်းရထားခရီးစဥ် | အချိန်ဇယားနှင့် လက်မှတ်ခ" },
      {
        name: "description",
        content:
          "မိုးညှင်း-မြစ်ကြီးနား-မိုးညှင်းရထားခရီးစဥ် အချိန်ဇယား၊ လက်မှတ်ခ၊ DEMU နှင့် အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား။",
      },
      { property: "og:title", content: "မိုးညှင်း-မြစ်ကြီးနား-မိုးညှင်းရထားခရီးစဥ် | အချိန်ဇယားနှင့် လက်မှတ်ခ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "မိုးညှင်း-မြစ်ကြီးနား-မိုးညှင်းရထားခရီးစဥ် အချိန်ဇယား၊ လက်မှတ်ခ၊ DEMU နှင့် အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား။",
      },
    ],
  }),
  component: Home,
});

const FB_PAGE_URL = "https://www.facebook.com/DistrictGuideApp";
const GUIDE_FB_PLUGIN_SRC = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
  FB_PAGE_URL
)}&tabs=timeline&width=500&height=380&small_header=true&adapt_container_width=true&hide_cover=true&show_facepile=false`;

const LATEST_FB_POST_PAGE_URL = "https://www.facebook.com/profile.php?id=61578909734862";
const LATEST_FB_POST_PLUGIN_SRC = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
  LATEST_FB_POST_PAGE_URL
)}&tabs=timeline&width=500&height=380&small_header=true&adapt_container_width=true&hide_cover=true&show_facepile=false`;

const PADAMYAR_FM_LIVE_URL = "https://padamyarfm.com.mm/";
const MRTV4_LIVE_URL = "https://www.pyoneplay.com/livetv/01gt74kf63194hkch7pbsp46he";

const MOEZALA_WEB_URL = "https://www.moezala.gov.mm";
const WEATHER_YT_CHANNEL_URL = "https://www.youtube.com/@studiodmh9534/videos";
const WEATHER_CACHE_KEY = "dmh-weather-latest-yt-v2";

const CNI_YT_CHANNEL_URL = "https://www.youtube.com/@CNITVChannel/videos";
const CNI_CACHE_KEY = "cni-tv-latest-yt-v1";

type WeatherVideoItem = {
  title: string;
  date: string;
  url: string;
  videoId: string;
  thumbnail: string;
};

const DEFAULT_WEATHER_VIDEO: WeatherVideoItem = {
  title: "၁၆-၁၂-၂၀၂၆ ရက်နေ့ နံနက် ၇ နာရီအချိန် မိုးလေဝသ သတင်း",
  date: "16 ဒီဇင်ဘာ",
  url: "https://www.youtube.com/watch?v=07ExmqoyV9w",
  videoId: "07ExmqoyV9w",
  thumbnail: "https://i.ytimg.com/vi/07ExmqoyV9w/hqdefault.jpg",
};

const LATEST_NEWS_LIMIT = 20;

type BreakingNewsItem = {
  id: string;
  title: string;
  title_color: string;
  content: string;
  website_url: string;
  audio_url: string;
  sort_order: number;
  is_visible: boolean;
  created_at?: string;
};

type TravelGuidePost = {
  id: string;
  town: string;
  category: string;
  title: string;
  content: string;
  phones: string[];
  website_url?: string;
  image_url?: string;
};

const DEFAULT_TOWN_ORDER = [
  "မြစ်ကြီးနား",
  "မိုးကောင်း",
  "ဖားကန့်",
  "ဟိုပင်",
  "မိုးညှင်း",
  "ဗန်းမော်",
];

const BREAKING_CACHE_KEY = "update-news-items-v2";
const TRAVEL_GUIDE_CACHE_KEY = "home-travel-guides-v2";

const HEADLINE_CARD_STYLES: Record<
  string,
  { card: string; ring: string; header: string }
> = {
  fuchsia: {
    card: "border-rose-200 bg-gradient-to-br from-rose-50 to-red-50/70 text-rose-800",
    ring: "ring-2 ring-rose-500",
    header: "from-red-600 to-rose-600",
  },
  emerald: {
    card: "border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 text-emerald-800",
    ring: "ring-2 ring-emerald-500",
    header: "from-emerald-600 to-teal-600",
  },
  amber: {
    card: "border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/70 text-amber-900",
    ring: "ring-2 ring-amber-500",
    header: "from-amber-600 to-orange-600",
  },
  blue: {
    card: "border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50/70 text-blue-900",
    ring: "ring-2 ring-blue-500",
    header: "from-blue-600 to-indigo-600",
  },
  rainbow: {
    card: "border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50/70 text-purple-900",
    ring: "ring-2 ring-purple-500",
    header: "from-purple-600 to-pink-600",
  },
};

const SERVICE_COLOR_PALETTE = [
  {
    circleBg: "bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-blue-200",
    labelColor: "text-blue-700",
    pillBg: "bg-blue-50 border-blue-200 text-blue-700",
    dotBg: "bg-blue-500",
  },
  {
    circleBg: "bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-rose-200",
    labelColor: "text-rose-700",
    pillBg: "bg-rose-50 border-rose-200 text-rose-700",
    dotBg: "bg-rose-500",
  },
  {
    circleBg: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-200",
    labelColor: "text-emerald-700",
    pillBg: "bg-emerald-50 border-emerald-200 text-emerald-700",
    dotBg: "bg-emerald-500",
  },
  {
    circleBg: "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-200",
    labelColor: "text-amber-800",
    pillBg: "bg-amber-50 border-amber-200 text-amber-800",
    dotBg: "bg-amber-500",
  },
  {
    circleBg: "bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-purple-200",
    labelColor: "text-purple-700",
    pillBg: "bg-purple-50 border-purple-200 text-purple-700",
    dotBg: "bg-purple-500",
  },
  {
    circleBg: "bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-cyan-200",
    labelColor: "text-cyan-800",
    pillBg: "bg-cyan-50 border-cyan-200 text-cyan-800",
    dotBg: "bg-cyan-500",
  },
  {
    circleBg: "bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white shadow-fuchsia-200",
    labelColor: "text-fuchsia-700",
    pillBg: "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700",
    dotBg: "bg-fuchsia-500",
  },
  {
    circleBg: "bg-gradient-to-br from-lime-500 to-green-600 text-white shadow-lime-200",
    labelColor: "text-green-700",
    pillBg: "bg-lime-50 border-lime-200 text-green-800",
    dotBg: "bg-green-500",
  },
];

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function extractYouTubeId(url: string): string {
  if (!url) return "";
  const m = url.match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : "";
}

function extractTikTokId(url: string): string {
  if (!url) return "";
  const m = url.match(/\/(?:video|photo)\/(\d+)/);
  return m ? m[1] : "";
}

function isValidMyanmarPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 13) return false;
  if (/^0+$/.test(digits)) return false;
  return true;
}

function extractValidPhones(rawPhoneField: unknown, content: string): string[] {
  const found: string[] = [];
  const addIfValid = (candidate: string) => {
    const clean = candidate.trim();
    if (!isValidMyanmarPhone(clean)) return;
    const normalizedDigits = clean.replace(/\D/g, "");
    if (!found.some((existing) => existing.replace(/\D/g, "") === normalizedDigits)) {
      found.push(clean);
    }
  };

  if (rawPhoneField) {
    const parts = String(rawPhoneField).split(/[,/|\n]+/);
    for (const part of parts) addIfValid(part);
  }

  const phoneRegex = /(?:\+?95|09)[\s-]?\d(?:[\s-]?\d){6,9}/g;
  const matches = content.match(phoneRegex);
  if (matches) {
    for (const m of matches) addIfValid(m);
  }

  return found;
}

function renderTextWithLinks(text: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#0d6efd] underline break-all font-semibold"
        >
          {part}
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

type GridMenuItem = {
  key: string;
  to:
    | "/demu"
    | "/bus"
    | "/travel"
    | "/phones"
    | "/public-voice"
    | "/shopping"
    | "/update-news"
    | "/mobile-operators"
    | "/lottery"
    | "/ask-ai"
    | "/gold-calculator"
    | "/electricity-calculator"
    | "/fuel-calculator"
    | "/land-calculator"
    | "/law-sections"
    | "/pc-guide"
    | "/calculations";
  label: string;
  icon: LucideIcon;
};

const FREQUENT_ITEMS: GridMenuItem[] = [
  { key: "phones", to: "/phones", label: "ဖုန်းနံပါတ်များ", icon: Phone },
  { key: "voice", to: "/public-voice", label: "ပြည်သူ့အသံ", icon: Megaphone },
  { key: "shopping", to: "/shopping", label: "ဈေးရောင်း/ဝယ်", icon: ShoppingBag },
  { key: "news", to: "/update-news", label: "BREAKING NEWS", icon: Flame },
  { key: "lottery", to: "/lottery", label: "ထီတိုက်ရန်", icon: Ticket },
  { key: "operators", to: "/mobile-operators", label: "အော်ပရေတာ", icon: Smartphone },
  { key: "gold", to: "/gold-calculator", label: "ရွှေဈေးတွက်", icon: Coins },
  { key: "meter", to: "/electricity-calculator", label: "မီတာခတွက်", icon: Zap },
  { key: "fuel", to: "/fuel-calculator", label: "စက်သုံးဆီ", icon: Fuel },
  { key: "land", to: "/land-calculator", label: "မြေတိုင်းတွက်", icon: LandPlot },
  { key: "law", to: "/law-sections", label: "ဥပဒေရေးရာ", icon: Scale },
  { key: "pc", to: "/pc-guide", label: "PC လမ်းညွှန်", icon: Laptop },
  { key: "more", to: "/calculations", label: "တွက်နည်းစုံ", icon: Calculator },
];

const MM_DAYS = [
  "တနင်္ဂနွေနေ့",
  "တနင်္လာနေ့",
  "အင်္ဂါနေ့",
  "ဗုဒ္ဓဟူးနေ့",
  "ကြာသပတေးနေ့",
  "သောကြာနေ့",
  "စနေနေ့",
];

const MM_MONTHS = [
  "ဇန်နဝါရီ",
  "ဖေဖော်ဝါရီ",
  "မတ်",
  "ဧပြီ",
  "မေ",
  "ဇွန်",
  "ဇူလိုင်",
  "ဩဂုတ်",
  "စက်တင်ဘာ",
  "အောက်တိုဘာ",
  "နိုဝင်ဘာ",
  "ဒီဇင်ဘာ",
];

function getMonthKey(iso?: string): string {
  if (!iso) return "unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "unknown";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatMonthLabel(monthKey: string): string {
  if (monthKey === "unknown") return "အခြားမှတ်တမ်း";
  const [yStr, mStr] = monthKey.split("-");
  const mIdx = Number(mStr) - 1;
  const monthName = MM_MONTHS[mIdx] ?? mStr;
  return `${monthName} ${mmNum(yStr)}`;
}

function formatShortMmDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = mmNum(String(d.getDate()));
  const month = MM_MONTHS[d.getMonth()];
  return `${day} ${month}`;
}

function formatMyanmarClock(d: Date) {
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  const period = h < 12 ? "နံနက်" : h < 17 ? "မွန်းလွဲ" : "ည";
  h = h % 12;
  if (h === 0) h = 12;
  const hh = String(h).padStart(2, "0");
  return `${mmNum(`${hh}:${m}:${s}`)} ${period}`;
}

function formatMyanmarDate(d: Date) {
  const day = mmNum(String(d.getDate()));
  const month = MM_MONTHS[d.getMonth()];
  const year = mmNum(String(d.getFullYear()));
  const weekday = MM_DAYS[d.getDay()];
  return `${day} ${month} ${year} · ${weekday}`;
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

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "မင်္ဂလာ နံနက်ခင်းပါ";
  if (hour < 17) return "မင်္ဂလာ နေ့လယ်ခင်းပါ";
  return "မင်္ဂလာ ညချမ်းပါ";
}

function mapRawTravelRows(rows: Record<string, unknown>[]): TravelGuidePost[] {
  return rows.map((r, idx) => {
    const title = String(r.title ?? r.business_name ?? r.name ?? `လမ်းညွှန် #${idx + 1}`);
    const content = String(r.content ?? r.description ?? r.details ?? r.body ?? "");
    const rawTown = String(r.town ?? r.city ?? r.township ?? r.location ?? "").trim();
    const matchedTown =
      rawTown ||
      DEFAULT_TOWN_ORDER.find((t) => title.includes(t) || content.includes(t)) ||
      "မိုးညှင်း";
    const rawCat = String(r.category ?? r.type ?? r.post_type ?? "").trim();
    const category = rawCat || (title.includes("ကြော်ငြာ") ? "ကြော်ငြာ" : "လမ်းညွှန်");
    const phones = extractValidPhones(r.phone ?? r.contact, `${title}\n${content}`);
    return {
      id: String(r.id ?? `travel-${idx}`),
      town: matchedTown,
      category,
      title,
      content,
      phones,
      website_url: r.website_url
        ? String(r.website_url)
        : r.facebook_url
          ? String(r.facebook_url)
          : r.link
            ? String(r.link)
            : undefined,
      image_url: r.image_url
        ? String(r.image_url)
        : r.photo_url
          ? String(r.photo_url)
          : r.image
            ? String(r.image)
            : undefined,
    };
  });
}

function Home() {
  useVersionCheck();
  const hydrated = useHydrated();
  const online = useOnline();
  const { data, loading, refresh } = useCached<AppBundle>("app-bundle", fetchAppBundle);
  const bundle = data ?? EMPTY;
  const [viewers, setViewers] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [now, setNow] = useState<Date>(() => new Date());
  const [breakingNews, setBreakingNews] = useState<BreakingNewsItem[]>(
    () => readCache<BreakingNewsItem[]>(BREAKING_CACHE_KEY) ?? []
  );
  const [travelPosts, setTravelPosts] = useState<TravelGuidePost[]>(
    () => readCache<TravelGuidePost[]>(TRAVEL_GUIDE_CACHE_KEY) ?? []
  );
  const [selectedTown, setSelectedTown] = useState<string | null>(null);
  const [activeTravelModal, setActiveTravelModal] = useState<TravelGuidePost | null>(null);
  const [openNewsId, setOpenNewsId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("latest");
  const [showGuideFbEmbed, setShowGuideFbEmbed] = useState(false);
  const [showFbEmbed, setShowFbEmbed] = useState(false);
  const [weatherVideo, setWeatherVideo] = useState<WeatherVideoItem>(
    () => readCache<WeatherVideoItem>(WEATHER_CACHE_KEY) ?? DEFAULT_WEATHER_VIDEO
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [playingWeatherVideoId, setPlayingWeatherVideoId] = useState<string | null>(null);
  const [playingMrtv4, setPlayingMrtv4] = useState(false);
  const [mrtv4Expanded, setMrtv4Expanded] = useState(false);
  const [openStarlinkCard, setOpenStarlinkCard] = useState(false);
  const [playingBbcVideoId, setPlayingBbcVideoId] = useState<string | null>(null);
  const [playingCniVideoId, setPlayingCniVideoId] = useState<string | null>(null);
  const [fallbackCniVideo, setFallbackCniVideo] = useState<WeatherVideoItem | null>(
    () => readCache<WeatherVideoItem>(CNI_CACHE_KEY) ?? null
  );
  const [playingMnjVideoId, setPlayingMnjVideoId] = useState<string | null>(null);
  const [playingVomVideoId, setPlayingVomVideoId] = useState<string | null>(null);
  const [playingTbhVideoId, setPlayingTbhVideoId] = useState<string | null>(null);
  const [playingTiktokVideoId, setPlayingTiktokVideoId] = useState<string | null>(null);

  const loadWeatherVideo = useCallback(async () => {
    setWeatherLoading(true);
    try {
      const { data: dbRows } = await (supabase.from("update_news" as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            eq: (col2: string, val2: boolean) => {
              order: (
                col3: string,
                opts: { ascending: boolean }
              ) => {
                limit: (n: number) => Promise<{
                  data: BreakingNewsItem[] | null;
                  error: unknown;
                }>;
              };
            };
          };
        };
      })
        .select("id, title, content, website_url, audio_url, created_at")
        .eq("title_color", "weather")
        .eq("is_visible", true)
        .order("created_at", { ascending: false })
        .limit(1);

      if (Array.isArray(dbRows) && dbRows.length > 0) {
        const row = dbRows[0];
        const vid = extractYouTubeId(row.website_url) || DEFAULT_WEATHER_VIDEO.videoId;
        const item: WeatherVideoItem = {
          title: row.title || DEFAULT_WEATHER_VIDEO.title,
          date: row.created_at ? formatShortMmDate(row.created_at) : DEFAULT_WEATHER_VIDEO.date,
          url: normalizeExternalUrl(row.website_url) || `https://www.youtube.com/watch?v=${vid}`,
          videoId: vid,
          thumbnail:
            row.audio_url?.trim() ||
            (vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : DEFAULT_WEATHER_VIDEO.thumbnail),
        };
        setWeatherVideo(item);
        writeCache(WEATHER_CACHE_KEY, item);
        return;
      }

      const proxies = [
        `https://api.allorigins.win/raw?url=${encodeURIComponent(WEATHER_YT_CHANNEL_URL)}`,
        `https://corsproxy.io/?${encodeURIComponent(WEATHER_YT_CHANNEL_URL)}`,
      ];

      for (const proxyUrl of proxies) {
        try {
          const res = await fetch(proxyUrl);
          if (!res.ok) continue;
          const html = await res.text();
          if (!html || html.length < 500) continue;

          const vidMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
          if (vidMatch?.[1]) {
            const vid = vidMatch[1];
            const titleMatch = html.match(
              new RegExp(
                `"videoId":"${vid}".*?"title":\\{"runs":\\[\\{"text":"([^"]+)"`,
                "s"
              )
            );
            const rawTitle = titleMatch?.[1]
              ? titleMatch[1].replace(/\\u0026/g, "&")
              : DEFAULT_WEATHER_VIDEO.title;

            const item: WeatherVideoItem = {
              title: rawTitle,
              date: "",
              url: `https://www.youtube.com/watch?v=${vid}`,
              videoId: vid,
              thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
            };
            setWeatherVideo(item);
            writeCache(WEATHER_CACHE_KEY, item);
            return;
          }
        } catch {
          // Try next proxy
        }
      }
    } catch {
      // Keep current or cached video
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const loadCniChannelVideo = useCallback(async () => {
    try {
      const proxies = [
        `https://api.allorigins.win/raw?url=${encodeURIComponent(CNI_YT_CHANNEL_URL)}`,
        `https://corsproxy.io/?${encodeURIComponent(CNI_YT_CHANNEL_URL)}`,
      ];

      for (const proxyUrl of proxies) {
        try {
          const res = await fetch(proxyUrl);
          if (!res.ok) continue;
          const html = await res.text();
          if (!html || html.length < 500) continue;

          const vidMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
          if (vidMatch?.[1]) {
            const vid = vidMatch[1];
            const titleMatch = html.match(
              new RegExp(
                `"videoId":"${vid}".*?"title":\\{"runs":\\[\\{"text":"([^"]+)"`,
                "s"
              )
            );
            const rawTitle = titleMatch?.[1]
              ? titleMatch[1].replace(/\\u0026/g, "&")
              : "CNI TV Channel · နောက်ဆုံးရ သတင်းဗီဒီယို";

            const item: WeatherVideoItem = {
              title: rawTitle,
              date: "",
              url: `https://www.youtube.com/watch?v=${vid}`,
              videoId: vid,
              thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
            };
            setFallbackCniVideo(item);
            writeCache(CNI_CACHE_KEY, item);
            return;
          }
        } catch {
          // Try next proxy
        }
      }
    } catch {
      // Keep cache
    }
  }, []);

  useEffect(() => {
    void loadWeatherVideo();
    void loadCniChannelVideo();
  }, [loadWeatherVideo, loadCniChannelVideo]);

  const loadTravelPosts = useCallback(async () => {
    const candidateTables = [
      "travel_guides",
      "travel_ads",
      "travel_posts",
      "guides",
      "directory_posts",
      "posts",
    ];
    for (const tableName of candidateTables) {
      try {
        const { data: rows, error } = await (supabase.from(tableName as never) as unknown as {
          select: (cols: string) => {
            order: (
              col: string,
              opts: { ascending: boolean }
            ) => Promise<{ data: Record<string, unknown>[] | null; error: unknown }>;
          };
        })
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(rows) && rows.length > 0) {
          const visibleRows = rows.filter(
            (r) => r.is_visible !== false && r.is_approved !== false && r.status !== "rejected"
          );
          if (visibleRows.length > 0) {
            const mapped = mapRawTravelRows(visibleRows);
            setTravelPosts(mapped);
            writeCache(TRAVEL_GUIDE_CACHE_KEY, mapped);
            return;
          }
        }
      } catch {
        // Try next table
      }
    }
  }, []);

  const loadBreakingNews = useCallback(async () => {
    try {
      const { data: rows, error } = await (supabase.from("update_news" as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: boolean) => {
            order: (
              col: string,
              opts: { ascending: boolean }
            ) => Promise<{
              data: BreakingNewsItem[] | null;
              error: unknown;
            }>;
          };
        };
      })
        .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible, created_at")
        .eq("is_visible", true)
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(rows)) {
        setBreakingNews(rows);
        writeCache(BREAKING_CACHE_KEY, rows);
      }
    } catch {
      // Keep offline cache
    }
  }, []);

  useEffect(() => {
    void loadBreakingNews();
    void loadTravelPosts();
  }, [loadBreakingNews, loadTravelPosts]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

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
        void loadBreakingNews();
        void loadTravelPosts();
        void loadWeatherVideo();
        void loadCniChannelVideo();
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
  }, [refresh, loadBreakingNews, loadTravelPosts, loadWeatherVideo, loadCniChannelVideo]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const unsubNotif = subscribeNotifications(() => {
      void refresh();
    });
    const channel = supabase
      .channel("home-breaking-news-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "update_news" }, () => {
        void loadBreakingNews();
        void loadWeatherVideo();
      })
      .subscribe();
    return () => {
      unsubNotif();
      void supabase.removeChannel(channel);
    };
  }, [refresh, loadBreakingNews, loadWeatherVideo]);

  const effectiveTravelPosts = useMemo(() => {
    if (travelPosts.length > 0) return travelPosts;
    if (bundle.posts && bundle.posts.length > 0) {
      return mapRawTravelRows(bundle.posts as unknown as Record<string, unknown>[]);
    }
    return [];
  }, [travelPosts, bundle.posts]);

  const townTabs = useMemo(() => {
    const allTowns = new Set<string>(DEFAULT_TOWN_ORDER);
    for (const p of effectiveTravelPosts) {
      if (p.town) allTowns.add(p.town);
    }
    return Array.from(allTowns);
  }, [effectiveTravelPosts]);

  const filteredTravelPosts = useMemo(() => {
    if (!selectedTown) return [];
    return effectiveTravelPosts.filter((p) => p.town === selectedTown);
  }, [effectiveTravelPosts, selectedTown]);

  const latestBbcVideo = useMemo(() => {
    return breakingNews.find((item) => item.title_color === "bbc") ?? null;
  }, [breakingNews]);

  const latestCniVideo = useMemo(() => {
    const fromDb = breakingNews.find((item) => item.title_color === "cni") ?? null;
    if (fromDb) return fromDb;
    if (fallbackCniVideo) {
      return {
        id: "cni-channel-latest",
        title: fallbackCniVideo.title,
        title_color: "cni",
        content: "",
        website_url: fallbackCniVideo.url,
        audio_url: fallbackCniVideo.thumbnail,
        sort_order: 0,
        is_visible: true,
        created_at: fallbackCniVideo.date,
      } satisfies BreakingNewsItem;
    }
    return null;
  }, [breakingNews, fallbackCniVideo]);

  const latestMnjVideo = useMemo(() => {
    return breakingNews.find((item) => item.title_color === "mnj") ?? null;
  }, [breakingNews]);

  const latestVomVideo = useMemo(() => {
    return breakingNews.find((item) => item.title_color === "vom") ?? null;
  }, [breakingNews]);

  const latestTbhVideo = useMemo(() => {
    return breakingNews.find((item) => item.title_color === "tbh") ?? null;
  }, [breakingNews]);

  const latestTiktokPost = useMemo(() => {
    return breakingNews.find((item) => item.title_color === "tiktok") ?? null;
  }, [breakingNews]);

  const bbcYouTubeId = useMemo(() => {
    return latestBbcVideo ? extractYouTubeId(latestBbcVideo.website_url) : "";
  }, [latestBbcVideo]);

  const cniYouTubeId = useMemo(() => {
    return latestCniVideo ? extractYouTubeId(latestCniVideo.website_url) : "";
  }, [latestCniVideo]);

  const mnjYouTubeId = useMemo(() => {
    return latestMnjVideo ? extractYouTubeId(latestMnjVideo.website_url) : "";
  }, [latestMnjVideo]);

  const vomYouTubeId = useMemo(() => {
    return latestVomVideo ? extractYouTubeId(latestVomVideo.website_url) : "";
  }, [latestVomVideo]);

  const tbhYouTubeId = useMemo(() => {
    return latestTbhVideo ? extractYouTubeId(latestTbhVideo.website_url) : "";
  }, [latestTbhVideo]);

  const tiktokVideoId = useMemo(() => {
    return latestTiktokPost ? extractTikTokId(latestTiktokPost.website_url) : "";
  }, [latestTiktokPost]);

  const regularBreakingNews = useMemo(() => {
    return breakingNews.filter(
      (item) =>
        item.title_color !== "bbc" &&
        item.title_color !== "cni" &&
        item.title_color !== "mnj" &&
        item.title_color !== "vom" &&
        item.title_color !== "tbh" &&
        item.title_color !== "tiktok" &&
        item.title_color !== "weather"
    );
  }, [breakingNews]);

  const monthGroups = useMemo(() => {
    const map = new Map<string, BreakingNewsItem[]>();
    for (const item of regularBreakingNews) {
      const key = getMonthKey(item.created_at);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([key, items]) => ({
      key,
      label: formatMonthLabel(key),
      items,
    }));
  }, [regularBreakingNews]);

  const displayedNews = useMemo(() => {
    if (selectedMonth === "latest") {
      return regularBreakingNews.slice(0, LATEST_NEWS_LIMIT);
    }
    const found = monthGroups.find((g) => g.key === selectedMonth);
    return found ? found.items : regularBreakingNews.slice(0, LATEST_NEWS_LIMIT);
  }, [regularBreakingNews, selectedMonth, monthGroups]);

  const filteredItems = searchQuery.trim()
    ? FREQUENT_ITEMS.filter((i) => i.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : FREQUENT_ITEMS;

  const scrollToSchedule = () => {
    document.getElementById("schedule-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const fallbackKeys = Object.keys(HEADLINE_CARD_STYLES);

  function handleBreakingCardClick(item: BreakingNewsItem) {
    const hasContent = Boolean(item.content?.trim());
    const hasAudio = Boolean(item.audio_url?.trim());
    const hasUrl = Boolean(item.website_url?.trim());

    if (hasUrl && !hasContent && !hasAudio) {
      const target = normalizeExternalUrl(item.website_url);
      if (target) window.open(target, "_blank", "noopener,noreferrer");
      return;
    }

    setOpenNewsId((prev) => (prev === item.id ? null : item.id));
  }

  async function handleCopyNews(item: BreakingNewsItem) {
    const text = [
      `🚨 BREAKING NEWS — ${item.title}`,
      item.content?.trim() ? `\n${item.content.trim()}` : null,
      item.website_url?.trim() ? `\n🔗 ${normalizeExternalUrl(item.website_url)}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("စာသားကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShareNews(item: BreakingNewsItem) {
    const text = [
      `🚨 BREAKING NEWS — ${item.title}`,
      item.content?.trim() ? `\n${item.content.trim()}` : null,
      item.website_url?.trim() ? `\n🔗 ${normalizeExternalUrl(item.website_url)}` : null,
    ]
      .filter(Boolean)
      .join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyNews(item);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#d8ecff] via-[#eef6ff] to-[#f5f8fc] pb-12 text-slate-800">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#d8ecff]/90 backdrop-blur-md px-3.5 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex size-9 items-center justify-center rounded-full bg-white shadow-sm text-lg">
              🚆
            </div>
            <span className="text-sm font-bold text-[#0b3c78] tracking-tight">
              {getGreeting()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-1 max-w-[230px] sm:max-w-xs justify-end">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ဝန်ဆောင်မှု ရှာဖွေရန်..."
                className="w-full rounded-full bg-white/85 border border-blue-200/80 pl-3.5 pr-8 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 shadow-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <Search className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#0b5ed7]" />
            </div>
            {hydrated ? <NotificationsBell rows={bundle.notifications} /> : null}
          </div>
        </div>
      </header>

      <MarqueeBar items={bundle.marquees} position="top" />

      <main className="mx-auto max-w-3xl space-y-4 px-3.5 pt-1">
        {/* 1. Royal Blue Hero Card */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0052d4] via-[#0d6efd] to-[#003b99] p-5 text-white shadow-lg shadow-blue-900/15">
          <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-white/10 blur-xl" />
          <div className="pointer-events-none absolute -bottom-14 left-10 size-40 rounded-full bg-cyan-300/15 blur-xl" />

          <div className="relative flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-blue-100">
              <span>မိုးညှင်း-မြစ်ကြီးနား-မိုးညှင်းရထားခရီးစဥ်</span>
              <Eye className="size-3.5 shrink-0 text-blue-200" />
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-xs px-2.5 py-1 text-[11px] font-semibold text-white border border-white/20">
                {online ? (
                  <>
                    <Wifi className="size-3 text-emerald-300" />
                    <span>Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="size-3 text-amber-300" />
                    <span>Offline</span>
                  </>
                )}
                <ChevronRight className="size-3 opacity-80" />
              </div>

              {hydrated ? (
                <div className="text-right leading-tight">
                  <div className="flex items-center justify-end gap-1 text-xs font-extrabold text-amber-200 drop-shadow-xs">
                    <Clock className="size-3 shrink-0" />
                    <span>{formatMyanmarClock(now)}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] sm:text-[11px] font-medium text-blue-100">
                    <CalendarDays className="size-3 shrink-0 opacity-85" />
                    <span>{formatMyanmarDate(now)}</span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="relative mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {viewers === null ? "…" : mmNum(viewers.toLocaleString("en-US"))}
            </span>
            <span className="text-sm font-semibold text-blue-100">ဦး ကြည့်ရှုပြီး</span>
          </div>

          <div className="relative mt-2.5 flex items-center justify-between text-xs text-blue-100/90">
            <span>ရထားအချိန်ဇယား · ဘူတာစာရင်း · လက်မှတ်ခ</span>
            <button
              type="button"
              onClick={() => {
                void refresh();
                void loadBreakingNews();
                void loadTravelPosts();
                void loadWeatherVideo();
                void loadCniChannelVideo();
              }}
              disabled={loading}
              className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-white/25 transition"
            >
              <RefreshCw className={`size-3 ${loading ? "animate-spin" : ""}`} />
              <span>ပြန်စစ်ရန်</span>
            </button>
          </div>
        </section>

        {/* 2. Quick 4-Action White Bar */}
        <section className="rounded-2xl bg-white/90 backdrop-blur-xs px-2 py-4 shadow-sm border border-blue-100/80">
          <div className="grid grid-cols-4 gap-1 text-center">
            <button
              type="button"
              onClick={scrollToSchedule}
              className="group flex flex-col items-center gap-2 focus:outline-none"
            >
              <div className="flex size-11 items-center justify-center rounded-xl bg-[#eef6ff] text-[#0d6efd] transition group-hover:scale-105 group-active:scale-95">
                <TrainFront className="size-5 stroke-[2.2]" />
              </div>
              <span className="text-xs font-bold text-slate-700">ရထားဇယား</span>
            </button>

            <Link to="/demu" className="group flex flex-col items-center gap-2">
              <div className="flex size-11 items-center justify-center rounded-xl bg-[#eef6ff] text-[#0d6efd] transition group-hover:scale-105 group-active:scale-95">
                <Ticket className="size-5 stroke-[2.2]" />
              </div>
              <span className="text-xs font-bold text-slate-700">DEMU ရထား</span>
            </Link>

            <Link to="/bus" className="group flex flex-col items-center gap-2">
              <div className="flex size-11 items-center justify-center rounded-xl bg-[#eef6ff] text-[#0d6efd] transition group-hover:scale-105 group-active:scale-95">
                <Bus className="size-5 stroke-[2.2]" />
              </div>
              <span className="text-xs font-bold text-slate-700">အဝေးပြေးကား</span>
            </Link>

            <Link to="/travel" className="group flex flex-col items-center gap-2">
              <div className="flex size-11 items-center justify-center rounded-xl bg-[#eef6ff] text-[#0d6efd] transition group-hover:scale-105 group-active:scale-95">
                <MapPin className="size-5 stroke-[2.2]" />
              </div>
              <span className="text-xs font-bold text-slate-700">ခရီးလမ်းညွှန်</span>
            </Link>
          </div>
        </section>

        {/* 3. Train Schedule & Search */}
        <section id="schedule-section" className="space-y-3 pt-1">
          <div className="flex items-center gap-2 px-1">
            <span className="h-4 w-1 rounded-full bg-[#0d6efd]" />
            <h2 className="text-sm font-extrabold text-[#0b3c78]">
              ရထားအချိန်ဇယားနှင့် လက်မှတ်ခ
            </h2>
          </div>
          <ScheduleSection trains={bundle.trains} stations={bundle.stations} />
          <LiveBoard
            trains={bundle.trains}
            notices={bundle.liveNotices}
            settings={bundle.liveSettings}
          />
        </section>

        {/* 4. Frequent Services */}
        <section className="overflow-hidden rounded-2xl bg-white/95 px-3.5 py-4 shadow-sm border border-blue-100/80">
          <style>{`
            @keyframes servicesMarqueeScroll {
              0% { transform: translateX(0%); }
              100% { transform: translateX(-50%); }
            }
            .animate-services-marquee {
              display: flex;
              width: max-content;
              animation: servicesMarqueeScroll 26s linear infinite;
            }
            .animate-services-marquee:hover,
            .animate-services-marquee:active {
              animation-play-state: paused;
            }
          `}</style>

          <div className="mb-3 flex flex-col items-center">
            <h2 className="text-sm font-extrabold text-slate-800">အသုံးများသော</h2>
            <span className="mt-1 h-1 w-8 rounded-full bg-gradient-to-r from-[#0d6efd] via-purple-600 to-rose-500" />
          </div>

          {filteredItems.length > 0 ? (
            <div className="relative mb-4 overflow-hidden rounded-xl border border-slate-100 bg-slate-50/80 py-2">
              <div className="animate-services-marquee gap-2 px-2">
                {[...filteredItems, ...filteredItems].map((item, idx) => {
                  const palette =
                    SERVICE_COLOR_PALETTE[idx % SERVICE_COLOR_PALETTE.length];
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`${item.key}-marquee-${idx}`}
                      to={item.to}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold shadow-2xs transition active:scale-95 ${palette.pillBg}`}
                    >
                      <span
                        className={`flex size-4 items-center justify-center rounded-full text-white ${palette.dotBg}`}
                      >
                        <Icon className="size-2.5" />
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-4 gap-y-5 gap-x-1.5 text-center">
            {filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const palette =
                SERVICE_COLOR_PALETTE[idx % SERVICE_COLOR_PALETTE.length];
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  className="group flex flex-col items-center gap-2"
                >
                  <div
                    className={`flex size-11 items-center justify-center rounded-full shadow-sm transition group-hover:scale-105 group-active:scale-95 ${palette.circleBg}`}
                  >
                    <Icon className="size-5 stroke-[2.2]" />
                  </div>
                  <span
                    className={`line-clamp-2 text-[11px] sm:text-xs font-bold leading-tight ${palette.labelColor}`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 5. အသံလွှင့် ကြေညာချက်များ & Radio Live */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-[#0d6efd]" />
              <h2 className="text-sm font-extrabold text-[#0b3c78]">
                အသံလွှင့် ကြေညာချက်များ &amp; Radio Live
              </h2>
            </div>
            <a
              href={PADAMYAR_FM_LIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-rose-700"
            >
              <span>ပတ္တမြား FM Live</span>
              <ExternalLink className="size-3" />
            </a>
          </div>

          <div className="overflow-hidden rounded-2xl border border-rose-200/90 bg-white p-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-red-600 text-white shadow-xs">
                  <Volume2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                      <span className="size-1.5 rounded-full bg-rose-600 animate-pulse" />
                      LIVE
                    </span>
                    <h3 className="truncate text-sm font-extrabold text-slate-900">
                      ပတ္တမြား FM (Padamyar FM)
                    </h3>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">
                    တိုက်ရိုက် အသံလွှင့် နားဆင်ရန်
                  </p>
                </div>
              </div>

              <a
                href={PADAMYAR_FM_LIVE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0d6efd] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition active:scale-95 hover:bg-[#0b5ed7]"
              >
                <Play className="size-3.5 fill-white" />
                <span>နားဆင်ရန်</span>
              </a>
            </div>
          </div>

          {bundle.audios.length > 0 ? <AudioSection audios={bundle.audios} /> : null}
        </section>

        {bundle.routeNews && bundle.routeNews.length > 0 ? (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 px-1">
              <span className="h-4 w-1 rounded-full bg-[#0d6efd]" />
              <h2 className="text-sm font-extrabold text-[#0b3c78]">လမ်းကြောင်းဆိုင်ရာ သတင်းများ</h2>
            </div>
            <RouteNewsSection rows={bundle.routeNews} />
          </section>
        ) : null}

        {/* 6. Bottom Full-Width Button: Mobile 📱 APPရယူပါ */}
        <div className="pt-2">
          <Link
            to="/app-update"
            className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#0052d4] via-[#0d6efd] to-[#0077ff] px-5 py-4 text-white shadow-lg shadow-blue-900/15 transition active:scale-[0.98] hover:opacity-95"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Download className="size-5 shrink-0" />
              </div>
              <div className="text-left">
                <p className="text-base font-extrabold tracking-wide drop-shadow-xs">
                  Mobile 📱 APPရယူပါ
                </p>
                <p className="text-xs text-blue-100">
                  အင်တာနက်မလိုဘဲ အော့ဖ်လိုင်း (Offline) အသုံးပြုနိုင်ရန် ဒေါင်းလုဒ်ရယူပါ
                </p>
              </div>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/20">
              <ChevronRight className="size-4" />
            </div>
          </Link>
        </div>

        {/* 7. မိုးညှင်းခရိုင်လမ်းညွှန် Card */}
        <section className="overflow-hidden rounded-2xl border border-blue-200/90 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-[#eef6ff] via-white to-[#f3e8ff] px-4 py-3 border-b border-blue-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1877f2] to-[#0a4dc2] text-white shadow-xs">
                <Facebook className="size-5" />
              </div>
              <h2 className="bg-gradient-to-r from-[#0d6efd] via-[#6d28d9] to-[#db2777] bg-clip-text text-sm sm:text-base font-extrabold leading-snug text-transparent">
                မိုးညှင်းခရိုင်လမ်းညွှန်
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGuideFbEmbed((v) => !v)}
                className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0b3c78] hover:bg-blue-50 transition"
              >
                {showGuideFbEmbed ? "ပိတ်ရန်" : "ဒီမှာဖွင့်ကြည့်ရန်"}
              </button>
              <a
                href={FB_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-full bg-[#1877f2] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-95"
              >
                <span>ကြည့်ရန်</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>

          {showGuideFbEmbed ? (
            <div className="bg-slate-50 p-2">
              {hydrated && online ? (
                <div className="flex justify-center overflow-hidden rounded-xl bg-white">
                  <iframe
                    title="မိုးညှင်းခရိုင်လမ်းညွှန် Facebook Page"
                    src={GUIDE_FB_PLUGIN_SRC}
                    width="500"
                    height="380"
                    className="w-full max-w-[500px] border-0"
                    scrolling="no"
                    frameBorder="0"
                    allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  />
                </div>
              ) : (
                <p className="py-4 text-center text-xs text-slate-600">
                  အင်တာနက် ချိတ်ဆက်ထားမှသာ တိုက်ရိုက် ဖွင့်ကြည့်နိုင်ပါမည်။
                </p>
              )}
            </div>
          ) : null}
        </section>

        {/* 8. လျှပ်စစ်မီးသတင်း Card */}
        <section className="overflow-hidden rounded-2xl border border-amber-200/90 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-amber-50 via-yellow-50/70 to-orange-50/60 px-4 py-3 border-b border-amber-100">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
                <Zap className="size-5" />
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-amber-900">
                လျှပ်စစ်မီးသတင်း
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFbEmbed((v) => !v)}
                className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-50 transition"
              >
                {showFbEmbed ? "ပိတ်ရန်" : "ဒီမှာဖွင့်ကြည့်ရန်"}
              </button>
              <a
                href={LATEST_FB_POST_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-full bg-[#1877f2] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-95"
              >
                <span>ကြည့်ရန်</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>

          {showFbEmbed ? (
            <div className="bg-slate-50 p-2">
              {hydrated && online ? (
                <div className="flex justify-center overflow-hidden rounded-xl bg-white">
                  <iframe
                    title="လျှပ်စစ်မီးသတင်း Facebook Page"
                    src={LATEST_FB_POST_PLUGIN_SRC}
                    width="500"
                    height="380"
                    className="w-full max-w-[500px] border-0"
                    scrolling="no"
                    frameBorder="0"
                    allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  />
                </div>
              ) : (
                <p className="py-4 text-center text-xs text-slate-600">
                  အင်တာနက် ချိတ်ဆက်ထားမှသာ တိုက်ရိုက် ဖွင့်ကြည့်နိုင်ပါမည်။
                </p>
              )}
            </div>
          ) : null}
        </section>

        {/* 8.5 မိုးလေဝသ Card */}
        <section className="overflow-hidden rounded-2xl border border-sky-200/90 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-sky-50 via-cyan-50/70 to-blue-50/60 px-4 py-3 border-b border-sky-100">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-xs">
                <CloudRain className="size-5" />
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-sky-950">
                မိုးလေဝသ
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void loadWeatherVideo()}
                disabled={weatherLoading}
                aria-label="ပြန်စစ်ရန်"
                className="rounded-full border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-50 transition"
              >
                <RefreshCw className={`size-3.5 ${weatherLoading ? "animate-spin" : ""}`} />
              </button>
              <a
                href={MOEZALA_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-full border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-50 transition"
              >
                <span>Website</span>
                <ExternalLink className="size-3" />
              </a>
              <a
                href={WEATHER_YT_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-sky-700 transition"
              >
                <span>YouTube</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>

          <div className="p-3 space-y-2.5">
            {weatherVideo.videoId && playingWeatherVideoId === weatherVideo.videoId ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                <iframe
                  title={weatherVideo.title}
                  src={`https://www.youtube.com/embed/${weatherVideo.videoId}?autoplay=1&rel=0`}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (weatherVideo.videoId) {
                    setPlayingWeatherVideoId(weatherVideo.videoId);
                  } else {
                    window.open(weatherVideo.url, "_blank", "noopener,noreferrer");
                  }
                }}
                className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-xs focus:outline-none"
              >
                {weatherVideo.thumbnail ? (
                  <img
                    src={weatherVideo.thumbnail}
                    alt={weatherVideo.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                  />
                ) : null}
                <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                  <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                    <Play className="ml-0.5 size-7 fill-white" />
                  </div>
                </div>
                <span className="absolute top-2.5 left-2.5 rounded-md bg-sky-700/95 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  မိုးလေဝသ
                </span>
                <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                  နှိပ်၍ ဖွင့်ကြည့်ရန်
                </span>
              </button>
            )}

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                  {weatherVideo.title}
                </h3>
                {weatherVideo.date ? (
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {weatherVideo.date}
                  </p>
                ) : null}
              </div>
              <a
                href={weatherVideo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex shrink-0 items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-sky-700"
              >
                <span>ကြည့်ရန်</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </section>

        {/* 9. လမ်းညွှန် & ကြော်ငြာ */}
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <Compass className="size-3.5" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight text-emerald-800">
                လမ်းညွှန် & ကြော်ငြာ
              </h2>
            </div>
            <Link
              to="/travel"
              className="flex items-center gap-0.5 text-xs font-extrabold text-emerald-700 hover:underline"
            >
              <span>အားလုံးကြည့်ရန်</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {townTabs.map((town) => {
              const active = selectedTown === town;
              return (
                <button
                  key={town}
                  type="button"
                  onClick={() => setSelectedTown((prev) => (prev === town ? null : town))}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left transition active:scale-[0.98] ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                      : "border-emerald-200/90 bg-white text-emerald-900 shadow-2xs hover:bg-emerald-50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      <MapPin className="size-3.5" />
                    </span>
                    <span className="truncate text-sm font-extrabold">{town}</span>
                  </div>
                  <ChevronRight
                    className={`size-4 shrink-0 transition-transform ${
                      active ? "rotate-90 text-white" : "text-emerald-600"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {selectedTown ? (
            <div className="space-y-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-extrabold text-emerald-900">
                  📍 {selectedTown} လမ်းညွှန် & ကြော်ငြာများ
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTown(null)}
                  className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-2xs hover:bg-slate-100"
                >
                  ပိတ်ရန်
                </button>
              </div>

              {filteredTravelPosts.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {filteredTravelPosts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => setActiveTravelModal(post)}
                      className="group flex flex-col justify-between rounded-2xl border border-emerald-200/90 bg-white p-3.5 text-left shadow-sm transition active:scale-[0.98] hover:shadow-md"
                    >
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                          <MapPin className="size-3 shrink-0" />
                          <span>{post.town}</span>
                        </span>

                        <h3 className="mt-2 line-clamp-2 text-sm font-extrabold leading-snug text-slate-900">
                          {post.title}
                        </h3>

                        {post.content ? (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {post.content}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-3 flex items-center justify-between pt-1 text-xs font-extrabold text-emerald-700">
                        <span>{post.category}</span>
                        <ChevronRight className="size-3.5 opacity-80 transition group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-100 bg-white p-4 text-center text-xs font-semibold text-slate-500">
                  {selectedTown} မြို့အတွက် လမ်းညွှန် & ကြော်ငြာ မရှိသေးပါ။
                </div>
              )}
            </div>
          ) : null}
        </section>

        {/* 10. BREAKING NEWS */}
        {regularBreakingNews.length > 0 ? (
          <section className="space-y-3 pt-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-red-600 text-white shadow-xs">
                  <Flame className="size-3.5" />
                </span>
                <h2 className="text-sm font-extrabold tracking-wide text-red-700">
                  BREAKING NEWS
                </h2>
              </div>
              <Link
                to="/update-news"
                className="flex items-center gap-0.5 text-xs font-bold text-[#0d6efd] hover:underline"
              >
                <span>အားလုံးကြည့်ရန်</span>
                <ChevronRight className="size-3.5" />
              </Link>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setSelectedMonth("latest");
                  setOpenNewsId(null);
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                  selectedMonth === "latest"
                    ? "bg-red-600 text-white shadow-xs"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                နောက်ဆုံး {mmNum(String(Math.min(regularBreakingNews.length, LATEST_NEWS_LIMIT)))} ပုဒ်
              </button>

              {monthGroups.map((group) => {
                const active = selectedMonth === group.key;
                return (
                  <button
                    key={group.key}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(group.key);
                      setOpenNewsId(null);
                    }}
                    className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "bg-[#0d6efd] text-white shadow-xs"
                        : "bg-white text-[#0b3c78] border border-blue-200/80 hover:bg-blue-50"
                    }`}
                  >
                    <Archive className="size-3" />
                    <span>{group.label}</span>
                    <span className="opacity-80">({mmNum(String(group.items.length))})</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {displayedNews.map((news, idx) => {
                const isSelected = openNewsId === news.id;
                const styleObj =
                  HEADLINE_CARD_STYLES[news.title_color] ??
                  HEADLINE_CARD_STYLES[fallbackKeys[idx % fallbackKeys.length]];
                const dateLabel = formatShortMmDate(news.created_at);
                return (
                  <Fragment key={news.id}>
                    <button
                      type="button"
                      onClick={() => handleBreakingCardClick(news)}
                      className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left shadow-sm transition active:scale-[0.98] hover:shadow-md ${
                        styleObj.card
                      } ${isSelected ? styleObj.ring : ""}`}
                    >
                      <p className="line-clamp-3 text-xs sm:text-sm font-extrabold leading-snug">
                        {news.title}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-[10px] font-bold opacity-75">
                        <span>
                          #{mmNum(String(idx + 1))}
                          {dateLabel ? ` · ${dateLabel}` : ""}
                        </span>
                        <span className="flex items-center gap-0.5">
                          {isSelected ? "ပိတ်ရန်" : "ဖတ်ရန်"} <ChevronRight className="size-3" />
                        </span>
                      </div>
                    </button>

                    {isSelected ? (
                      <div className="col-span-2 sm:col-span-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
                        <div
                          className={`flex items-center justify-between gap-2 bg-gradient-to-r ${styleObj.header} px-4 py-3 text-white`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Flame className="size-4 shrink-0" />
                            <h3 className="text-xs sm:text-sm font-extrabold leading-snug">
                              {news.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOpenNewsId(null)}
                            aria-label="ပိတ်ရန်"
                            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition"
                          >
                            <X className="size-4" />
                          </button>
                        </div>

                        <div className="space-y-3 p-4">
                          {news.audio_url?.trim() ? (
                            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                              <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#0b3c78]">
                                <Volume2 className="size-4" /> အသံဖိုင် နားဆင်ရန်
                              </p>
                              <audio
                                controls
                                preload="none"
                                src={news.audio_url}
                                className="w-full"
                              />
                            </div>
                          ) : null}

                          {news.content?.trim() ? (
                            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
                              {news.content}
                            </div>
                          ) : null}

                          {news.website_url?.trim() ? (
                            <Button
                              type="button"
                              onClick={() => {
                                const target = normalizeExternalUrl(news.website_url);
                                if (target) window.open(target, "_blank", "noopener,noreferrer");
                              }}
                              className="h-10 w-full gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-xs sm:text-sm font-extrabold text-white"
                            >
                              <ExternalLink className="size-4" /> Website / လင့်ခ်သို့ ဝင်ရောက်ကြည့်ရှုရန်
                            </Button>
                          ) : null}

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="text-xs font-bold"
                              onClick={() => void handleCopyNews(news)}
                            >
                              <Copy className="mr-1.5 size-3.5" /> Copy ကူးမည်
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="text-xs font-bold"
                              onClick={() => void handleShareNews(news)}
                            >
                              <Share2 className="mr-1.5 size-3.5" /> မျှဝေမည်
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </Fragment>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 11. BBC News မြန်မာ (Header မပါဘဲ ကျစ်ကျစ်လျစ်လျစ် ပြသခြင်း) */}
        {latestBbcVideo ? (
          <section className="overflow-hidden rounded-2xl border border-red-200/90 bg-white shadow-sm">
            <div className="p-3 space-y-2.5">
              {bbcYouTubeId && playingBbcVideoId === bbcYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                  <iframe
                    title={latestBbcVideo.title}
                    src={`https://www.youtube.com/embed/${bbcYouTubeId}?autoplay=1&rel=0`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (bbcYouTubeId) {
                      setPlayingBbcVideoId(bbcYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestBbcVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-xs focus:outline-none"
                >
                  <img
                    src={
                      latestBbcVideo.audio_url?.trim() ||
                      (bbcYouTubeId ? `https://i.ytimg.com/vi/${bbcYouTubeId}/hqdefault.jpg` : "")
                    }
                    alt={latestBbcVideo.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-[#bb1919]/90 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    BBC News မြန်မာ
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    နှိပ်၍ ဖွင့်ကြည့်ရန်
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                    {latestBbcVideo.title}
                  </h3>
                  {latestBbcVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortMmDate(latestBbcVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestBbcVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[#bb1919] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* 11.5 CNI TV Channel (@CNITVChannel — BBC YouTube အောက်တွင် ပြသခြင်း) */}
        {latestCniVideo ? (
          <section className="overflow-hidden rounded-2xl border border-rose-200/90 bg-white shadow-sm">
            <div className="p-3 space-y-2.5">
              {cniYouTubeId && playingCniVideoId === cniYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                  <iframe
                    title={latestCniVideo.title}
                    src={`https://www.youtube.com/embed/${cniYouTubeId}?autoplay=1&rel=0`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (cniYouTubeId) {
                      setPlayingCniVideoId(cniYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestCniVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-xs focus:outline-none"
                >
                  <img
                    src={
                      latestCniVideo.audio_url?.trim() ||
                      (cniYouTubeId ? `https://i.ytimg.com/vi/${cniYouTubeId}/hqdefault.jpg` : "")
                    }
                    alt={latestCniVideo.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-[#d90429]/95 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    CNI TV Channel
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    နှိပ်၍ ဖွင့်ကြည့်ရန်
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                    {latestCniVideo.title}
                  </h3>
                  {latestCniVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortMmDate(latestCniVideo.created_at) || latestCniVideo.created_at}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestCniVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[#d90429] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* 12. Myitkyina News Journal (BBC / CNI အောက်တွင် ကျစ်ကျစ်လျစ်လျစ် ပြသခြင်း) */}
        {latestMnjVideo ? (
          <section className="overflow-hidden rounded-2xl border border-emerald-200/90 bg-white shadow-sm">
            <div className="p-3 space-y-2.5">
              {mnjYouTubeId && playingMnjVideoId === mnjYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                  <iframe
                    title={latestMnjVideo.title}
                    src={`https://www.youtube.com/embed/${mnjYouTubeId}?autoplay=1&rel=0`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (mnjYouTubeId) {
                      setPlayingMnjVideoId(mnjYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestMnjVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-xs focus:outline-none"
                >
                  <img
                    src={
                      latestMnjVideo.audio_url?.trim() ||
                      (mnjYouTubeId ? `https://i.ytimg.com/vi/${mnjYouTubeId}/hqdefault.jpg` : "")
                    }
                    alt={latestMnjVideo.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-emerald-700/95 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    Myitkyina News Journal
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    နှိပ်၍ ဖွင့်ကြည့်ရန်
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                    {latestMnjVideo.title}
                  </h3>
                  {latestMnjVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortMmDate(latestMnjVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestMnjVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* 13. Voice Of Myanmar */}
        {latestVomVideo ? (
          <section className="overflow-hidden rounded-2xl border border-blue-200/90 bg-white shadow-sm">
            <div className="p-3 space-y-2.5">
              {vomYouTubeId && playingVomVideoId === vomYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                  <iframe
                    title={latestVomVideo.title}
                    src={`https://www.youtube.com/embed/${vomYouTubeId}?autoplay=1&rel=0`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (vomYouTubeId) {
                      setPlayingVomVideoId(vomYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestVomVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-xs focus:outline-none"
                >
                  <img
                    src={
                      latestVomVideo.audio_url?.trim() ||
                      (vomYouTubeId ? `https://i.ytimg.com/vi/${vomYouTubeId}/hqdefault.jpg` : "")
                    }
                    alt={latestVomVideo.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-[#0b5ed7]/95 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    Voice Of Myanmar
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    နှိပ်၍ ဖွင့်ကြည့်ရန်
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                    {latestVomVideo.title}
                  </h3>
                  {latestVomVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortMmDate(latestVomVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestVomVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[#0b5ed7] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* 14. TBH Labs */}
        {latestTbhVideo ? (
          <section className="overflow-hidden rounded-2xl border border-purple-200/90 bg-white shadow-sm">
            <div className="p-3 space-y-2.5">
              {tbhYouTubeId && playingTbhVideoId === tbhYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-inner">
                  <iframe
                    title={latestTbhVideo.title}
                    src={`https://www.youtube.com/embed/${tbhYouTubeId}?autoplay=1&rel=0`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (tbhYouTubeId) {
                      setPlayingTbhVideoId(tbhYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestTbhVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-xs focus:outline-none"
                >
                  <img
                    src={
                      latestTbhVideo.audio_url?.trim() ||
                      (tbhYouTubeId ? `https://i.ytimg.com/vi/${tbhYouTubeId}/hqdefault.jpg` : "")
                    }
                    alt={latestTbhVideo.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-purple-700/95 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    TBH Labs
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    နှိပ်၍ ဖွင့်ကြည့်ရန်
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                    {latestTbhVideo.title}
                  </h3>
                  {latestTbhVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortMmDate(latestTbhVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestTbhVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-purple-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* 15. District Guide (@mohnyin.com) TikTok */}
        {latestTiktokPost ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
            <div className="p-3 space-y-2.5">
              {tiktokVideoId && playingTiktokVideoId === tiktokVideoId ? (
                <div className="relative mx-auto aspect-[9/16] max-h-[540px] w-full max-w-[325px] overflow-hidden rounded-xl bg-black shadow-inner">
                  <iframe
                    title={latestTiktokPost.title}
                    src={`https://www.tiktok.com/embed/v2/${tiktokVideoId}`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (tiktokVideoId) {
                      setPlayingTiktokVideoId(tiktokVideoId);
                    } else {
                      const target = normalizeExternalUrl(latestTiktokPost.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-zinc-900 to-neutral-800 shadow-xs focus:outline-none"
                >
                  {latestTiktokPost.audio_url?.trim() ? (
                    <img
                      src={latestTiktokPost.audio_url.trim()}
                      alt={latestTiktokPost.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/90">
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-white/10 text-2xl font-black">
                        ♪
                      </div>
                      <span className="text-xs font-extrabold tracking-wide">
                        District Guide (@mohnyin.com)
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-black/85 text-white ring-2 ring-cyan-400 shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-black/85 px-2.5 py-0.5 text-[11px] font-extrabold text-white ring-1 ring-white/20">
                    TikTok · @mohnyin.com
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    နှိပ်၍ ဖွင့်ကြည့်ရန်
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                    {latestTiktokPost.title}
                  </h3>
                  {latestTiktokPost.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortMmDate(latestTiktokPost.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestTiktokPost.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95"
                >
                  <span>TikTok</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* 16. MRTV-4 Live (TikTok Post အောက် — အထဲမှာ ရွှေ့ကြည့်လို့ရပြီး မြင်ကွင်းရှင်းအောင် ပြင်ထားသည်) */}
        <section className="overflow-hidden rounded-2xl border border-indigo-200/90 bg-white shadow-sm">
          <div className="p-3 space-y-2.5">
            {playingMrtv4 ? (
              <div className="space-y-2">
                <div
                  className={`relative w-full overflow-auto rounded-xl bg-black shadow-inner transition-all ${
                    mrtv4Expanded ? "h-[520px] sm:h-[600px]" : "h-[340px] sm:h-[420px]"
                  }`}
                >
                  <iframe
                    title="MRTV-4 Live"
                    src={MRTV4_LIVE_URL}
                    className="h-full min-h-[340px] w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPlayingMrtv4(false);
                        setMrtv4Expanded(false);
                      }}
                      className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700"
                    >
                      ပိတ်ရန်
                    </button>
                    <button
                      type="button"
                      onClick={() => setMrtv4Expanded((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800"
                    >
                      {mrtv4Expanded ? (
                        <>
                          <Minimize2 className="size-3" />
                          <span>ပုံမှန်အရွယ်</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="size-3" />
                          <span>ကျယ်ကြည့်ရန်</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={MRTV4_LIVE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 underline"
                  >
                    <span>PyonePlay တွင် တိုက်ရိုက်ဖွင့်ရန်</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPlayingMrtv4(true)}
                className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-900 shadow-xs focus:outline-none"
              >
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white">
                  <div className="flex size-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition group-hover:scale-110">
                    <Play className="ml-0.5 size-7 fill-white" />
                  </div>
                  <span className="text-sm font-extrabold tracking-wide">
                    MRTV-4 LIVE TV
                  </span>
                </div>
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  <span className="size-1.5 rounded-full bg-white animate-pulse" />
                  LIVE · MRTV-4
                </span>
                <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                  နှိပ်၍ ဖွင့်ကြည့်ရန်
                </span>
              </button>
            )}

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-sm sm:text-base font-extrabold leading-snug text-slate-900">
                  MRTV-4 Live (24-Hour TV Channel)
                </h3>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  pyoneplay.com · အထဲတွင် ရွှေ့ကြည့်နိုင်ပြီး ကျယ်ကြည့်ရန် ခလုတ်ပါရှိသည်
                </p>
              </div>
              <a
                href={MRTV4_LIVE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-indigo-700"
              >
                <span>ကြည့်ရန်</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </section>

        {/* 17. STARLINK wifiကုတ် ဒေတာကျန်ကြည့်ရန် (MRTV-4 အောက်ဆုံး အရောင်အလှ — စာသားသက်သက်၊ လင့်ခ်ဖျောက်ထားသည်) */}
        <section className="overflow-hidden rounded-3xl border border-cyan-300/80 bg-gradient-to-r from-fuchsia-600 via-indigo-600 to-cyan-500 p-[2px] shadow-lg shadow-indigo-900/20">
          <div className="rounded-[22px] bg-slate-950/95 p-4 text-white">
            <button
              type="button"
              onClick={() => setOpenStarlinkCard((v) => !v)}
              className="flex w-full items-center justify-between gap-3 text-left transition active:scale-[0.99]"
            >
              <span className="bg-gradient-to-r from-amber-200 via-pink-300 to-cyan-200 bg-clip-text text-sm sm:text-base font-extrabold leading-snug text-transparent">
                STARLINK wifiကုတ်ဒေတာကျန်ကြည့်ရန်
              </span>
              <span className="shrink-0 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow-xs">
                {openStarlinkCard ? "ပိတ်ရန်" : "ဖွင့်ကြည့်ရန်"}
              </span>
            </button>

            {openStarlinkCard ? (
              <div className="mt-3.5 space-y-3 border-t border-white/15 pt-3.5 text-xs sm:text-sm leading-relaxed">
                <div className="space-y-1 rounded-2xl border border-white/10 bg-white/5 p-3">
                  <p className="font-extrabold text-amber-200">
                    Ruijie စက်များအတွက်
                  </p>
                  <p
                    role="button"
                    tabIndex={0}
                    onClick={() => window.open("http://10.44.77.240:2060/", "_blank", "noopener,noreferrer")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        window.open("http://10.44.77.240:2060/", "_blank", "noopener,noreferrer");
                      }
                    }}
                    className="cursor-pointer select-text break-all font-bold text-cyan-300 transition active:opacity-70"
                  >
                    http://10.44.77.240:2060/
                  </p>
                </div>

                <div className="space-y-1 rounded-2xl border border-white/10 bg-white/5 p-3">
                  <p className="font-extrabold text-pink-200">
                    Mirko wifi စက်များအတွက်
                  </p>
                  <p
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      window.open("https://router-network.com/ip/192-168-88-1", "_blank", "noopener,noreferrer")
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        window.open("https://router-network.com/ip/192-168-88-1", "_blank", "noopener,noreferrer");
                      }
                    }}
                    className="cursor-pointer select-text break-all font-bold text-cyan-300 transition active:opacity-70"
                  >
                    https://router-network.com/ip/192-168-88-1
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      {/* လမ်းညွှန် & ကြော်ငြာ အသေးစိတ် Popup Modal */}
      {activeTravelModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setActiveTravelModal(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/80 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                  <MapPin className="size-3" />
                  <span>{activeTravelModal.town}</span>
                </span>
                <span className="text-xs font-bold text-emerald-800">
                  · {activeTravelModal.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTravelModal(null)}
                aria-label="ပိတ်ရန်"
                className="flex size-8 items-center justify-center rounded-full bg-white text-slate-600 shadow-xs hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {activeTravelModal.image_url ? (
                <img
                  src={activeTravelModal.image_url}
                  alt={activeTravelModal.title}
                  className="max-h-60 w-full rounded-2xl object-cover border border-slate-100"
                />
              ) : null}

              <h3 className="text-base font-extrabold leading-snug text-slate-900">
                {activeTravelModal.title}
              </h3>

              {activeTravelModal.content ? (
                <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
                  {renderTextWithLinks(activeTravelModal.content)}
                </div>
              ) : null}

              {activeTravelModal.phones.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {activeTravelModal.phones.map((ph) => (
                    <a
                      key={ph}
                      href={`tel:${ph.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-extrabold text-[#0d6efd] hover:bg-blue-100 transition"
                    >
                      <Phone className="size-3.5" />
                      <span>ဖုန်းခေါ်ရန် ({ph})</span>
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="border-t border-slate-100 p-4">
              <Link
                to="/travel"
                onClick={() => setActiveTravelModal(null)}
                className="flex w-full items-center justify-center rounded-2xl bg-emerald-600 px-4 py-3 text-center text-sm font-extrabold leading-snug text-white shadow-md hover:bg-emerald-700 transition"
              >
                လမ်းညွှန် & ကြော်ငြာ စာမျက်နှာသို့ သွားရန်
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <MarqueeBar items={bundle.marquees} position="bottom" />
    </div>
  );
}
