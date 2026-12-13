import type { RouteNews } from "@/lib/data";

export function RouteNewsText({ row }: { row: Pick<RouteNews, "body" | "color" | "style"> }) {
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

export function RouteNewsSection({ rows }: { rows: RouteNews[] }) {
  const visible = rows.filter((r) => r.is_visible);
  if (!visible.length) return <p className="text-sm text-muted-foreground">သတင်းမရှိသေးပါ။</p>;
  return (
    <div className="space-y-2">
      {visible.map((r) => (
        <div
          key={r.id}
          className="overflow-hidden rounded-2xl border border-blue-100/80 bg-white/95 px-3.5 py-3 text-sm shadow-sm"
        >
          <RouteNewsText row={r} />
        </div>
      ))}
    </div>
  );
}
