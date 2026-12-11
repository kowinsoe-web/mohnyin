import Papa from "papaparse";
import { validateTravel } from "@/lib/travel-rules";

export type ImportKind = "posts" | "notice_letters" | "notifications" | "estate_listings" | "travel_posts";
type Field = { key: string; label: string; required?: boolean; type?: "boolean" | "number" | "date" | "url" };
const visible: Field = { key: "is_visible", label: "ပြမည် / မပြမည်", type: "boolean" };
const created: Field = { key: "created_at", label: "မူလတင်သည့်ရက်", type: "date" };
const field = (key: string, label: string, required = false): Field => ({ key, label, required });
export const IMPORT_TYPES: Record<ImportKind, { label: string; fields: Field[] }> = {
  posts: { label: "ပို့စ်ဟောင်းများ", fields: [field("title", "ခေါင်းစဉ်", true), field("body", "အကြောင်းအရာ", true), ...["image", "facebook", "tiktok", "website"].map(key => ({ key: `${key}_url`, label: `${key} URL`, type: "url" as const })), ...["facebook", "tiktok", "website"].map(key => field(`${key}_label`, `${key} စာသား`)), { key: "is_pinned", label: "ထိပ်တွင်ထားမည်", type: "boolean" }, visible, created] },
  notice_letters: { label: "ကြေညာချက် / အသိပေးစာ", fields: [field("title", "ခေါင်းစဉ်", true), field("body", "အကြောင်းအရာ", true), field("style", "ပုံစံ"), field("color", "အရောင်"), { key: "sort_order", label: "အစဉ်", type: "number" }, visible, created] },
  notifications: { label: "နိုတီ ကြေညာချက်များ", fields: [field("title", "ခေါင်းစဉ်", true), field("message", "အကြောင်းအရာ", true), { key: "image_url", label: "ပုံ URL", type: "url" }, { key: "send_at", label: "ပို့မည့်ရက် / အချိန်", type: "date" }, visible, created] },
  estate_listings: { label: "အိမ်ခြံမြေစာရင်းများ", fields: [field("title", "ခေါင်းစဉ်", true), field("property_type", "အိမ်ခြံမြေ အမျိုးအစား", true), field("guest_name", "တင်သူအမည်"), field("land_type", "မြေအမျိုးအစား"), { key: "price", label: "ဈေးနှုန်း (ကျပ်)", type: "number" }, field("area", "အကျယ်အဝန်း"), field("length", "အလျား"), field("width", "အနံ"), field("phone", "ဖုန်း", true), field("viber", "Viber"), field("location", "တည်နေရာ"), field("description", "အသေးစိတ်"), field("status", "အခြေအနေ"), created] },
  travel_posts: { label: "ခရီးသွားလမ်းညွှန်များ", fields: [field("town", "မြို့အမည်", true), field("name", "အမည်", true), field("category", "အမျိုးအစား", true), field("description", "အကြောင်းအရာ", true), field("phone", "ဖုန်း", true), field("viber", "Viber"), { key: "facebook_url", label: "Facebook URL", type: "url" }, created] },
};
export type ParsedCsv = { headers: string[]; rows: string[][] };
export type Mapping = Record<string, string>;
export type ImportRow = Record<string, string | number | boolean>;
export function parseCsv(text: string): ParsedCsv {
  const result = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { skipEmptyLines: "greedy" });
  const fatal = result.errors.filter(e => e.code !== "UndetectableDelimiter");
  if (fatal.length) throw new Error(`CSV ဖိုင်အမှား: ${fatal[0].message}`);
  const [first, ...rows] = result.data;
  if (!first || !rows.length) throw new Error("ခေါင်းစီးနှင့် အချက်အလက်အတန်းများ ပါဝင်ရပါမည်။");
  const headers = first.map(h => h.trim());
  if (headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error("ခေါင်းစီးအလွတ် သို့မဟုတ် ထပ်နေသောခေါင်းစီးများကို စစ်ဆေးပါ။");
  if (rows.length > 1000) throw new Error("တစ်ကြိမ်လျှင် အတန်း ၁၀၀၀ အထိသာ တင်နိုင်ပါသည်။");
  if (rows.some(row => row.length !== headers.length)) throw new Error("အတန်းတစ်ခုစီ၏ အကွက်အရေအတွက် မတူပါ။");
  return { headers, rows };
}
export function autoMapping(kind: ImportKind, headers: string[]): Mapping {
  const normalize = (s: string) => s.toLowerCase().replace(/[\s_-]/g, "");
  return Object.fromEntries(IMPORT_TYPES[kind].fields.map(f => [f.key, headers.find(h => normalize(h) === normalize(f.key) || h === f.label) ?? ""]));
}
export function prepareImport(kind: ImportKind, csv: ParsedCsv, mapping: Mapping) {
  const errors: { row: number; message: string }[] = [];
  const rows: ImportRow[] = [];
  const seen = new Set<string>();
  csv.rows.forEach((source, index) => {
    const values: ImportRow = kind === "estate_listings" ? { status: "pending", price: 0 } : { is_visible: true };
    if (kind === "travel_posts") Object.assign(values, { viber: "", facebook_url: "" });
    const issues: string[] = [];
    for (const f of IMPORT_TYPES[kind].fields) {
      const column = csv.headers.indexOf(mapping[f.key]);
      const value = column < 0 ? "" : source[column].trim();
      if (!value) { if (f.required) issues.push(`${f.label} လိုအပ်ပါသည်။`); continue; }
      if (f.type === "boolean") {
        const normalized = value.toLowerCase();
        if (["true", "1", "yes", "ပြမည်"].includes(normalized)) values[f.key] = true;
        else if (["false", "0", "no", "မပြမည်"].includes(normalized)) values[f.key] = false;
        else issues.push(`${f.label}: true / false သုံးပါ။`);
      } else if (f.type === "number") {
        const n = Number(value);
        if (!Number.isFinite(n) || n < 0 || (f.key === "sort_order" && !Number.isInteger(n))) issues.push(`${f.label}: သုညနှင့်အထက် ကိန်းဂဏန်း ထည့်ပါ။`);
        else values[f.key] = n;
      } else if (f.type === "date") {
        if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value.slice(0, 10) && value.length === 10) issues.push(`${f.label}: YYYY-MM-DD သို့မဟုတ် အချိန်ဇုန်ပါ ISO ရက်စွဲ ထည့်ပါ။`);
        else values[f.key] = new Date(value).toISOString();
      } else if (f.type === "url") {
        try { const url = new URL(value); if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error(); values[f.key] = value; } catch { issues.push(`${f.label}: HTTP / HTTPS လင့်ခ်မှန် ထည့်ပါ။`); }
      } else values[f.key] = value;
    }
    if (kind === "travel_posts" && !issues.length) {
      const issue = validateTravel({ town: String(values.town ?? ""), name: String(values.name ?? ""), category: String(values.category ?? ""), description: String(values.description ?? ""), phone: String(values.phone ?? ""), viber: String(values.viber ?? ""), facebook_url: String(values.facebook_url ?? "") });
      if (issue) issues.push(issue);
    }
    if (kind === "estate_listings") {
      if (!["pending", "approved", "rejected"].includes(String(values.status))) issues.push("အခြေအနေ: pending / approved / rejected သုံးပါ။");
      if (String(values.title ?? "").length > 300 || String(values.guest_name ?? "").length > 100 || String(values.description ?? "").length > 10000) issues.push("အိမ်ခြံမြေ အကွက်စာသား အရှည်ကျော်လွန်နေပါသည်။");
    }
    if (kind === "notice_letters") {
      if (String(values.body ?? "").length > 300) issues.push("အသိပေးစာ အကြောင်းအရာ စာလုံး ၃၀၀ ထက်မကျော်ရပါ။");
      if (values.style && !["plain", "blink", "marquee"].includes(String(values.style))) issues.push("ပုံစံ: plain / blink / marquee သုံးပါ။");
      if (values.color && !/^#[\da-f]{6}$/i.test(String(values.color))) issues.push("အရောင်: #RRGGBB သုံးပါ။");
    }
    const fingerprint = JSON.stringify(values);
    if (seen.has(fingerprint)) issues.push("CSV ဖိုင်အတွင်း အတန်းထပ်နေပါသည်။");
    seen.add(fingerprint);
    if (issues.length) errors.push({ row: index + 2, message: issues.join(" ") });
    rows.push(values);
  });
  return { rows, errors };
}
export function csvTemplate(kind: ImportKind) {
  return "\uFEFF" + Papa.unparse([IMPORT_TYPES[kind].fields.map(f => f.key)]);
}