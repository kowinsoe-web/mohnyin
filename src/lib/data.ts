import { supabase } from "@/integrations/supabase/client";
import { mohnyinSupabase } from "@/integrations/supabase/mohnyinClient";
import type { Tables } from "@/integrations/supabase/types";
import type { KnowledgeRow } from "./local-answer";

export async function fetchAiInfo(): Promise<KnowledgeRow[]> {
  const { data, error } = await supabase
    .from("ai_info")
    .select("id,category,title,content,is_visible,updated_at")
    .eq("is_visible", true)
    .order("sort_order");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export type Station = Tables<"stations">;
export type Train = Tables<"trains">;
export type TrainStop = Tables<"train_stops">;
export type Post = Tables<"posts">;
export type Report = Tables<"reports">;
export type AppNotification = Tables<"notifications">;
export type Audio = Tables<"audios">;
export type Marquee = Tables<"marquees">;
export type SplashSlide = Tables<"splash_slides">;
export type Section = Tables<"sections">;
export type RouteNews = Tables<"route_news"> & {
  title?: string | null;
  body?: string | null;
  color?: string | null;
  style?: string | null;
  image_url?: string | null;
  created_at?: string | null;
  sort_order?: number | null;
  is_visible?: boolean | null;
};

export async function fetchRouteNews(): Promise<RouteNews[]> {
  try {
    const { data, error } = await (mohnyinSupabase
      .from("route_news" as never)
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: false })
      .order("created_at", { ascending: false }) as unknown as Promise<{
      data: RouteNews[] | null;
      error: { message: string } | null;
    }>);
    if (error) {
      console.error("fetchRouteNews error:", error.message);
      return [];
    }
    return (data ?? []) as RouteNews[];
  } catch (err) {
    console.error("fetchRouteNews failed:", err);
    return [];
  }
}

export type LiveNotice = Tables<"live_notices">;
export type LiveBoardSettings = Tables<"live_board_settings">;
export type DemuSchedule = Tables<"demu_schedules">;
export type NoticeLetter = Tables<"notice_letters">;
export type NoticeVideo = Tables<"notice_videos">;

export type TrainWithStops = Train & { stops: TrainStop[] };

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as T;
}

export async function fetchStations(): Promise<Station[]> {
  return unwrap(await supabase.from("stations").select("*").order("sort_order"));
}

export async function fetchTrains(includeHidden = false): Promise<TrainWithStops[]> {
  let query = supabase.from("trains").select("*").order("sort_order");
  if (!includeHidden) query = query.eq("is_visible", true);
  const trains = unwrap<Train[]>(await query);
  const stops = unwrap<TrainStop[]>(
    await supabase.from("train_stops").select("*").order("stop_order"),
  );
  return trains.map((t) => ({ ...t, stops: stops.filter((s) => s.train_id === t.id) }));
}

export async function fetchPosts(): Promise<Post[]> {
  return unwrap(
    await supabase
      .from("posts")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false }),
  );
}

export async function fetchReports(): Promise<Report[]> {
  return unwrap(
    await supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(80),
  );
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  return unwrap(
    await supabase.from("notifications").select("*").order("send_at", { ascending: false }).limit(80),
  );
}

export async function fetchAudios(): Promise<Audio[]> {
  return unwrap(await supabase.from("audios").select("*").order("sort_order"));
}

export async function fetchMarquees(): Promise<Marquee[]> {
  return unwrap(await supabase.from("marquees").select("*").order("sort_order"));
}

export async function fetchSplashSlides(): Promise<SplashSlide[]> {
  return unwrap(await supabase.from("splash_slides").select("*").order("sort_order"));
}

export async function fetchSections(ensureDefaults = false): Promise<Section[]> {
  const rows = unwrap<Section[]>(await supabase.from("sections").select("*").order("sort_order"));
  if (ensureDefaults && !rows.some((r) => r.key === "calculations")) {
    const maxOrder = rows.reduce((m, r) => Math.max(m, r.sort_order ?? 0), 0);
    const { data, error } = await supabase
      .from("sections")
      .insert({
        key: "calculations",
        label: "နေ့စဉ်သုံးတွက်ချက်မှုများ",
        is_visible: true,
        sort_order: maxOrder + 10,
      } as never)
      .select("*")
      .maybeSingle();
    if (!error && data) return [...rows, data as Section];
  }
  return rows;
}

export async function fetchLiveNotices(): Promise<LiveNotice[]> {
  return unwrap(await supabase.from("live_notices").select("*").order("sort_order"));
}

export async function fetchLiveBoardSettings(): Promise<LiveBoardSettings | null> {
  const { data } = await supabase.from("live_board_settings").select("*").eq("id", 1).maybeSingle();
  return data ?? null;
}

export async function fetchDemuSchedules(): Promise<DemuSchedule[]> {
  return unwrap(await supabase.from("demu_schedules").select("*").order("sort_order"));
}

export async function fetchNoticeLetters(): Promise<NoticeLetter[]> {
  return unwrap(await supabase.from("notice_letters").select("*").order("sort_order"));
}

export async function fetchNoticeVideos(): Promise<NoticeVideo[]> {
  return unwrap(await supabase.from("notice_videos").select("*").order("sort_order"));
}

export async function fetchViewerCount(): Promise<number> {
  const { data } = await supabase.from("viewer_counter").select("count").eq("id", 1).maybeSingle();
  return Number(data?.count ?? 0);
}

export async function bumpViewers(): Promise<number> {
  const { data, error } = await supabase.rpc("bump_viewers", { _by: 5 });
  if (error) throw new Error(error.message);
  return Number(data ?? 0);
}

export type AppBundle = {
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
  routeNews?: RouteNews[];
  aiInfo?: KnowledgeRow[];
  fetchedAt: string;
};

export async function fetchAppBundle(): Promise<AppBundle> {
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
    routeNews,
    aiInfo,
  ] = await Promise.all([
    fetchStations(),
    fetchTrains(),
    fetchPosts(),
    fetchReports(),
    fetchNotifications(),
    fetchAudios(),
    fetchMarquees(),
    fetchSplashSlides(),
    fetchSections(),
    fetchLiveNotices(),
    fetchLiveBoardSettings(),
    fetchDemuSchedules(),
    fetchNoticeLetters(),
    fetchNoticeVideos(),
    fetchRouteNews(),
    fetchAiInfo(),
  ]);
  return {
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
    routeNews,
    aiInfo,
    fetchedAt: new Date().toISOString(),
  };
}

export function subscribeNotifications(onChange: () => void): () => void {
  const channel = supabase
    .channel("notifications-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => onChange())
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
