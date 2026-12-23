import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { RouteNews } from "@/lib/data";

export function RouteNewsText({
  row,
}: {
  row: Pick<RouteNews, "body" | "color" | "style">;
}) {
  const text = (
    <span style={{ color: row.color }} className="whitespace-pre-wrap font-semibold">
      {row.body}
    </span>
  );

  if (row.style === "scroll") {
    const cleanText = row.body.replace(/\s*\n\s*/g, " · ");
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
        <div className="animate-seamless-marquee font-semibold" style={{ color: row.color }}>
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
  const src = r.image_url?.trim();
  const showImage = Boolean(src) && !imgFailed;
  const cleanTitle = r.title?.trim() ?? "";
  const cleanBody = r.body?.trim() ?? "";
  const showBody =
    Boolean(cleanBody) && cleanBody !== cleanTitle && cleanBody !== "ပုံသတင်း";

  return (
    <div className="w-[88%] shrink-0 snap-center space-y-2.5 overflow-hidden rounded-2xl border border-blue-100/80 bg-white/95 p-3 text-sm shadow-sm sm:w-[75%]">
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

      {showImage && src ? (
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

export function RouteNewsSection({ rows }: { rows: RouteNews[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visible = rows.filter((r) => r.is_visible).slice(0, 5);
  if (!visible.length) {
    return <p className="text-sm text-muted-foreground">သတင်းမရှိသေးပါ။</p>;
  }

  const lightboxRows = visible.filter((r) => Boolean(r.image_url?.trim()));
  const currentLightboxRow =
    activeIndex !== null && lightboxRows[activeIndex]
      ? lightboxRows[activeIndex]
      : null;

  function openLightboxByVisibleIndex(visIdx: number) {
    const target = visible[visIdx];
    const lbIdx = lightboxRows.findIndex((item) => item.id === target?.id);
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
                src={currentLightboxRow.image_url ?? ""}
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
