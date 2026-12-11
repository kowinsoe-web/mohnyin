import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchRouteNews, type RouteNews, type Section } from "@/lib/data";
import { SectionsPanel } from "@/components/admin/AdminPanels";
import { RouteNewsText } from "@/components/app/RouteNewsSection";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const MAX = 1000;
const STYLES = [
  { v: "scroll", l: "စာတန်းပြေး (ဘေးတိုက်)" },
  { v: "blink", l: "မိတ်တုတ်မိတ်တုတ်" },
  { v: "static", l: "ရိုးရိုး" },
];

export function RouteNewsPanel({ sections, refreshSections }: { sections: Section[]; refreshSections: () => void }) {
  const [rows, setRows] = useState<RouteNews[]>([]);
  const [body, setBody] = useState("");
  const [color, setColor] = useState("#1d4ed8");
  const [style, setStyle] = useState("scroll");
  const load = useCallback(async () => {
    try { setRows(await fetchRouteNews()); }
    catch (error) { toast.error(error instanceof Error ? error.message : "သတင်းများ ရယူ၍မရပါ။"); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(p: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await p;
    if (error) toast.error(error.message); else toast.success("သိမ်းဆည်းပြီးပါပြီ။");
    void load();
  }
  async function add() {
    if (!body.trim()) return toast.error("စာသားထည့်ပါ။");
    const sort = rows.length ? Math.max(...rows.map((r) => r.sort_order)) + 1 : 0;
    await run(supabase.from("route_news").insert({ body: body.trim(), color, style, sort_order: sort }));
    setBody("");
  }
  async function move(i: number, dir: -1 | 1) {
    const a = rows[i], b = rows[i + dir];
    if (!b) return;
    const sa = a.sort_order === b.sort_order ? i + dir : b.sort_order;
    const sb = a.sort_order === b.sort_order ? i : a.sort_order;
    await supabase.from("route_news").update({ sort_order: sa }).eq("id", a.id);
    await run(supabase.from("route_news").update({ sort_order: sb }).eq("id", b.id));
  }

  const sel = "h-9 rounded-md border bg-background px-2 text-sm";
  return (
    <div className="space-y-3">
      <SectionsPanel rows={sections.filter((section) => section.key === "route_news")} refresh={refreshSections} />
      <div className="space-y-2 rounded-xl border bg-card p-3">
        <p className="text-sm font-bold">လမ်းကြောင်းသတင်း အသစ်</p>
        <Textarea rows={4} maxLength={MAX} value={body} onChange={(e) => setBody(e.target.value)} placeholder="သတင်းစာသား (အများဆုံး ၁၀၀၀ လုံး)" />
        <p className="text-right text-xs text-muted-foreground">{body.length}/{MAX}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1 text-xs">အရောင်
            <input type="color" aria-label="စာသားအရောင်" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 rounded border" />
          </label>
          <select aria-label="ပြသပုံ" className={sel} value={style} onChange={(e) => setStyle(e.target.value)}>
            {STYLES.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
          <Button onClick={add}><Plus className="size-4" /> ထည့်မည်</Button>
        </div>
        {body.trim() ? <div className="rounded-lg border p-2 text-sm"><RouteNewsText row={{ body, color, style }} /></div> : null}
      </div>

      {rows.map((r, i) => (
        <div key={r.id} className="space-y-2 rounded-xl border bg-card p-3">
          <div className="rounded-lg border p-2 text-sm"><RouteNewsText row={r} /></div>
          <div className="flex flex-wrap items-center gap-2">
            <input type="color" aria-label="စာသားအရောင်" defaultValue={r.color} onBlur={(e) => e.target.value !== r.color && run(supabase.from("route_news").update({ color: e.target.value }).eq("id", r.id))} className="h-9 w-12 rounded border" />
            <select aria-label="ပြသပုံ" className={sel} value={r.style} onChange={(e) => run(supabase.from("route_news").update({ style: e.target.value }).eq("id", r.id))}>
              {STYLES.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
            <label className="flex items-center gap-1 text-xs">
              <Switch checked={r.is_visible} onCheckedChange={(v) => run(supabase.from("route_news").update({ is_visible: v }).eq("id", r.id))} /> ပြမည်
            </label>
            <Button size="icon" variant="outline" aria-label="အပေါ်ရွှေ့" onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
            <Button size="icon" variant="outline" aria-label="အောက်ရွှေ့" onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
            <Button size="icon" variant="destructive" aria-label="ဖျက်မည်" onClick={() => confirm("ဖျက်မှာလား?") && run(supabase.from("route_news").delete().eq("id", r.id))}><Trash2 className="size-4" /></Button>
          </div>
        </div>
      ))}
    </div>
  );
}
