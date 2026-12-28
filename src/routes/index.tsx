import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  RefreshCw,
  ShoppingBag,
  Megaphone,
  Phone,
  Ticket,
  Bot,
  TrainFront,
  Bus,
  Compass,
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
  Scale,
  Flame,
  Laptop,
  Smartphone,
  Search,
  Download,
  ChevronRight,
  ExternalLink,
  Calendar,
  Clock,
  Calculator,
  MessageCircle,
  MapPin,
  Volume2,
  Play,
  X,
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
import { fetchTravelPosts, type TravelPost } from "@/lib/travel";
import { TRAVEL_TOWNS, OTHER_TOWN, townOf, phoneLink } from "@/lib/travel-rules";
import { listOutbox } from "@/lib/outbox";
import { useCached, useOnline, useHydrated, readCache, writeCache } from "@/lib/offline";
import { useVersionCheck } from "@/lib/version";
import { mmNum } from "@/lib/mm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MarqueeBar } from "@/components/app/MarqueeBar";
import { ScheduleSection } from "@/components/app/ScheduleSection";
import { LiveBoard } from "@/components/app/LiveBoard";
import { NotificationsBell } from "@/components/app/NotificationsSection";
import { orderedSections } from "@/lib/section-rules";
import { AudioSection } from "@/components/app/AudioSection";
import { RouteNewsSection } from "@/components/app/RouteNewsSection";
import type { UpdateNewsItem } from "@/components/app/UpdateNewsPage";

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
  | "/mobile-operators"
  | "/update-news";

type GridNavItem = {
  key: string;
  to: AppRoutePath;
  label: string;
  icon: LucideIcon;
};

const SECTION_LINKS: Record<
  string,
  {
    to: AppRoutePath;
    icon: LucideIcon;
    shortLabel?: string;
  }
> = {
  phones: { to: "/phones", icon: Phone, shortLabel: "ဖုန်းနံပါတ်များ" },
  voice: { to: "/public-voice", icon: Megaphone, shortLabel: "ပြည်သူ့အသံ" },
  shopping: { to: "/shopping", icon: ShoppingBag, shortLabel: "ဈေးရောင်း / ဝယ်" },
  breaking_news: { to: "/update-news", icon: Flame, shortLabel: "BREAKING NEWS" },
  lottery: { to: "/lottery", icon: Ticket, shortLabel: "ထီတိုက်ရန်" },
  mobile_operators: { to: "/mobile-operators", icon: Smartphone, shortLabel: "အော်ပရေတာ" },
  gold_calculator: { to: "/gold-calculator", icon: Coins, shortLabel: "ရွှေဈေးတွက်" },
  electricity_calculator: { to: "/electricity-calculator", icon: Zap, shortLabel: "မီတာခတွက်" },
  fuel_calculator: { to: "/fuel-calculator", icon: Fuel, shortLabel: "စက်သုံးဆီ" },
  land_calculator: { to: "/land-calculator", icon: LandPlot, shortLabel: "မြေတိုင်းတွက်" },
  law_sections: { to: "/law-sections", icon: Scale, shortLabel: "ဥပဒေရေးရာ" },
  pc_guide: { to: "/pc-guide", icon: Laptop, shortLabel: "PC လမ်းညွှန်" },
  calculations: { to: "/calculations", icon: Calculator, shortLabel: "တွက်နည်းစုံ" },
  demu: { to: "/demu", icon: TrainFront, shortLabel: "DEMU ရထား" },
  bus: { to: "/bus", icon: Bus, shortLabel: "အဝေးပြေးကား" },
  ask_ai: { to: "/ask-ai", icon: Bot, shortLabel: "AI နဲ့ရှာပါ" },
  driver_ledger: { to: "/driver-ledger", icon: Truck, shortLabel: "ကားဆရာမှတ်တမ်း" },
  world_clock: { to: "/world-clock", icon: Globe, shortLabel: "ကမ္ဘာ့နာရီ" },
  eye_check: { to: "/eye-check", icon: Eye, shortLabel: "မျက်စိစစ်ဆေး" },
  brick_calculator: { to: "/brick-calculator", icon: Blocks, shortLabel: "အုတ်နံရံတွက်" },
  wood_calculator: { to: "/wood-calculator", icon: Trees, shortLabel: "သစ်တန်ဖိုးတွက်" },
  age_calculator: { to: "/age-calculator", icon: Cake, shortLabel: "အသက်တွက်" },
  trip_calculator: { to: "/trip-calculator", icon: Navigation, shortLabel: "ခရီးအကွာအဝေး" },
  interest_calculator: { to: "/interest-calculator", icon: Percent, shortLabel: "အတိုးနှုန်းတွက်" },
  lucky_draw: { to: "/lucky-draw", icon: Dices, shortLabel: "မဲနှိုက်ခြင်း" },
  team_divider: { to: "/team-divider", icon: Users, shortLabel: "အဖွဲ့ခွဲ & ဦးဆောင်" },
  password_generator: { to: "/password-generator", icon: KeyRound, shortLabel: "Password ထုတ်" },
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

const COUNT_CACHE_KEY = "home-section-counts-v1";
const STARRED_KEYS_CACHE = "home-starred-services-v1";
const HOME_NEWS_CACHE_KEY = "home-breaking-news-preview-v2";
const HOME_MARQUEE_CACHE_KEY = "home-mrtv-starlink-marquee-v1";
type SectionCounts = Record<string, number>;

const FB_DISTRICT_GUIDE_URL = "https://www.facebook.com/DistrictGuideApp";
const PADAMYAR_FM_LIVE_URL = "https://padamyarfm.com.mm/";
const MRTV4_LIVE_URL = "https://www.pyoneplay.com/livetv/01gt74kf63194hkch7pbsp46he";

const MOEZALA_WEB_URL = "https://www.moezala.gov.mm";
const WEATHER_YT_CHANNEL_URL = "https://www.youtube.com/@studiodmh9534/videos";
const WEATHER_CACHE_KEY = "dmh-weather-latest-yt-v2";

type WeatherVideoItem = {
  title: string;
  date: string;
  url: string;
  videoId: string;
  thumbnail: string;
};

type MarqueePhotoPreview = {
  src: string;
  title: string;
  linkUrl: string;
};

const DEFAULT_WEATHER_VIDEO: WeatherVideoItem = {
  title: "၁၆-၁၂-၂၀၂၆ ရက်နေ့ နံနက် ၇ နာရီအချိန် မိုးလေဝသ သတင်း",
  date: "16 ဒီဇင်ဘာ",
  url: "https://www.youtube.com/watch?v=07ExmqoyV9w",
  videoId: "07ExmqoyV9w",
  thumbnail: "https://i.ytimg.com/vi/07ExmqoyV9w/hqdefault.jpg",
};

function parseFbCardMeta(
  rawContent: string | null | undefined,
  url: string,
  fallbackIndex: number,
): { theme: "guide" | "electric"; kind: "page" | "post" } {
  const defaultKind: "page" | "post" = /\/(posts|permalink|videos|reel|watch|photo|share\/p|share\/v)\b/i.test(url)
    ? "post"
    : "page";
  const defaultTheme: "guide" | "electric" = fallbackIndex % 2 === 1 ? "electric" : "guide";

  if (!rawContent) return { theme: defaultTheme, kind: defaultKind };
  try {
    const parsed = JSON.parse(rawContent) as { theme?: string; kind?: string };
    return {
      theme: parsed.theme === "electric" ? "electric" : "guide",
      kind: parsed.kind === "post" || parsed.kind === "page" ? parsed.kind : defaultKind,
    };
  } catch {
    return {
      theme: rawContent === "electric" ? "electric" : defaultTheme,
      kind: defaultKind,
    };
  }
}

function fbPageEmbedSrc(pageUrl: string): string {
  const encoded = encodeURIComponent(pageUrl);
  return `https://www.facebook.com/plugins/page.php?href=${encoded}&tabs=timeline&width=360&height=430&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=false`;
}

function fbPostEmbedSrc(postUrl: string): string {
  const encoded = encodeURIComponent(postUrl);
  return `https://www.facebook.com/plugins/post.php?href=${encoded}&show_text=true&width=500`;
}

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function extractYouTubeId(url: string): string {
  const match = url.match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] ?? "";
}

function extractTikTokId(url: string): string {
  if (!url) return "";
  const match = url.match(/\/(?:video|photo)\/(\d+)/);
  return match?.[1] ?? "";
}

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const toLatinDigits = (s: string) => s.replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)));
const cleanTel = (n: string) => toLatinDigits(n).replace(/[^0-9+]/g, "");

const LINK_OR_PHONE_REGEX =
  /(https?:\/\/[^\s<>"'）】」]+|www\.[^\s<>"'）】」]+|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/[^\s<>"'）】」]+|(?:\+?959|09|\+?၉၅၉|၀၉)[0-9၀-၉\-\s]{6,13})/g;

