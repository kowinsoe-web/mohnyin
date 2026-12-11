import type { AppBundle, TrainWithStops } from "./data";

export type KnowledgeRow = { id: string; category: string; title: string; content: string; is_visible: boolean; updated_at: string };
export const NO_LOCAL_ANSWER = "ဖုန်းထဲသိမ်းထားသော အချက်အလက်များတွင် ဤမေးခွန်းအတွက် အဖြေမရှိပါ။";
const normalize = (text: string) => text.normalize("NFC").replace(/ကန့်/g, "ကန့်").replace(/[\u200b-\u200d\s]/g, "").toLowerCase();
const categories: Record<string, string[]> = {
  electricity: ["မီး", "လျှပ်စစ်"], road: ["ကားလမ်း", "လမ်းသတင်း"], phone: ["ဖုန်း", "အင်တာနက်"],
};

function trainAnswer(question: string, train: TrainWithStops, names: string[]) {
  const stops = train.stops.filter(s => s.stops).sort((a, b) => a.stop_order - b.stop_order);
  const matches = names.map(name => stops.find(s => s.station_name === name)).filter(s => s !== undefined);
  if (names.length >= 2 && (matches.length < 2 || matches[0].stop_order >= matches[1].stop_order)) return null;
  const lines = [`ရထားအမှတ် ${train.number} ${train.name} (${train.origin} → ${train.destination})`, `ထွက်ချိန် ${train.depart_time}`];
  const selected = matches.length ? matches : stops;
  for (const stop of selected) lines.push(`${stop.station_name} — ဆိုက် ${stop.arrive_time ?? "—"} / ထွက် ${stop.depart_time ?? "—"}`);
  if (/ခ|ဈေး|စျေး|fare/.test(question) && matches.length >= 2) {
    const [from, to] = matches;
    if (from.fare_ordinary !== null && to.fare_ordinary !== null) lines.push(`ရိုးရိုးလက်မှတ်ခ ${Math.max(0, to.fare_ordinary - from.fare_ordinary)} ကျပ်`);
    if (train.has_upper_class && from.fare_upper !== null && to.fare_upper !== null) lines.push(`အထက်တန်းလက်မှတ်ခ ${Math.max(0, to.fare_upper - from.fare_upper)} ကျပ်`);
  }
  return lines.join("\n");
}

/** Deterministic retrieval only: no model, network request or generated facts. */
export function answerFromPhone(question: string, bundle: AppBundle | null): string {
  if (!bundle) return NO_LOCAL_ANSWER;
  const q = normalize(question);
  const stationNames = [...new Set(bundle.trains.flatMap(t => t.stops.map(s => s.station_name)))];
  const names = stationNames.filter(n => q.includes(normalize(n))).sort((a, b) => q.indexOf(normalize(a)) - q.indexOf(normalize(b)));
  const numbered = bundle.trains.filter(t => q.includes(normalize(t.number)) && t.number.trim());
  if (names.length || numbered.length || /ရထား|လက်မှတ်|အထက်တန်း|အချိန်ဇယား/.test(q)) {
    const answers = (numbered.length ? numbered : bundle.trains).filter(t => t.is_visible).map(t => trainAnswer(q, t, names)).filter(a => a !== null);
    return answers.length ? answers.join("\n\n") : NO_LOCAL_ANSWER;
  }
  const matchedCategories = Object.entries(categories).filter(([, words]) => words.some(w => q.includes(w))).map(([category]) => category);
  const info = (bundle.aiInfo ?? []).filter(r => r.is_visible && (matchedCategories.includes(r.category) || (r.title && q.includes(normalize(r.title))) || q.includes(normalize(r.category)) || normalize(r.content).includes(q)));
  if (info.length) return info.map(r => `${r.title || (categories[r.category]?.[0] ?? r.category)}\n${r.content}\n${r.updated_at.slice(0, 10)}`).join("\n\n");
  const news = (bundle.routeNews ?? []).filter(r => r.is_visible && q.length >= 2 && normalize(JSON.stringify(r)).includes(q));
  if (news.length) return news.map(r => r.body).join("\n\n");
  return NO_LOCAL_ANSWER;
}