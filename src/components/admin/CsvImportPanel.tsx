import { useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import { CheckCircle2, Download, Loader2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { IMPORT_TYPES, autoMapping, csvTemplate, parseCsv, prepareImport, type ImportKind, type Mapping, type ParsedCsv } from "@/lib/csv-import";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectClass = "h-10 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground";
function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

async function insertRows(kind: ImportKind, rows: ReturnType<typeof prepareImport>["rows"], ids: string[]) {
  const payload = rows.map((row, i) => ({ ...row, id: ids[i] }));
  // Stable IDs make retry safe after a response is lost; never overwrite existing rows.
  switch (kind) {
    case "posts": return supabase.from(kind).upsert(payload as Database["public"]["Tables"]["posts"]["Insert"][], { onConflict: "id", ignoreDuplicates: true }).select("id");
    case "notice_letters": return supabase.from(kind).upsert(payload as Database["public"]["Tables"]["notice_letters"]["Insert"][], { onConflict: "id", ignoreDuplicates: true }).select("id");
    case "notifications": return supabase.from(kind).upsert(payload as Database["public"]["Tables"]["notifications"]["Insert"][], { onConflict: "id", ignoreDuplicates: true }).select("id");
    case "estate_listings": return supabase.from(kind).upsert(payload as Database["public"]["Tables"]["estate_listings"]["Insert"][], { onConflict: "id", ignoreDuplicates: true }).select("id");
    case "travel_posts": return supabase.from(kind).upsert(payload as Database["public"]["Tables"]["travel_posts"]["Insert"][], { onConflict: "id", ignoreDuplicates: true }).select("id");
  }
}

export function CsvImportPanel({ refresh }: { refresh: () => Promise<void> }) {
  const [kind, setKind] = useState<ImportKind>("posts");
  const [csv, setCsv] = useState<ParsedCsv | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [filename, setFilename] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const [completed, setCompleted] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const running = useRef(false);
  const ids = useRef<string[]>([]);
  const prepared = useMemo(() => csv ? prepareImport(kind, csv, mapping) : null, [kind, csv, mapping]);
  function resetReview() { setReview(false); setCompleted(null); ids.current = []; setError(""); }
  async function readFile(file?: File) {
    if (!file) return;
    resetReview(); setCsv(null); setFilename(""); setBusy(true);
    try {
      if (!/\.csv$/i.test(file.name)) throw new Error("CSV ဖိုင်သာ ရွေးပါ။");
      if (file.size > 5 * 1024 * 1024) throw new Error("ဖိုင်အရွယ်အစား 5 MB ထက်မကျော်ရပါ။");
      const text = await file.text();
      if (text.includes("\uFFFD")) throw new Error("မြန်မာစာအတွက် UTF-8 CSV ဖိုင်ဖြင့် သိမ်းပြီး ပြန်တင်ပါ။");
      const parsed = parseCsv(text);
      setCsv(parsed); setMapping(autoMapping(kind, parsed.headers)); setFilename(file.name);
    } catch (e) { setError(e instanceof Error ? e.message : "ဖိုင်ဖတ်မရပါ။"); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  async function submit() {
    if (running.current || !prepared || prepared.errors.length || !review || completed !== null) return;
    running.current = true; setBusy(true); setError("");
    try {
      if (!ids.current.length) ids.current = prepared.rows.map(() => crypto.randomUUID());
      const result = await insertRows(kind, prepared.rows, ids.current);
      if (result.error) throw result.error;
      setCompleted(prepared.rows.length);
      try { await refresh(); } catch { setError("တင်သွင်းပြီးပါပြီ။ စာရင်းအသစ်ရယူရန် ပြန်ဖွင့်ပါ။"); }
    } catch (e) { setError(`တင်သွင်းမှု မအောင်မြင်ပါ။ ${e instanceof Error ? e.message : (e as { message?: string }).message ?? "ပြန်ကြိုးစားပါ။"}`); }
    finally { setBusy(false); running.current = false; }
  }
  const definition = IMPORT_TYPES[kind];
  return <section className="space-y-5">
    <h2 className="text-lg font-bold text-primary">CSV အစုလိုက်တင်သွင်းရန်</h2>
    <div className="space-y-2"><Label htmlFor="csv-kind">ထည့်သွင်းမည့်အမျိုးအစား</Label><select id="csv-kind" className={selectClass} value={kind} disabled={busy} onChange={e => { const next = e.target.value as ImportKind; setKind(next); resetReview(); if (csv) setMapping(autoMapping(next, csv.headers)); }}>{Object.entries(IMPORT_TYPES).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></div>
    <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => download(csvTemplate(kind), `${kind}-template.csv`)}><Download className="size-4" />CSV နမူနာ</Button><Button variant="outline" disabled={busy} onClick={() => input.current?.click()}><Upload className="size-4" />CSV ဖိုင်ရွေးမည်</Button><Input ref={input} type="file" accept=".csv,text/csv" aria-label="CSV ဖိုင်" className="hidden" onChange={e => void readFile(e.target.files?.[0])} /></div>
    {filename && <p className="break-all text-sm text-muted-foreground">{filename} · {csv?.rows.length} အတန်း</p>}
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {busy && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" />လုပ်ဆောင်နေသည်…</p>}
    {csv && completed === null && <>
      <h3 className="font-semibold">အကွက်ချိတ်ဆက်မှု</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{definition.fields.map(f => <div className="min-w-0 space-y-1" key={f.key}><Label htmlFor={`csv-${f.key}`}>{f.label}{f.required ? " *" : ""}</Label><select id={`csv-${f.key}`} className={selectClass} value={mapping[f.key] ?? ""} disabled={busy} onChange={e => { resetReview(); setMapping(m => ({ ...m, [f.key]: e.target.value })); }}><option value="">မချိတ်ဆက်ပါ</option>{csv.headers.map(h => <option key={h} value={h}>{h}</option>)}</select></div>)}</div>
      <Button disabled={busy} variant="secondary" onClick={() => { setReview(true); setError(""); }}>စစ်ဆေးမည်</Button>
      {review && prepared && <div className="space-y-3">
        <h3 className="font-semibold">တင်သွင်းမည့်စာရင်း · {prepared.rows.length} အတန်း</h3>
        <p className="text-sm text-muted-foreground">{kind === "estate_listings" ? "အခြေအနေအလွတ်: စစ်ဆေးဆဲ (pending)" : "ပြသမှုအလွတ်: ပြမည်"}</p>
        {prepared.errors.length > 0 && <><p role="alert" className="text-sm text-destructive">အမှားပါသောအတန်း {prepared.errors.length} ခု</p><div className="max-h-64 overflow-y-auto space-y-2">{prepared.errors.map(issue => <p key={issue.row} className="break-words text-sm text-destructive">အတန်း {issue.row}: {issue.message}</p>)}</div><Button variant="outline" onClick={() => download("\uFEFF" + Papa.unparse({ fields: [...csv.headers, "import_error"], data: prepared.errors.map(issue => [...csv.rows[issue.row - 2], issue.message]) }, { escapeFormulae: true }), `${kind}-errors.csv`)}><Download className="size-4" />အမှားစာရင်း</Button></>}
        <div className="max-h-80 overflow-auto border border-border"><table className="w-full text-left text-xs"><thead className="bg-muted"><tr><th className="p-2">အတန်း</th>{definition.fields.filter(f => mapping[f.key] || f.key === "status" || f.key === "is_visible").map(f => <th className="min-w-28 p-2" key={f.key}>{f.label}</th>)}</tr></thead><tbody>{prepared.rows.slice(0, 20).map((row, i) => <tr key={i} className="border-t border-border"><td className="p-2">{i + 2}</td>{definition.fields.filter(f => mapping[f.key] || f.key === "status" || f.key === "is_visible").map(f => <td className="max-w-64 break-words p-2" key={f.key}>{String(row[f.key] ?? "—")}</td>)}</tr>)}</tbody></table></div>
        {prepared.rows.length > 20 && <p className="text-xs text-muted-foreground">ပထမ အတန်း ၂၀ · စုစုပေါင်း {prepared.rows.length}</p>}
        <Button disabled={busy || prepared.errors.length > 0} onClick={() => void submit()}><Upload className="size-4" />{prepared.rows.length} အတန်း ထည့်သွင်းမည်</Button>
      </div>}
    </>}
    {completed !== null && <div role="status" className="space-y-3 border-t border-border pt-4"><p className="flex items-start gap-2 font-semibold text-primary"><CheckCircle2 className="size-5 shrink-0" />{definition.label} · {completed} အတန်း တင်သွင်းပြီးပါပြီ။</p><Button variant="outline" onClick={() => { resetReview(); setCsv(null); setFilename(""); }}>နောက်ထပ်ဖိုင် တင်မည်</Button></div>}
  </section>;
}