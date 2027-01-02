import { useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import type { RouteNews } from "@/lib/data";

function extractMediaSource(raw: string | null | undefined): string {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return "";
  const iframeSrcMatch = trimmed.match(/<iframe[^>]*\bsrc=["']([^"']+)["']/i);
  if (iframeSrcMatch?.[1]) return iframeSrcMatch[1].trim();
  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  if (srcMatch?.[1]) return srcMatch[1].trim();
  return trimmed;
}

function getYouTubeEmbedUrl(url: string): string | null {
  const match = url.match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] ? `https://www.youtube.com/embed/${match[1]}?rel=0` : null;
}

function getTikTokEmbedUrl(url: string): string | null {
  const playerMatch = url.match(/tiktok\.com\/player\/v1\/(\d+)/i);
  if (playerMatch?.[1]) {
    return `https://www.tiktok.com/player/v1/${playerMatch[1]}?music_info=1&description=1&autoplay=0&muted=1&embed_from=embed_page`;
  }
  const videoMatch = url.match(/tiktok\.com\/.*\/(?:video|photo)\/(\d+)/i);
  if (videoMatch?.[1]) {
    return `https://www.tiktok.com/player/v1/${videoMatch[1]}?music_info=1&description=1&autoplay=0&muted=1&embed_from=embed_page`;
  }
  return null;
}

function normalizeFacebookEmbedUrl(url: string): string | null {
  if (/facebook\.com\/plugins\/(post|video)\.php/i.test(url)) {
    try {
      const parsed = new URL(url);
      if (!parsed.searchParams.get("width")) {
        parsed.searchParams.set("width", "360");
      }
      return parsed.toString();
    } catch {
      return url;
    }
  }
  if (/facebook\.com\/.*\/(videos|reel|watch)\b/i.test(url)) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=true&width=360`;
  }
  if (/facebook\.com\/.*\/(posts|permalink|photo|share\/p|share\/v)\b/i.test(url)) {
    return `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(url)}&show_text=true&width=360`;
  }
  return null;
}

function getFacebookOriginalUrl(url: string): string {
  try {
    const u = new URL(url);
    const hrefParam = u.searchParams.get("href");
    if (hrefParam) return hrefParam;
  } catch {
    // ignore
  }
  return url;
}

export function RouteNewsText({
  row,
}: {
  row: Pick<RouteNews, "body" | "color" | "style">;
}) {
  const bodyText = row.body ?? "";
  const text = (
    <span style={{ color: row.color ?? undefined }} className="whitespace-pre-wrap font-semibold">
      {bodyText}
    </span>
  );

  if (row.style === "scroll") {
    const cleanText = bodyText.replace(/\s*\n\s*/g, " · ");
    const repeatedText = `${cleanText}   ★   ${cleanText}   ★   `;

    return (
      <div className="relative w-full overflow-hidden whitespace-nowrap py-0.5">
        <style>{`
          @keyframes seamless-marquee {
            0% {
              transform: translate3d(0%, 0, 0);
            }
            100% {
              transform: translate3d(-50%, 0, 0);
            }
          }
          .animate-seamless-marquee {
            display: inline-flex;
            width: max-content;
            animation: seamless-marquee 18s linear infinite;
          }
          .animate-seamless-marquee:hover {
            animation-play-state: paused;
          }
        `}</style>
        <div className="animate-seamless-marquee font-semibold" style={{ color: row.color ?? undefined }}>
          <span className="pr-8">{repeatedText}</span>
          <span className="pr-8" aria-hidden="true">
            {repeatedText}
          </span>
        </div>
      </div>
    );
  }

  return <div className={row.style === "blink" ? "animate-blink" : ""}>{text}</div>;
}

function RouteNewsSlideCard({
  r,
  index,
  total,
  onOpenLightbox,
}: {
  r: RouteNews;
  index: number;
  total: number;
  onOpenLightbox: (index: number) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = extractMediaSource(r.image_url);
  const ytEmbed = src ? getYouTubeEmbedUrl(src) : null;
  const ttEmbed = src ? getTikTokEmbedUrl(src) : null;
  const fbEmbed = src ? normalizeFacebookEmbedUrl(src) : null;
  const isEmbed = Boolean(ytEmbed || ttEmbed || fbEmbed);
  const showImage = Boolean(src) && !isEmbed && !imgFailed;
  const cleanTitle = r.title?.trim() ?? "";
  const cleanBody = r.body?.trim() ?? "";
  const showBody =
    Boolean(cleanBody) && cleanBody !== cleanTitle && cleanBody !== "ပုံသတင်း";

  return (
    <div
      className={`${
        isEmbed ? "w-full" : "w-[88%] sm:w-[75%]"
      } shrink-0 snap-center space-y-2.5 overflow-hidden rounded-2xl border border-blue-100/80 bg-white/95 p-3 text-sm shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-block h-4 w-1 shrink-0 rounded-full bg-blue-600" />
          <h3 className="truncate text-sm font-extrabold text-slate-900">
            {cleanTitle || "လမ်းကြောင်းသတင်း"}
          </h3>
        </div>
        {total > 1 ? (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
            {index + 1}/{total}
          </span>
        ) : null}
      </div>

      {ytEmbed ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
          <iframe
            title={cleanTitle || "YouTube Video"}
            src={ytEmbed}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : ttEmbed ? (
        <div className="space-y-1.5">
          <div className="relative mx-auto aspect-[9/16] max-h-[578px] w-full max-w-[325px] overflow-hidden rounded-xl border border-slate-200 bg-black">
            <iframe
              title={cleanTitle || "TikTok Video"}
              src={ttEmbed}
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 hover:underline"
          >
            <span>TikTok တွင် တိုက်ရိုက်ဖွင့်ရန်</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      ) : fbEmbed ? (
        <div className="space-y-1.5">
          <div className="relative h-[540px] w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
            <iframe
              title={cleanTitle || "Facebook Post"}
              src={fbEmbed}
              referrerPolicy="no-referrer"
              className="h-full w-full border-0"
              scrolling="yes"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
          <a
            href={getFacebookOriginalUrl(src)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
          >
            <span>Facebook တွင် တိုက်ရိုက်ဖွင့်ရန်</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      ) : showImage ? (
        <button
          type="button"
          onClick={() => onOpenLightbox(index)}
          className="block w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50"
        >
          <img
            src={src}
            alt={cleanTitle || "လမ်းကြောင်းသတင်းပုံ"}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-auto w-full object-contain"
          />
        </button>
      ) : null}

      {showBody ? (
        <div className="px-0.5">
          <RouteNewsText row={r} />
        </div>
      ) : null}
    </div>
  );
}