function ClickablePostText({ text }: { text: string }) {
  const parts = text.split(LINK_OR_PHONE_REGEX);
  return (
    <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-foreground">
      {parts.map((part, idx) => {
        if (!part) return null;

        const isUrl =
          !/\s/.test(part) &&
          /^(?:https?:\/\/|www\.|(?:m\.|web\.|www\.)?(?:facebook\.com|fb\.com|fb\.watch|fb\.me|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com)\/)/i.test(
            part
          );
        if (isUrl) {
          const href = /^https?:\/\//i.test(part) ? part : `https://${part}`;
          return (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-bold text-blue-600 underline decoration-blue-500/80 underline-offset-2 active:opacity-75"
            >
              {part}
            </a>
          );
        }

        const isOnlyPhoneChars = /^(?:\+?959|09|\+?၉၅၉|၀၉)[0-9၀-၉\-\s]+$/.test(part.trim());
        const digitsOnly = cleanTel(part);
        if (isOnlyPhoneChars && digitsOnly.length >= 9 && digitsOnly.length <= 13) {
          return (
            <a
              key={idx}
              href={`tel:${digitsOnly}`}
              className="inline-flex items-center gap-1 rounded bg-emerald-100/80 px-1.5 py-0.5 font-bold text-emerald-800 underline decoration-emerald-600/80 underline-offset-2 active:opacity-75"
            >
              <Phone className="inline size-3" />
              {part.trim()}
            </a>
          );
        }

        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </p>
  );
}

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

const MM_DAYS = [
  "တနင်္ဂနွေနေ့",
  "တနင်္လာနေ့",
  "အင်္ဂါနေ့",
  "ဗုဒ္ဓဟူးနေ့",
  "ကြာသပတေးနေ့",
  "သောကြာနေ့",
  "စနေနေ့",
];

function getMyanmarClock(now: Date) {
  const utc = now.getTime() + now.getTimezoneOffset() * 60_000;
  const mm = new Date(utc + 6.5 * 3600_000);
  const h = mm.getHours();
  const m = String(mm.getMinutes()).padStart(2, "0");
  const s = String(mm.getSeconds()).padStart(2, "0");
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const period =
    h < 12 ? "နံနက်" : h < 16 ? "မွန်းလွဲ" : h < 19 ? "ညနေ" : "ည";
  const greeting =
    h < 12
      ? "မင်္ဂလာ နံနက်ခင်းပါ"
      : h < 17
        ? "မင်္ဂလာ နေ့လယ်ခင်းပါ"
        : "မင်္ဂလာ ညနေခင်းပါ";

  const timeText = `${mmNum(String(h12).padStart(2, "0"))}:${mmNum(m)}:${mmNum(s)} ${period}`;
  const dateText = `${mmNum(String(mm.getDate()))} ${MM_MONTHS[mm.getMonth()]} ${mmNum(String(mm.getFullYear()))} · ${MM_DAYS[mm.getDay()]}`;
  const monthYear = `${MM_MONTHS[mm.getMonth()]} ${mmNum(String(mm.getFullYear()))}`;

  return { greeting, timeText, dateText, monthYear };
}

function formatShortNewsDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${mmNum(String(date.getDate()))} ${MM_MONTHS[date.getMonth()]}`;
}

function sortNewsItems(list: UpdateNewsItem[]): UpdateNewsItem[] {
  return [...list].sort((a, b) => {
    const aStar = (a.sort_order ?? 0) > 0 ? 1 : 0;
    const bStar = (b.sort_order ?? 0) > 0 ? 1 : 0;
    if (aStar !== bStar) return bStar - aStar;
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime;
  });
}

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

function CircleServiceItem({
  item,
  index,
  isStarred,
  onToggleStar,
}: {
  item: GridNavItem;
  index: number;
  isStarred: boolean;
  onToggleStar: (key: string, label: string) => void;
}) {
  const Icon = item.icon;
  const palette = SERVICE_COLOR_PALETTE[index % SERVICE_COLOR_PALETTE.length];

  return (
    <div className="relative flex flex-col items-center">
      <button
        type="button"
        aria-label={isStarred ? "ကြယ်ပွင့် ဖြုတ်ရန်" : "အပေါ်ဆုံးတင်ရန်"}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleStar(item.key, item.label);
        }}
        className="absolute right-1 top-0 z-10 flex size-5 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition"
      >
        <Star
          className={`size-2.5 ${
            isStarred ? "fill-amber-400 text-amber-400" : "text-slate-300"
          }`}
        />
      </button>

      <Link
        to={item.to}
        className="flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-1.5 text-center transition active:scale-95 hover:bg-slate-50"
      >
        <div
          className={`flex size-12 shrink-0 items-center justify-center rounded-full shadow-sm transition ${palette.circleBg} ${
            isStarred ? "ring-2 ring-amber-400 ring-offset-1" : ""
          }`}
        >
          <Icon className="size-5 shrink-0" />
        </div>
        <span
          className={`line-clamp-2 w-full break-words text-[11px] font-extrabold leading-tight ${palette.labelColor}`}
        >
          {item.label}
        </span>
      </Link>
    </div>
  );
}

function Home() {
  useVersionCheck();
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const online = useOnline();
  const { data, loading, refresh } = useCached<AppBundle>("app-bundle", fetchAppBundle);
  const travelCache = useCached<TravelPost[]>("travel-posts", fetchTravelPosts);
  const bundle = data ?? EMPTY;

  const [now, setNow] = useState(() => new Date());
  const [viewers, setViewers] = useState<number | null>(null);
  const [, setCounts] = useState<SectionCounts>(() => readCache<SectionCounts>(COUNT_CACHE_KEY) ?? {});
  const [starredKeys, setStarredKeys] = useState<string[]>(
    () => readCache<string[]>(STARRED_KEYS_CACHE) ?? []
  );
  const [newsPreview, setNewsPreview] = useState<UpdateNewsItem[]>(() =>
    sortNewsItems(readCache<UpdateNewsItem[]>(HOME_NEWS_CACHE_KEY) ?? [])
  );
  const [mrtvStarlinkMarqueeItems, setMrtvStarlinkMarqueeItems] = useState<UpdateNewsItem[]>(() =>
    (readCache<UpdateNewsItem[]>(HOME_MARQUEE_CACHE_KEY) ?? [])
      .filter((item) => item.is_visible !== false)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openFbPageId, setOpenFbPageId] = useState<string | null>(null);
  const [fbEmbedFailedIds, setFbEmbedFailedIds] = useState<Record<string, boolean>>({});
  const [weatherVideo, setWeatherVideo] = useState<WeatherVideoItem>(
    () => readCache<WeatherVideoItem>(WEATHER_CACHE_KEY) ?? DEFAULT_WEATHER_VIDEO
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [playingWeatherVideoId, setPlayingWeatherVideoId] = useState<string | null>(null);
  const [playingMrtv4, setPlayingMrtv4] = useState(false);
  const [mrtv4Expanded, setMrtv4Expanded] = useState(false);
  const [playingMaharVideoId, setPlayingMaharVideoId] = useState<string | null>(null);
  const [openStarlinkCard, setOpenStarlinkCard] = useState(false);
  const [selectedTown, setSelectedTown] = useState<string | null>(null);
  const [selectedTravelPost, setSelectedTravelPost] = useState<TravelPost | null>(null);
  const [selectedMarqueePhoto, setSelectedMarqueePhoto] = useState<MarqueePhotoPreview | null>(null);
  const [selectedNewsIndex, setSelectedNewsIndex] = useState<number | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const newsCarouselRef = useRef<HTMLDivElement | null>(null);
  const [newsFilter, setNewsFilter] = useState<string>("LATEST");
  const [playingBbcVideoId, setPlayingBbcVideoId] = useState<string | null>(null);
  const [playingCniVideoId, setPlayingCniVideoId] = useState<string | null>(null);
  const [playingMnjVideoId, setPlayingMnjVideoId] = useState<string | null>(null);
  const [playingVomVideoId, setPlayingVomVideoId] = useState<string | null>(null);
  const [playingTbhVideoId, setPlayingTbhVideoId] = useState<string | null>(null);
  const [playingTiktokVideoId, setPlayingTiktokVideoId] = useState<string | null>(null);
  const [tiktokFullCaption, setTiktokFullCaption] = useState<string>("");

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
                  data: UpdateNewsItem[] | null;
                  error: unknown;
                }>;
              };
            };
          };
        };
      })
        .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible, created_at")
        .eq("title_color", "weather")
        .eq("is_visible", true)
        .order("created_at", { ascending: false })
        .limit(1);

      if (Array.isArray(dbRows) && dbRows.length > 0) {
        const row = dbRows[0];
        const vid = extractYouTubeId(row.website_url) || DEFAULT_WEATHER_VIDEO.videoId;
        const item: WeatherVideoItem = {
          title: row.title || DEFAULT_WEATHER_VIDEO.title,
          date: row.created_at ? formatShortNewsDate(row.created_at) : DEFAULT_WEATHER_VIDEO.date,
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

  useEffect(() => {
    void loadWeatherVideo();
  }, [loadWeatherVideo]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const clock = useMemo(() => getMyanmarClock(now), [now]);

  const latestMaharVideo = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "mahar")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );
  const latestBbcVideo = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "bbc")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );
  const latestCniVideo = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "cni")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );
  const latestMnjVideo = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "mnj")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );
  const latestVomVideo = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "vom")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );
  const latestTbhVideo = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "tbh")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );
  const latestTiktokPost = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "tiktok")
        .sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return bTime - aTime;
        })[0] ?? null,
    [newsPreview]
  );

  const fbPageItems = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "fb_page" && item.is_visible !== false)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [newsPreview]
  );

  const fareSearchMarqueeItems = useMemo(
    () =>
      newsPreview
        .filter(
          (item) =>
            item.title_color === "fare_search_marquee" && item.is_visible !== false
        )
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [newsPreview]
  );

  const farePhotoEntries = useMemo<MarqueePhotoPreview[]>(() => {
    const out: MarqueePhotoPreview[] = [];
    for (const mItem of fareSearchMarqueeItems) {
      let linkUrl = mItem.website_url?.trim() ?? "";
      let imgUrl = mItem.audio_url?.trim() ?? "";
      try {
        const parsed = JSON.parse(mItem.content || "{}") as {
          image?: string;
          fb?: string;
          yt?: string;
          tt?: string;
          web?: string;
        };
        if (parsed.image?.trim()) imgUrl = parsed.image.trim();
        linkUrl =
          parsed.fb?.trim() ||
          parsed.yt?.trim() ||
          parsed.tt?.trim() ||
          parsed.web?.trim() ||
          linkUrl;
      } catch {
        // ignore
      }
      if (!imgUrl && /^https?:\/\/.*\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(mItem.title.trim())) {
        imgUrl = mItem.title.trim();
      }
      if (!imgUrl) continue;
      out.push({
        src: imgUrl,
        title: mItem.title || "ခရီးစဉ်ပုံ",
        linkUrl: normalizeExternalUrl(linkUrl),
      });
    }
    return out;
  }, [fareSearchMarqueeItems]);

  const starlinkItems = useMemo(
    () =>
      newsPreview
        .filter((item) => item.title_color === "starlink" && item.is_visible !== false)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [newsPreview]
  );

  const maharYouTubeId = useMemo(
    () => (latestMaharVideo ? extractYouTubeId(latestMaharVideo.website_url) : ""),
    [latestMaharVideo]
  );
  const bbcYouTubeId = useMemo(
    () => (latestBbcVideo ? extractYouTubeId(latestBbcVideo.website_url) : ""),
    [latestBbcVideo]
  );
  const cniYouTubeId = useMemo(
    () => (latestCniVideo ? extractYouTubeId(latestCniVideo.website_url) : ""),
    [latestCniVideo]
  );
  const mnjYouTubeId = useMemo(
    () => (latestMnjVideo ? extractYouTubeId(latestMnjVideo.website_url) : ""),
    [latestMnjVideo]
  );
  const vomYouTubeId = useMemo(
    () => (latestVomVideo ? extractYouTubeId(latestVomVideo.website_url) : ""),
    [latestVomVideo]
  );
  const tbhYouTubeId = useMemo(
    () => (latestTbhVideo ? extractYouTubeId(latestTbhVideo.website_url) : ""),
    [latestTbhVideo]
  );
  const tiktokVideoId = useMemo(
    () => (latestTiktokPost ? extractTikTokId(latestTiktokPost.website_url) : ""),
    [latestTiktokPost]
  );

  useEffect(() => {
    const rawUrl = latestTiktokPost?.website_url?.trim();
    if (!rawUrl) {
      setTiktokFullCaption("");
      return;
    }
    const targetUrl = normalizeExternalUrl(rawUrl);
    let cancelled = false;

    try {
      const oldKey = `tiktok-caption-${tiktokVideoId || targetUrl}`;
      localStorage.removeItem(oldKey);
    } catch {
      // ignore
    }

    fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(targetUrl)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { title?: string } | null) => {
        const fetched = json?.title?.trim() ?? "";
        if (
          !cancelled &&
          fetched &&
          !fetched.includes("နောက်ဆုံးရ TikTok Post") &&
          !fetched.includes("နောက်ဆုံး ရ TikTok Post") &&
          !fetched.includes("Make Your Day")
        ) {
          setTiktokFullCaption(fetched);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [latestTiktokPost?.website_url, tiktokVideoId]);

  const regularNewsPreview = useMemo(
    () =>
      newsPreview.filter(
        (item) =>
          item.title_color !== "mahar" &&
          item.title_color !== "bbc" &&
          item.title_color !== "cni" &&
          item.title_color !== "mnj" &&
          item.title_color !== "vom" &&
          item.title_color !== "tbh" &&
          item.title_color !== "tiktok" &&
          item.title_color !== "weather" &&
          item.title_color !== "starlink" &&
          item.title_color !== "mrtv_starlink_marquee" &&
          item.title_color !== "fare_search_marquee" &&
          item.title_color !== "fb_page"
      ),
    [newsPreview]
  );

  const newsMonths = useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number }>();
    for (const item of regularNewsPreview) {
      const d = item.created_at ? new Date(item.created_at) : now;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = `${MM_MONTHS[d.getMonth()]} ${mmNum(String(d.getFullYear()))}`;
      const cur = map.get(key);
      if (cur) {
        cur.count += 1;
      } else {
        map.set(key, { key, label, count: 1 });
      }
    }
    if (map.size === 0) {
      const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, { key, label: clock.monthYear, count: 0 });
    }
    return Array.from(map.values());
  }, [regularNewsPreview, now, clock.monthYear]);

  const filteredNewsPreview = useMemo(() => {
    if (newsFilter === "LATEST") return regularNewsPreview.slice(0, 20);
    return regularNewsPreview.filter((item) => {
      const d = item.created_at ? new Date(item.created_at) : now;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return key === newsFilter;
    });
  }, [regularNewsPreview, newsFilter, now]);

  useEffect(() => {
    if (selectedNewsIndex === null) return;
    setActiveSlideIndex(selectedNewsIndex);

    const jumpToIndex = () => {
      const container = newsCarouselRef.current;
      if (!container) return;
      container.scrollTo({
        left: selectedNewsIndex * container.clientWidth,
        behavior: "auto",
      });
    };

    const raf = requestAnimationFrame(jumpToIndex);
    const timer = setTimeout(jumpToIndex, 80);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [selectedNewsIndex, filteredNewsPreview.length]);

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
      // Keep last cached counts
    }
  }, []);

  const refreshBreakingNews = useCallback(async () => {
    try {
      const [mainRes, marqueeRes] = await Promise.all([
        supabase
          .from("update_news" as never)
          .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible, created_at")
          .eq("is_visible", true)
          .order("sort_order", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100) as unknown as Promise<{
          data: UpdateNewsItem[] | null;
          error: unknown;
        }>,
        supabase
          .from("update_news" as never)
          .select("id, title, title_color, content, website_url, audio_url, sort_order, is_visible, created_at")
          .eq("title_color", "mrtv_starlink_marquee")
          .eq("is_visible", true)
          .order("sort_order", { ascending: true }) as unknown as Promise<{
          data: UpdateNewsItem[] | null;
          error: unknown;
        }>,
      ]);

      if (!mainRes.error && Array.isArray(mainRes.data)) {
        const sorted = sortNewsItems(mainRes.data).slice(0, 100);
        setNewsPreview(sorted);
        writeCache(HOME_NEWS_CACHE_KEY, sorted);
      }

      if (!marqueeRes.error && Array.isArray(marqueeRes.data)) {
        const sortedMarquee = [...marqueeRes.data].sort(
          (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
        );
        setMrtvStarlinkMarqueeItems(sortedMarquee);
        writeCache(HOME_MARQUEE_CACHE_KEY, sortedMarquee);
      }
    } catch {
      // Keep offline cache
    }
  }, []);

  useEffect(() => {
    void refreshCounts();
    void refreshBreakingNews();
  }, [refreshCounts, refreshBreakingNews]);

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

  const refreshTravel = travelCache.refresh;

  useEffect(() => {
    const tick = () => {
      if (typeof window !== "undefined" && window.navigator.onLine) {
        void refresh();
        void refreshCounts();
        void refreshBreakingNews();
        void refreshTravel();
        void loadWeatherVideo();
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
  }, [refresh, refreshCounts, refreshBreakingNews, refreshTravel, loadWeatherVideo]);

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
      .on("postgres_changes", { event: "*", schema: "public", table: "travel_posts" }, () => {
        void refreshCounts();
        void refreshTravel();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "estate_listings" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "demu_schedules" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "lottery_results" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "ai_questions" }, () => void refreshCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "update_news" }, () => {
        void refreshBreakingNews();
        void loadWeatherVideo();
      })
      .subscribe();
    return () => {
      unsubNotif();
      void supabase.removeChannel(channel);
    };
  }, [refresh, refreshCounts, refreshBreakingNews, refreshTravel, loadWeatherVideo]);

  const sections = orderedSections(bundle.sections).filter((s) => s.is_visible);

  const preferredOrder = [
    "phones",
    "voice",
    "shopping",
    "breaking_news",
    "lottery",
    "mobile_operators",
    "gold_calculator",
    "electricity_calculator",
    "fuel_calculator",
    "land_calculator",
    "law_sections",
    "pc_guide",
    "calculations",
    "driver_ledger",
    "ask_ai",
    "world_clock",
    "eye_check",
    "brick_calculator",
    "wood_calculator",
    "age_calculator",
    "trip_calculator",
    "interest_calculator",
    "lucky_draw",
    "team_divider",
    "password_generator",
  ];

  const hiddenKeys = new Set(["travel", "demu", "bus"]);
  const visibleMap = new Map(sections.map((s) => [s.key, s]));
  const combinedGridItems: GridNavItem[] = [];
  const seenKeys = new Set<string>(hiddenKeys);

  for (const key of preferredOrder) {
    if (seenKeys.has(key)) continue;
    const sec = visibleMap.get(key);
    if (sec && !sec.is_visible) continue;
    const link = SECTION_LINKS[key];
    if (!link) continue;
    combinedGridItems.push({
      key,
      to: link.to,
      label: link.shortLabel ?? sec?.label ?? key,
      icon: link.icon,
    });
    seenKeys.add(key);
  }

  for (const s of sections) {
    if (seenKeys.has(s.key)) continue;
    const link = SECTION_LINKS[s.key];
    if (!link) continue;
    combinedGridItems.push({
      key: s.key,
      to: link.to,
      label: link.shortLabel ?? s.label,
      icon: link.icon,
    });
    seenKeys.add(s.key);
  }

  const starredSet = new Set(starredKeys);
  const itemByKey = new Map(combinedGridItems.map((i) => [i.key, i]));
  const topStarredItems: GridNavItem[] = starredKeys
    .map((k) => itemByKey.get(k))
    .filter((v): v is GridNavItem => Boolean(v));
  const remainingGridItems = combinedGridItems.filter((i) => !starredSet.has(i.key));
  const sortedGridItems = [...topStarredItems, ...remainingGridItems];

  const searchableItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const all: GridNavItem[] = [
      { key: "demu", to: "/demu", label: "DEMU ရထား", icon: TrainFront },
      { key: "bus", to: "/bus", label: "အဝေးပြေးကား", icon: Bus },
      { key: "travel", to: "/travel", label: "လမ်းညွှန် & ကြော်ငြာ", icon: Compass },
      ...combinedGridItems,
    ];
    if (!q) return all;
    return all.filter((i) => i.label.toLowerCase().includes(q));
  }, [searchQuery, combinedGridItems]);

  const allTravelPosts = travelCache.data ?? [];
  const availableTowns = useMemo(() => {
    const set = new Set<string>([...TRAVEL_TOWNS, "ဗန်းမော်"]);
    const hasOther = allTravelPosts.some((p) => townOf(p) === OTHER_TOWN);
    if (hasOther) set.add(OTHER_TOWN);
    return Array.from(set);
  }, [allTravelPosts]);

  const filteredTravelPosts = useMemo(() => {
    if (!selectedTown) return [];
    return allTravelPosts
      .filter((p) => townOf(p) === selectedTown)
      .slice(0, 12);
  }, [allTravelPosts, selectedTown]);

  const inlineSections = sections.filter((s) => !SECTION_LINKS[s.key] && !hiddenKeys.has(s.key));
  const routeNewsSection = inlineSections.find((s) => s.key === "route_news");

  return (
    <div className="min-h-screen bg-[#e8f1fb] pb-12">
      {/* Top Greeting Bar */}
      <header className="sticky top-0 z-30 border-b border-sky-100 bg-white/95 px-3.5 py-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-xl">
            🚆
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-extrabold text-sky-950">
              {clock.greeting}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition active:scale-95 hover:bg-slate-100"
          >
            <span>ဝန်ဆောင်မှု ရှာဖွေရန်</span>
            <Search className="size-3.5 text-sky-700" />
          </button>

          {hydrated ? <NotificationsBell rows={bundle.notifications} /> : null}
        </div>
      </header>

      <MarqueeBar items={bundle.marquees} position="top" />

      <main className="mx-auto max-w-2xl space-y-4 px-3.5 py-3.5">
        {!online && bundle.fetchedAt ? (
          <p className="rounded-2xl bg-amber-100 p-3 text-xs font-semibold text-amber-900">
            အင်တာနက် မရှိပါ။ နောက်ဆုံး သိမ်းဆည်းထားသော အချက်အလက်များကို ပြသနေပါသည်။
          </p>
        ) : null}

        {/* 1. Blue Gradient Hero Card */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0284c7] via-[#1d63dc] to-[#1e40af] p-4 text-white shadow-md">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm">
                🚆
              </span>
              <p className="text-xs font-extrabold leading-snug text-white">
                မိုးညှင်း - မြစ်ကြီးနား ရထားခရီးစဉ်
              </p>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                online ? "bg-white/20 text-white" : "bg-amber-400/25 text-amber-100"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  online ? "bg-emerald-300" : "bg-amber-300"
                }`}
              />
              {online ? "Online" : "Offline"}
            </span>
          </div>

          <div className="mt-3 rounded-2xl bg-white/12 px-3.5 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <Eye className="size-4 shrink-0 self-center text-sky-200" />
              <span className="text-2xl font-black tracking-tight text-white">
                {viewers === null ? "…" : mmNum(viewers.toLocaleString("en-US"))}
              </span>
              <span className="text-xs font-extrabold text-sky-100">
                ဦး ကြည့်ရှုပြီး
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/15 pt-2 text-[11px] font-semibold text-sky-100">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3 shrink-0 text-sky-200" />
                {clock.timeText}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3 shrink-0 text-sky-200" />
                {clock.dateText}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold leading-snug text-white/90">
              ရထားအချိန်ဇယား · ဘူတာ · လက်မှတ်ခ
            </p>

            <button
              type="button"
              onClick={() => {
                void refresh();
                void refreshCounts();
                void refreshBreakingNews();
                void refreshTravel();
                void loadWeatherVideo();
                toast.success("အချက်အလက်များ အသစ်ပြန်စစ်ပြီးပါပြီ။");
              }}
              disabled={loading}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition active:scale-95 hover:bg-white/30"
            >
              <RefreshCw className={`size-3.5 shrink-0 ${loading ? "animate-spin" : ""}`} />
              <span>ပြန်စစ်ရန်</span>
            </button>
          </div>
        </section>

        {/* 2. Top 4 Quick Actions Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white px-2 py-3.5 shadow-sm">
          <div className="grid grid-cols-4 gap-1 text-center">
            <a
              href="#schedule"
              className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition active:scale-95 hover:bg-sky-50"
            >
              <div className="flex size-11 items-center justify-center rounded-full bg-sky-100/80 text-blue-600">
                <TrainFront className="size-5" />
              </div>
              <span className="text-[11px] font-extrabold leading-tight text-slate-800">
                ရထား
                <br />
                ဇယား
              </span>
            </a>

            <Link
              to="/demu"
              className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition active:scale-95 hover:bg-sky-50"
            >
              <div className="flex size-11 items-center justify-center rounded-full bg-sky-100/80 text-blue-600">
                <Ticket className="size-5" />
              </div>
              <span className="text-[11px] font-extrabold leading-tight text-slate-800">
                DEMU
                <br />
                ရထား
              </span>
            </Link>

            <Link
              to="/bus"
              className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition active:scale-95 hover:bg-sky-50"
            >
              <div className="flex size-11 items-center justify-center rounded-full bg-sky-100/80 text-blue-600">
                <Bus className="size-5" />
              </div>
              <span className="text-[11px] font-extrabold leading-tight text-slate-800">
                အဝေးပြေး
                <br />
                ကား
              </span>
            </Link>

            <Link
              to="/travel"
              className="flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition active:scale-95 hover:bg-sky-50"
            >
              <div className="flex size-11 items-center justify-center rounded-full bg-sky-100/80 text-blue-600">
                <Compass className="size-5" />
              </div>
              <span className="text-[11px] font-extrabold leading-tight text-slate-800">
                ခရီး
                <br />
                လမ်းညွှန်
              </span>
            </Link>
          </div>
        </section>

        {/* 3. ခရီးစဉ်-လက်မှတ်ခ ရှာဖွေရန် အပေါ် ဘေးတိုက်ရွေ့ (Normal Size + Tap Lightbox) */}
        {farePhotoEntries.length > 0 ? (
          <section className="overflow-hidden rounded-2xl border border-sky-200/90 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 py-3 text-white shadow-sm">
            <style>{`
              @keyframes fareSearchMarqueeScroll {
                0% { transform: translate3d(0, 0, 0); }
                100% { transform: translate3d(-50%, 0, 0); }
              }
              .animate-fare-search-marquee {
                display: flex;
                flex-wrap: nowrap;
                width: max-content;
                will-change: transform;
                animation: fareSearchMarqueeScroll 26s linear infinite;
              }
            `}</style>
            <div className="animate-fare-search-marquee items-center">
              {Array.from({ length: farePhotoEntries.length === 1 ? 2 : 3 }).map((_, repeatIdx) => (
                <div key={`fare-loop-${repeatIdx}`} className="flex shrink-0 items-center gap-3 pr-3">
                  {farePhotoEntries.map((entry, idx) => (
                    <button
                      key={`${repeatIdx}-${idx}-${entry.src}`}
                      type="button"
                      onClick={() => setSelectedMarqueePhoto(entry)}
                      className="shrink-0 overflow-hidden rounded-xl border border-white/20 bg-white p-1 shadow-xs transition active:scale-95"
                    >
                      <img
                        src={entry.src}
                        alt={entry.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.parentElement?.remove();
                        }}
                        className="h-40 sm:h-48 w-auto max-w-[320px] object-contain"
                      />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Train Schedule, Guide & Ads, Train Circles & Live Board */}
        {inlineSections
          .filter((s) => s.key === "schedule")
          .map((section) => (
            <section key={section.key} id={section.key} className="space-y-3">
              <ScheduleSection trains={bundle.trains} stations={bundle.stations} />
              <LiveBoard trains={bundle.trains} notices={bundle.liveNotices} settings={bundle.liveSettings} />
            </section>
          ))}

        {/* 4. Audio Section & Padamyar FM Live */}
        <section id="audio" className="space-y-2.5">
          <div className="flex items-center justify-end gap-2 px-1">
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

          <div className="overflow-hidden rounded-3xl border border-rose-200/90 bg-white p-3.5 shadow-sm">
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

        {/* 5. Update photo (အသုံးများသော အပေါ်မှာ ထားထားသည်) */}
        {routeNewsSection ? (
          <section id="route_news" className="space-y-2.5">
            <div className="flex items-center gap-2 px-1">
              <span className="h-5 w-1.5 rounded-full bg-blue-600" />
              <h2 className="text-base font-extrabold text-sky-950">Update photo</h2>
            </div>
            <RouteNewsSection rows={bundle.routeNews ?? []} />
          </section>
        ) : null}

        {/* 6. အသုံးများသော */}
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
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
            <h2 className="text-base font-extrabold text-slate-800">အသုံးများသော</h2>
            <span className="mt-1 h-1 w-8 rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-rose-500" />
          </div>

          {sortedGridItems.length > 0 ? (
            <div className="relative mb-3.5 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/80 py-2">
              <div className="animate-services-marquee gap-2 px-2">
                {[...sortedGridItems, ...sortedGridItems].map((item, idx) => {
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

          <div className="grid grid-cols-4 gap-x-1.5 gap-y-3.5">
            {sortedGridItems.map((item, idx) => (
              <CircleServiceItem
                key={item.key}
                item={item}
                index={idx}
                isStarred={starredSet.has(item.key)}
                onToggleStar={handleToggleStar}
              />
            ))}
          </div>
        </section>

        {/* Remaining Inline Sections (route_news ကို အပေါ်မှာ ပြပြီးသားမို့ ချန်ထားသည်) */}
        {inlineSections
          .filter((s) => s.key !== "schedule" && s.key !== "audio" && s.key !== "route_news")
          .map((section) => (
            <section key={section.key} id={section.key} className="space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="h-5 w-1.5 rounded-full bg-sky-700" />
                <h2 className="text-base font-extrabold text-sky-950">{section.label}</h2>
              </div>
            </section>
          ))}

        {/* 7. Mobile App Download Banner */}
        <Link
          to="/app-update"
          className="flex items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-[#0284c7] via-[#1d63dc] to-[#2563eb] px-4 py-3.5 text-white shadow-md transition active:scale-[0.98] hover:opacity-95"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Download className="size-5" />
            </div>
            <p className="text-sm sm:text-base font-extrabold leading-relaxed tracking-wide break-words">
              ဖုန်းနဲ့အလွယ်လင့်တကူ Office ကြည့်နိုင်ရန်Mobile APPရယူပါ
            </p>
          </div>
          <ChevronRight className="size-5 shrink-0 text-white/90" />
        </Link>

        {/* 8 & 9. Dynamic Facebook Page / Post Cards */}
        {fbPageItems.map((page, idx) => {
          const pageUrl = normalizeExternalUrl(page.website_url) || FB_DISTRICT_GUIDE_URL;
          const meta = parseFbCardMeta(page.content, pageUrl, idx);
          const isElectric = meta.theme === "electric";
          const isPost = meta.kind === "post";
          const isOpen = openFbPageId === page.id;
          const embedFailed = Boolean(fbEmbedFailedIds[page.id]);

          return (
            <div
              key={page.id}
              className={
                isElectric
                  ? "rounded-3xl border border-amber-200/80 bg-amber-50/80 p-4 shadow-sm"
                  : "rounded-3xl border border-purple-200/70 bg-gradient-to-r from-sky-50/90 via-white to-purple-50/90 p-4 shadow-sm"
              }
            >
              <div className="flex items-center gap-3">
                <div
                  className={
                    isElectric
                      ? "flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm"
                      : "flex size-10 shrink-0 items-center justify-center rounded-full bg-[#1877f2] text-lg font-black text-white shadow-sm"
                  }
                >
                  {isElectric ? <Zap className="size-5 fill-white" /> : "f"}
                </div>
                <h3 className="text-sm font-extrabold leading-snug text-slate-900">
                  {page.title}
                </h3>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFbEmbedFailedIds((prev) => ({ ...prev, [page.id]: false }));
                    setOpenFbPageId((cur) => (cur === page.id ? null : page.id));
                  }}
                  className={
                    isElectric
                      ? "rounded-full border border-amber-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition active:scale-95 hover:bg-amber-50/50"
                      : "rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition active:scale-95 hover:bg-slate-50"
                  }
                >
                  {isOpen ? "ပိတ်ရန်" : "ဒီမှာဖွင့်ကြည့်ရန်"}
                </button>
                <a
                  href={pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1877f2] px-4 py-1.5 text-xs font-extrabold text-white shadow-sm transition active:scale-95"
                >
                  <span>ကြည့်ရန်</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              {isOpen ? (
                <div
                  className={
                    isElectric
                      ? "mt-3 overflow-hidden rounded-2xl border border-amber-200 bg-white"
                      : "mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  }
                >
                  {embedFailed ? (
                    <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                      <p className="text-xs font-bold text-slate-600">
                        GitHub Pages တွင် Facebook embed ကို ပိတ်ထားပါသည်။
                      </p>
                      <a
                        href={pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1877f2] px-4 py-2 text-xs font-extrabold text-white shadow-sm"
                      >
                        <span>Facebook တွင် တိုက်ရိုက်ကြည့်ရန်</span>
                        <ExternalLink className="size-3.5" />
                      </a>
                    </div>
                  ) : (
                    <iframe
                      title={page.title}
                      src={isPost ? fbPostEmbedSrc(pageUrl) : fbPageEmbedSrc(pageUrl)}
                      referrerPolicy="strict-origin-when-cross-origin"
                      onError={() =>
                        setFbEmbedFailedIds((prev) => ({ ...prev, [page.id]: true }))
                      }
                      className={isPost ? "h-[520px] w-full border-0" : "h-[430px] w-full border-0"}
                      scrolling={isPost ? "yes" : "no"}
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      loading="lazy"
                    />
                  )}
                </div>
              ) : null}
            </div>
          );
        })}

        {/* 9.5 မိုးလေဝသ Card */}
        <div className="rounded-3xl border border-sky-200/80 bg-sky-50/80 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-600 text-white shadow-sm">
                <CloudRain className="size-5" />
              </div>
              <h3 className="text-sm font-extrabold leading-snug text-slate-900">
                မိုးလေဝသ
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void loadWeatherVideo()}
                disabled={weatherLoading}
                aria-label="ပြန်စစ်ရန်"
                className="rounded-full border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-bold text-sky-900 shadow-2xs transition active:scale-95 hover:bg-sky-50"
              >
                <RefreshCw className={`size-3.5 ${weatherLoading ? "animate-spin" : ""}`} />
              </button>
              <a
                href={MOEZALA_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-white px-3 py-1.5 text-xs font-extrabold text-sky-900 shadow-2xs transition active:scale-95 hover:bg-sky-50"
              >
                <span>Website</span>
                <ExternalLink className="size-3" />
              </a>
              <a
                href={WEATHER_YT_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition active:scale-95 hover:bg-sky-700"
              >
                <span>YouTube</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            {weatherVideo.videoId && playingWeatherVideoId === weatherVideo.videoId ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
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
                aria-label={`မိုးလေဝသ ဗီဒီယို ဖွင့်ကြည့်ရန် — ${weatherVideo.title}`}
                onClick={() => {
                  if (weatherVideo.videoId) {
                    setPlayingWeatherVideoId(weatherVideo.videoId);
                  } else {
                    window.open(weatherVideo.url, "_blank", "noopener,noreferrer");
                  }
                }}
                className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-sky-500"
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

            <div className="flex items-start justify-between gap-2 rounded-2xl border border-sky-200/80 bg-white p-3">
              <div className="min-w-0">
                <h4 className="line-clamp-3 text-xs sm:text-sm font-extrabold leading-snug text-slate-900">
                  {weatherVideo.title}
                </h4>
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
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-sky-700"
              >
                <span>ကြည့်ရန်</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </div>

        {/* 10. လမ်းညွှန် & ကြော်ငြာ */}
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Compass className="size-3.5" />
              </span>
              <h2 className="text-base font-black text-emerald-900">
                လမ်းညွှန် & ကြော်ငြာ
              </h2>
            </div>

            <Link
              to="/travel"
              className="text-xs font-extrabold text-emerald-700 hover:underline"
            >
              အားလုံးကြည့်ရန် &gt;
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {availableTowns.map((t) => {
              const active = selectedTown === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTown((prev) => (prev === t ? null : t))}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-2.5 py-2.5 text-center transition active:scale-[0.98] ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                      : "border-emerald-200/90 bg-white text-emerald-900 shadow-2xs hover:bg-emerald-50"
                  }`}
                >
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    <MapPin className="size-3.5" />
                  </span>
                  <span className="break-words text-[13px] sm:text-sm font-extrabold leading-snug">
                    {t}
                  </span>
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
                  {filteredTravelPosts.map((post) => {
                    const postTown = townOf(post);
                    return (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => setSelectedTravelPost(post)}
                        className="flex min-h-[132px] flex-col justify-between rounded-2xl border border-emerald-200/80 bg-white p-3 text-left shadow-2xs transition active:scale-[0.98] hover:border-emerald-400"
                      >
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            <MapPin className="size-2.5" />
                            {postTown}
                          </span>
                          <p className="line-clamp-2 break-words text-xs font-extrabold leading-snug text-slate-900">
                            {post.name}
                          </p>
                          <p className="line-clamp-2 break-words text-[11px] leading-snug text-slate-500">
                            {post.description}
                          </p>
                        </div>

                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[10px] font-bold text-emerald-700">
                          <span className="truncate">
                            {post.category && post.category !== "-" ? post.category : "လမ်းညွှန်"}
                          </span>
                          <ChevronRight className="size-3 shrink-0" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-4 text-center text-xs text-muted-foreground">
                  {travelCache.loading
                    ? "ရယူနေသည်…"
                    : `${selectedTown} မြို့အတွက် ကြော်ငြာ မရှိသေးပါ။`}
                </div>
              )}
            </div>
          ) : null}
        </section>

        {/* 11. BREAKING NEWS Section */}
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-red-600 text-white">
                <Flame className="size-3.5" />
              </span>
              <h2 className="text-base font-black tracking-wide text-red-600">
                BREAKING NEWS
              </h2>
            </div>

            <Link
              to="/update-news"
              className="text-xs font-extrabold text-blue-600 hover:underline"
            >
              အားလုံးကြည့်ရန် &gt;
            </Link>
          </div>

          <div className="flex gap-2 overflow-x-auto px-1 pb-1">
            <button
              type="button"
              onClick={() => setNewsFilter("LATEST")}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold transition active:scale-95 ${
                newsFilter === "LATEST"
                  ? "bg-red-600 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-rose-50"
              }`}
            >
              နောက်ဆုံး {mmNum(String(Math.min(regularNewsPreview.length, 20) || 20))} ပုဒ်
            </button>

            {newsMonths.map((m) => {
              const active = newsFilter === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setNewsFilter(m.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition active:scale-95 ${
                    active
                      ? "bg-red-600 text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-rose-50"
                  }`}
                >
                  <Calendar className={`size-3.5 ${active ? "text-white" : "text-slate-500"}`} />
                  {m.label} ({mmNum(String(m.count))})
                </button>
              );
            })}
          </div>

          {filteredNewsPreview.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredNewsPreview.map((item, idx) => {
                const isStarred = (item.sort_order ?? 0) > 0;
                const d = item.created_at ? new Date(item.created_at) : now;
                const dateLabel = `${mmNum(String(d.getDate()))} ${MM_MONTHS[d.getMonth()]}`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedNewsIndex(idx)}
                    className={`flex min-h-[126px] flex-col justify-between rounded-2xl border bg-white p-3 text-left shadow-2xs transition active:scale-[0.98] hover:border-rose-300 ${
                      isStarred ? "border-amber-400 ring-1 ring-amber-300" : "border-rose-100"
                    }`}
                  >
                    <p
                      className="line-clamp-4 break-words text-xs font-extrabold leading-relaxed text-slate-900"
                      style={{ color: item.title_color || undefined }}
                    >
                      {isStarred ? "⭐ " : ""}
                      {item.title}
                    </p>

                    <div className="mt-2.5 flex w-full items-end justify-between gap-1 border-t border-slate-100 pt-2 text-[10px] font-bold">
                      <span className="text-rose-600">
                        #{mmNum(String(idx + 1))} · {dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-slate-600">
                        ဖတ်ရန် <ChevronRight className="size-3" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <Link
              to="/update-news"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 p-4 text-sm font-extrabold text-white shadow-sm"
            >
              <Flame className="size-4" /> BREAKING NEWS ဖတ်ရှုရန်
            </Link>
          )}
        </section>

        {/* BBC News မြန်မာ */}
        {latestBbcVideo ? (
          <section className="overflow-hidden rounded-3xl border border-red-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {bbcYouTubeId && playingBbcVideoId === bbcYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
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
                  aria-label={`BBC News မြန်မာ ဗီဒီယို ဖွင့်ကြည့်ရန် — ${latestBbcVideo.title}`}
                  onClick={() => {
                    if (bbcYouTubeId) {
                      setPlayingBbcVideoId(bbcYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestBbcVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  {latestBbcVideo.audio_url?.trim() || bbcYouTubeId ? (
                    <img
                      src={
                        latestBbcVideo.audio_url?.trim() ||
                        `https://i.ytimg.com/vi/${bbcYouTubeId}/hqdefault.jpg`
                      }
                      alt={latestBbcVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : null}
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
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestBbcVideo.title}
                  </h3>
                  {latestBbcVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestBbcVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestBbcVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[#bb1919] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* CNI TV Channel */}
        {latestCniVideo ? (
          <section className="overflow-hidden rounded-3xl border border-rose-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {cniYouTubeId && playingCniVideoId === cniYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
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
                  aria-label={`CNI TV Channel ဗီဒီယို ဖွင့်ကြည့်ရန် — ${latestCniVideo.title}`}
                  onClick={() => {
                    if (cniYouTubeId) {
                      setPlayingCniVideoId(cniYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestCniVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-rose-600"
                >
                  {latestCniVideo.audio_url?.trim() || cniYouTubeId ? (
                    <img
                      src={
                        latestCniVideo.audio_url?.trim() ||
                        `https://i.ytimg.com/vi/${cniYouTubeId}/hqdefault.jpg`
                      }
                      alt={latestCniVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : null}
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
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestCniVideo.title}
                  </h3>
                  {latestCniVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestCniVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestCniVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[#d90429] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* Myitkyina News Journal */}
        {latestMnjVideo ? (
          <section className="overflow-hidden rounded-3xl border border-emerald-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {mnjYouTubeId && playingMnjVideoId === mnjYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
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
                  aria-label={`Myitkyina News Journal ဗီဒီယို ဖွင့်ကြည့်ရန် — ${latestMnjVideo.title}`}
                  onClick={() => {
                    if (mnjYouTubeId) {
                      setPlayingMnjVideoId(mnjYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestMnjVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {latestMnjVideo.audio_url?.trim() || mnjYouTubeId ? (
                    <img
                      src={
                        latestMnjVideo.audio_url?.trim() ||
                        `https://i.ytimg.com/vi/${mnjYouTubeId}/hqdefault.jpg`
                      }
                      alt={latestMnjVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : null}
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
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestMnjVideo.title}
                  </h3>
                  {latestMnjVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestMnjVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestMnjVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* Voice Of Myanmar */}
        {latestVomVideo ? (
          <section className="overflow-hidden rounded-3xl border border-blue-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {vomYouTubeId && playingVomVideoId === vomYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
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
                  aria-label={`Voice Of Myanmar ဗီဒီယို ဖွင့်ကြည့်ရန် — ${latestVomVideo.title}`}
                  onClick={() => {
                    if (vomYouTubeId) {
                      setPlayingVomVideoId(vomYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestVomVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {latestVomVideo.audio_url?.trim() || vomYouTubeId ? (
                    <img
                      src={
                        latestVomVideo.audio_url?.trim() ||
                        `https://i.ytimg.com/vi/${vomYouTubeId}/hqdefault.jpg`
                      }
                      alt={latestVomVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : null}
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
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestVomVideo.title}
                  </h3>
                  {latestVomVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestVomVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestVomVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[#0b5ed7] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* TBH Labs */}
        {latestTbhVideo ? (
          <section className="overflow-hidden rounded-3xl border border-purple-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {tbhYouTubeId && playingTbhVideoId === tbhYouTubeId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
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
                  aria-label={`TBH Labs ဗီဒီယို ဖွင့်ကြည့်ရန် — ${latestTbhVideo.title}`}
                  onClick={() => {
                    if (tbhYouTubeId) {
                      setPlayingTbhVideoId(tbhYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestTbhVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-purple-600"
                >
                  {latestTbhVideo.audio_url?.trim() || tbhYouTubeId ? (
                    <img
                      src={
                        latestTbhVideo.audio_url?.trim() ||
                        `https://i.ytimg.com/vi/${tbhYouTubeId}/hqdefault.jpg`
                      }
                      alt={latestTbhVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : null}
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
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestTbhVideo.title}
                  </h3>
                  {latestTbhVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestTbhVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestTbhVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-purple-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* District Guide (@mohnyin.com) TikTok */}
        {latestTiktokPost ? (
          <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {tiktokVideoId && playingTiktokVideoId === tiktokVideoId ? (
                (() => {
                  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
                  const isAppWebView =
                    typeof window !== "undefined" &&
                    (window.location.protocol === "capacitor:" ||
                      window.location.hostname === "localhost" ||
                      /\bwv\b/i.test(ua));

                  if (isAppWebView) {
                    const rawContent = latestTiktokPost.content?.trim() ?? "";
                    const isPlaceholder =
                      rawContent.includes("နောက်ဆုံးရ TikTok Post") ||
                      rawContent.includes("နောက်ဆုံး ရ TikTok Post");
                    const dbContent = !isPlaceholder ? rawContent : "";

                    const fullText =
                      dbContent ||
                      (tiktokFullCaption && !tiktokFullCaption.endsWith("...")
                        ? tiktokFullCaption
                        : "") ||
                      latestTiktokPost.title;

                    return (
                      <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-950 p-3.5 text-white">
                        {latestTiktokPost.audio_url?.trim() ? (
                          <div className="overflow-hidden rounded-xl bg-black">
                            <img
                              src={latestTiktokPost.audio_url.trim()}
                              alt={latestTiktokPost.title}
                              className="max-h-[420px] w-full object-contain"
                            />
                          </div>
                        ) : null}

                        <div className="space-y-2 px-0.5">
                          <span className="inline-block rounded-md bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold text-cyan-300">
                            TikTok · @mohnyin.com
                          </span>
                          <p className="whitespace-pre-wrap break-words text-sm font-bold leading-relaxed text-white">
                            {fullText}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setPlayingTiktokVideoId(null)}
                            className="shrink-0 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white"
                          >
                            ပိတ်ရန်
                          </button>
                          <a
                            href={normalizeExternalUrl(latestTiktokPost.website_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950"
                          >
                            <span>TikTok တွင် ကြည့်ရန်</span>
                            <ExternalLink className="size-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2">
                      <div className="relative mx-auto aspect-[9/16] max-h-[540px] w-full max-w-[325px] overflow-hidden rounded-2xl bg-black shadow-inner">
                        <iframe
                          title={latestTiktokPost.title}
                          src={`https://www.tiktok.com/embed/v2/${tiktokVideoId}`}
                          className="h-full w-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                          allowFullScreen
                        />
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPlayingTiktokVideoId(null)}
                          className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700"
                        >
                          ပိတ်ရန်
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <button
                  type="button"
                  aria-label={`District Guide (@mohnyin.com) TikTok ဗီဒီယို ဖွင့်ကြည့်ရန် — ${latestTiktokPost.title}`}
                  onClick={() => {
                    if (tiktokVideoId) {
                      setPlayingTiktokVideoId(tiktokVideoId);
                    } else {
                      const target = normalizeExternalUrl(latestTiktokPost.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-zinc-900 to-neutral-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-slate-900"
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
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestTiktokPost.title}
                  </h3>
                  {latestTiktokPost.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestTiktokPost.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestTiktokPost.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>TikTok</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* MRTV-4 Live */}
        <section className="overflow-hidden rounded-3xl border border-indigo-200/90 bg-white shadow-sm">
          <div className="space-y-2.5 p-3">
            {playingMrtv4 ? (
              <div className="space-y-2">
                <div
                  className={`relative w-full overflow-auto rounded-2xl bg-black shadow-inner transition-all ${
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
                className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-600"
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
                <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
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
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-indigo-700"
              >
                <span>ကြည့်ရန်</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </section>

        {/* Mahar Official Movies ရုပ်သံပြ Card */}
        {latestMaharVideo ? (
          <section className="overflow-hidden rounded-3xl border border-amber-200/90 bg-white shadow-sm">
            <div className="space-y-2.5 p-3">
              {maharYouTubeId && playingMaharVideoId === maharYouTubeId ? (
                <div className="space-y-2">
                  <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
                    <iframe
                      title={latestMaharVideo.title}
                      src={`https://www.youtube.com/embed/${maharYouTubeId}?autoplay=1&rel=0`}
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setPlayingMaharVideoId(null)}
                      className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700"
                    >
                      ပိတ်ရန်
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label={`Mahar Official Movies ရုပ်သံပြ — ${latestMaharVideo.title}`}
                  onClick={() => {
                    if (maharYouTubeId) {
                      setPlayingMaharVideoId(maharYouTubeId);
                    } else {
                      const target = normalizeExternalUrl(latestMaharVideo.website_url);
                      if (target) window.open(target, "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {latestMaharVideo.audio_url?.trim() || maharYouTubeId ? (
                    <img
                      src={
                        latestMaharVideo.audio_url?.trim() ||
                        `https://i.ytimg.com/vi/${maharYouTubeId}/hqdefault.jpg`
                      }
                      alt={latestMaharVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 group-hover:opacity-90"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/90">
                      <span className="text-sm font-extrabold">Mahar Official Movies</span>
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-lg transition group-hover:scale-110">
                      <Play className="ml-0.5 size-7 fill-white" />
                    </div>
                  </div>
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-amber-600/95 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    Mahar Official Movies
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                    {maharYouTubeId ? "နှိပ်၍ ဖွင့်ကြည့်ရန်" : "YouTube တွင် ဖွင့်ရန်"}
                  </span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                    {latestMaharVideo.title}
                  </h3>
                  {latestMaharVideo.created_at ? (
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {formatShortNewsDate(latestMaharVideo.created_at)}
                    </p>
                  ) : null}
                </div>
                <a
                  href={normalizeExternalUrl(latestMaharVideo.website_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube တွင်ကြည့်ရန်"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:opacity-95"
                >
                  <span>YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </section>
        ) : null}

        {/* MRTV-4 နဲ့ STARLINK ကြား အမြဲဘေးတိုက်ရွေ့စာတန်း */}
        {mrtvStarlinkMarqueeItems.length > 0 ? (
          <section className="overflow-hidden rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 py-2.5 text-white shadow-sm">
            <style>{`
              @keyframes mrtvStarlinkContinuousScroll {
                0% { transform: translate3d(0, 0, 0); }
                100% { transform: translate3d(-50%, 0, 0); }
              }
              .animate-mrtv-starlink-continuous {
                display: flex;
                flex-wrap: nowrap;
                width: max-content;
                will-change: transform;
                animation: mrtvStarlinkContinuousScroll 16s linear infinite;
              }
            `}</style>
            <div className="animate-mrtv-starlink-continuous items-center">
              {Array.from({ length: 4 }).map((_, repeatIdx) => (
                <div key={`loop-${repeatIdx}`} className="flex shrink-0 items-center gap-6 pr-6">
                  {mrtvStarlinkMarqueeItems.map((mItem) => {
                    const targetUrl = normalizeExternalUrl(mItem.website_url);
                    const colorMap: Record<string, string> = {
                      cyan: "text-cyan-300 decoration-cyan-400/70",
                      amber: "text-amber-300 decoration-amber-400/70",
                      pink: "text-pink-300 decoration-pink-400/70",
                      emerald: "text-emerald-300 decoration-emerald-400/70",
                      white: "text-white decoration-white/70",
                    };
                    const colorClass =
                      colorMap[mItem.content?.trim() || ""] ??
                      "text-cyan-300 decoration-cyan-400/70";

                    return targetUrl ? (
                      <a
                        key={`${repeatIdx}-${mItem.id}`}
                        href={targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex shrink-0 items-center whitespace-nowrap text-xs sm:text-sm font-extrabold underline underline-offset-4 ${colorClass}`}
                      >
                        <span>{mItem.title}</span>
                      </a>
                    ) : (
                      <span
                        key={`${repeatIdx}-${mItem.id}`}
                        className={`inline-flex shrink-0 items-center whitespace-nowrap text-xs sm:text-sm font-extrabold ${colorClass}`}
                      >
                        {mItem.title}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* STARLINK wifiကုတ် ဒေတာကျန်ကြည့်ရန် */}
        {starlinkItems.length > 0 ? (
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
                  {starlinkItems.map((row, idx) => {
                    const targetUrl = normalizeExternalUrl(row.website_url);
                    const titleColorClass = idx % 2 === 0 ? "text-amber-200" : "text-pink-200";
                    return (
                      <div
                        key={row.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (targetUrl) window.open(targetUrl, "_blank", "noopener,noreferrer");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (targetUrl) window.open(targetUrl, "_blank", "noopener,noreferrer");
                          }
                        }}
                        className="cursor-pointer rounded-2xl border border-white/10 bg-white/5 p-3 transition active:scale-[0.99] active:opacity-75"
                      >
                        <p className={`font-extrabold ${titleColorClass}`}>
                          {row.title}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}
      </main>

      <MarqueeBar items={bundle.marquees} position="bottom" />

      {/* Marquee Photo Lightbox Dialog */}
      <Dialog
        open={Boolean(selectedMarqueePhoto)}
        onOpenChange={(open) => {
          if (!open) setSelectedMarqueePhoto(null);
        }}
      >
        <DialogContent className="w-[94vw] max-w-[94vw] sm:max-w-2xl max-h-[88dvh] overflow-y-auto rounded-2xl p-4 box-border">
          <DialogHeader className="min-w-0 pr-7 text-left">
            <DialogTitle className="break-words text-sm font-extrabold text-slate-900">
              {selectedMarqueePhoto?.title}
            </DialogTitle>
            <DialogDescription className="sr-only">
              ပုံကို အရွယ်အစားအပြည့် ကြည့်ရှုနိုင်ပါသည်။
            </DialogDescription>
          </DialogHeader>

          {selectedMarqueePhoto ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img
                  src={selectedMarqueePhoto.src}
                  alt={selectedMarqueePhoto.title}
                  className="max-h-[68dvh] w-full object-contain"
                />
              </div>

              {selectedMarqueePhoto.linkUrl ? (
                <Button asChild variant="outline" size="sm" className="w-full bg-white">
                  <a
                    href={selectedMarqueePhoto.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="size-3.5" /> မူရင်းလင့်ခ် ဖွင့်ကြည့်ရန်
                  </a>
                </Button>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* BREAKING NEWS Reader Dialog (Horizontal Swipe, Unified Card) */}
      <Dialog
        open={selectedNewsIndex !== null && Boolean(filteredNewsPreview[selectedNewsIndex])}
        onOpenChange={(open) => {
          if (!open) setSelectedNewsIndex(null);
        }}
      >
        <DialogContent className="w-[94vw] max-w-[94vw] sm:max-w-lg max-h-[86dvh] overflow-hidden rounded-2xl p-4 box-border">
          <DialogHeader className="min-w-0 pr-7 text-left">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-extrabold text-red-600">
                <Flame className="size-3" /> BREAKING NEWS · ဘေးတိုက်ဆွဲရန်
              </div>
              {selectedNewsIndex !== null ? (
                <span className="text-[11px] font-extrabold text-slate-500">
                  {mmNum(String(activeSlideIndex + 1))} / {mmNum(String(filteredNewsPreview.length))}
                </span>
              ) : null}
            </div>
            <DialogTitle className="sr-only">BREAKING NEWS</DialogTitle>
            <DialogDescription className="sr-only">
              ဘေးတိုက်ဆွဲ၍ သတင်းများ ဖတ်ရှုနိုင်ပါသည်။
            </DialogDescription>
          </DialogHeader>

          {selectedNewsIndex !== null ? (
            <div
              ref={newsCarouselRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (!el.clientWidth) return;
                const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
                const clamped = Math.max(0, Math.min(filteredNewsPreview.length - 1, nextIdx));
                setActiveSlideIndex(clamped);
              }}
              className="flex snap-x snap-mandatory gap-0 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {filteredNewsPreview.map((item, idx) => (
                <div
                  key={item.id}
                  className="max-h-[66dvh] w-full shrink-0 snap-start space-y-3 overflow-y-auto rounded-2xl border border-rose-100 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-[11px] font-bold text-slate-500">
                    <span>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString("my-MM")
                        : ""}
                    </span>
                    <span>
                      #{mmNum(String(idx + 1))} / {mmNum(String(filteredNewsPreview.length))}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3
                      className="break-words text-base font-extrabold leading-snug"
                      style={{ color: item.title_color || undefined }}
                    >
                      {item.title}
                    </h3>

                    {item.content && item.content.trim() !== item.title.trim() ? (
                      <ClickablePostText text={item.content} />
                    ) : null}
                  </div>

                  {item.audio_url ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <Volume2 className="size-3.5 text-red-600" /> အသံဖိုင် နားဆင်ရန်
                      </div>
                      <audio controls src={item.audio_url} className="w-full" />
                    </div>
                  ) : null}

                  {item.website_url ? (
                    <Button asChild variant="outline" size="sm" className="w-full bg-white">
                      <a
                        href={
                          /^https?:\/\//i.test(item.website_url)
                            ? item.website_url
                            : `https://${item.website_url}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="size-3.5" /> မူရင်းလင့်ခ် ဖွင့်ကြည့်ရန်
                      </a>
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Travel Post Detail Dialog */}
      <Dialog
        open={Boolean(selectedTravelPost)}
        onOpenChange={(open) => {
          if (!open) setSelectedTravelPost(null);
        }}
      >
        <DialogContent className="w-[92vw] max-w-[92vw] sm:max-w-md max-h-[82dvh] overflow-y-auto overflow-x-hidden rounded-2xl p-4 box-border">
          <DialogHeader className="min-w-0 pr-7 text-left">
            <DialogTitle className="break-words text-base font-extrabold leading-snug">
              {selectedTravelPost?.name}
            </DialogTitle>
            <DialogDescription className="break-words text-xs">
              {selectedTravelPost
                ? `${townOf(selectedTravelPost)}${
                    selectedTravelPost.category && selectedTravelPost.category !== "-"
                      ? ` · ${selectedTravelPost.category}`
                      : ""
                  }`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {selectedTravelPost ? (
            <div className="min-w-0 space-y-3">
              <div className="min-w-0 rounded-xl border border-border/70 bg-muted/30 p-3">
                <ClickablePostText text={selectedTravelPost.description} />
              </div>

              {(selectedTravelPost.phone && selectedTravelPost.phone !== "00000") ||
              selectedTravelPost.viber ||
              selectedTravelPost.facebook_url ? (
                <div className="flex flex-wrap gap-2">
                  {selectedTravelPost.phone && selectedTravelPost.phone !== "00000" ? (
                    <Button asChild variant="outline" size="sm">
                      <a href={phoneLink(selectedTravelPost.phone)}>
                        <Phone className="size-3.5" />
                        {selectedTravelPost.phone}
                      </a>
                    </Button>
                  ) : null}
                  {selectedTravelPost.viber ? (
                    <Button asChild variant="outline" size="sm">
                      <a href={phoneLink(selectedTravelPost.viber, true)}>
                        <MessageCircle className="size-3.5" />
                        Viber
                      </a>
                    </Button>
                  ) : null}
                  {selectedTravelPost.facebook_url ? (
                    <Button asChild variant="outline" size="sm">
                      <a
                        href={selectedTravelPost.facebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Facebook
                      </a>
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <Button
                asChild
                size="sm"
                className="h-auto min-h-10 w-full whitespace-normal bg-emerald-600 px-3 py-2 text-center text-xs font-extrabold text-white hover:bg-emerald-700"
              >
                <Link to="/travel" onClick={() => setSelectedTravelPost(null)}>
                  လမ်းညွှန် & ကြော်ငြာ စာမျက်နှာသို့ သွားရန်
                </Link>
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Quick Service Search Modal */}
      {searchOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-16 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
              <Search className="size-4 text-sky-700" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ဝန်ဆောင်မှု အမည် ရှာဖွေပါ..."
                className="w-full bg-transparent text-sm font-semibold outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
              >
                <X className="size-4 text-slate-500" />
              </button>
            </div>

            <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
              {searchableItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                      void navigate({ to: item.to });
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-bold text-slate-800 hover:bg-sky-50"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-sky-100 text-blue-600">
                      <Icon className="size-4" />
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
