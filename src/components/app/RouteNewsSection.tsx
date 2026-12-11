import type { RouteNews } from "@/lib/data";

export function RouteNewsText({ row }: { row: Pick<RouteNews, "body" | "color" | "style"> }) {
  const text = <span style={{ color: row.color }} className="whitespace-pre-wrap font-semibold">{row.body}</span>;
  if (row.style === "scroll") {
    return (
      <div className="overflow-hidden whitespace-nowrap">
        <div className="inline-block animate-marquee pl-[100%]" style={{ color: row.color }}>
          <span className="font-semibold">{row.body.replace(/\s*\n\s*/g, " · ")}</span>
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
        <div key={r.id} className="rounded-xl border bg-card p-3 text-sm shadow-card">
          <RouteNewsText row={r} />
        </div>
      ))}
    </div>
  );
}