function sortRouteNewsLatestFirst(list: RouteNews[]): RouteNews[] {
  return [...list].sort((a, b) => {
    const aOrder = a.sort_order ?? 0;
    const bOrder = b.sort_order ?? 0;
    if (aOrder !== bOrder) return bOrder - aOrder;
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime;
  });
}

export function RouteNewsSection({ rows }: { rows: RouteNews[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visible = sortRouteNewsLatestFirst(rows.filter((r) => r.is_visible !== false)).slice(0, 5);
  if (!visible.length) {
    return <p className="text-sm text-muted-foreground">သတင်းမရှိသေးပါ။</p>;
  }

  const lightboxRows = visible.filter((r) => {
    const src = extractMediaSource(r.image_url);
    return (
      Boolean(src) &&
      !getYouTubeEmbedUrl(src) &&
      !getTikTokEmbedUrl(src) &&
      !normalizeFacebookEmbedUrl(src)
    );
  });

  const currentLightboxRow =
    activeIndex !== null && lightboxRows[activeIndex]
      ? lightboxRows[activeIndex]
      : null;

  function openLightboxByVisibleIndex(visIdx: number) {
    const target = visible[visIdx];
    const targetSrc = extractMediaSource(target?.image_url);
    const lbIdx = lightboxRows.findIndex(
      (item) =>
        item.id === target?.id && extractMediaSource(item.image_url) === targetSrc
    );
    if (lbIdx >= 0) setActiveIndex(lbIdx);
  }

  return (
    <>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visible.map((r, i) => (
          <RouteNewsSlideCard
            key={r.id}
            r={r}
            index={i}
            total={visible.length}
            onOpenLightbox={openLightboxByVisibleIndex}
          />
        ))}
      </div>

      {currentLightboxRow && activeIndex !== null ? (
        <div
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col items-center gap-2 rounded-2xl bg-black p-2"
          >
            <div className="flex w-full items-center justify-between px-2 py-1 text-white">
              <p className="truncate text-sm font-extrabold">
                {currentLightboxRow.title || "ပုံကြီးကြည့်ရန်"}
              </p>
              <button
                type="button"
                aria-label="ပိတ်ရန်"
                onClick={() => setActiveIndex(null)}
                className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="relative flex w-full items-center justify-center">
              {lightboxRows.length > 1 ? (
                <button
                  type="button"
                  aria-label="ယခင်ပုံ"
                  onClick={() =>
                    setActiveIndex(
                      (prev) =>
                        ((prev ?? 0) - 1 + lightboxRows.length) %
                        lightboxRows.length
                    )
                  }
                  className="absolute left-2 z-10 rounded-full bg-black/65 p-2 text-white hover:bg-black"
                >
                  <ChevronLeft className="size-5" />
                </button>
              ) : null}

              <img
                src={extractMediaSource(currentLightboxRow.image_url)}
                alt={currentLightboxRow.title || "ပုံကြီးကြည့်ရန်"}
                className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain"
              />

              {lightboxRows.length > 1 ? (
                <button
                  type="button"
                  aria-label="နောက်ပုံ"
                  onClick={() =>
                    setActiveIndex(
                      (prev) => ((prev ?? 0) + 1) % lightboxRows.length
                    )
                  }
                  className="absolute right-2 z-10 rounded-full bg-black/65 p-2 text-white hover:bg-black"
                >
                  <ChevronRight className="size-5" />
                </button>
              ) : null}
            </div>

            {lightboxRows.length > 1 ? (
              <p className="text-xs font-bold text-white/80">
                {activeIndex + 1} / {lightboxRows.length}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
