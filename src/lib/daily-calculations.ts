import { supabase } from "@/integrations/supabase/client";

export type BuiltinCalcKey =
  | "fuel"
  | "meter"
  | "gold"
  | "timber"
  | "interest"
  | "distance"
  | "age"
  | "land"
  | "lottery"
  | "team"
  | "password";

export type CalcField = {
  id: string;
  key: string;
  label: string;
  unit?: string;
};

export type CalcExtraResult = {
  label: string;
  expression: string;
  unit?: string;
};

export type CalcFormula = {
  id: string;
  builtin_key?: BuiltinCalcKey;
  title: string;
  description?: string;
  fields: CalcField[];
  expression: string;
  result_label: string;
  result_unit: string;
  extra_results?: CalcExtraResult[];
  is_visible: boolean;
  sort_order: number;
};

export const CALC_SETTINGS_KEY = "daily_calculations_v2";
export const CALC_CACHE_KEY = "daily-calculations-cache-v2";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
export const toLatinDigits = (s: string) => s.replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)));

export const DEFAULT_CALCULATIONS: CalcFormula[] = [
  {
    id: "builtin-fuel",
    builtin_key: "fuel",
    title: "စက်သုံးဆီတွက်နည်း (လီတာ / ဂါလံ / ပေပါ)",
    description: "၁ ပေပါ = ၅၀ ဂါလံ = ၂၂၀ လီတာ (၁ ဂါလံ = ၄.၄ လီတာ) နှုန်းဖြင့် အပြန်အလှန် တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "ကျပ်",
    is_visible: true,
    sort_order: 1,
  },
  {
    id: "builtin-meter",
    builtin_key: "meter",
    title: "မီတာခ တွက်နည်း (လျှပ်စစ်မီတာ ယူနစ်)",
    description: "အိမ်သုံး နှင့် အိမ်သုံးမဟုတ်သည့် အမျိုးအစားအလိုက် မီတာယူနစ် ကျသင့်ငွေကို အလွှာလိုက် တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "ကျပ်",
    is_visible: true,
    sort_order: 2,
  },
  {
    id: "builtin-gold",
    builtin_key: "gold",
    title: "ရွှေဈေး နှင့် ကမ္ဘာ့ရွှေဈေး တွက်နည်း",
    description: "မြန်မာရွှေ (ကျပ်၊ ပဲ၊ ရွေး၊ ဆန်စေ့) နှင့် ကမ္ဘာ့ရွှေဈေး (၁ ကျပ်သားဈေး) တို့ကို တစ်နေရာတည်း တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "ကျပ်",
    is_visible: true,
    sort_order: 3,
  },
  {
    id: "builtin-timber",
    builtin_key: "timber",
    title: "သစ်တန်ဖိုး တွက်နည်း",
    description: "သစ်အရွယ်အစား (လက်မ × လက်မ)၊ ပေအရှည်၊ အချောင်းရေ နှင့် ၁ တန်ဈေးနှုန်း တို့ဖြင့် သစ်တန်နှင့် ကျသင့်ငွေကို တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "ကျပ်",
    is_visible: true,
    sort_order: 4,
  },
  {
    id: "builtin-interest",
    builtin_key: "interest",
    title: "အတိုးနှုန်းတွက်နည်း (လစဉ်)",
    description: "အရင်းငွေ၊ တစ်လအတိုးနှုန်း (%) နှင့် လအရေအတွက် ထည့်သွင်း၍ လစဉ်အတိုးနှင့် စုစုပေါင်းငွေကို တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "ကျပ်",
    is_visible: true,
    sort_order: 5,
  },
  {
    id: "builtin-distance",
    builtin_key: "distance",
    title: "ခရီးအကွာအဝေး နှင့် ကြာချိန် / ဆီစားနှုန်း",
    description: "ကီလိုမီတာ / မိုင် ပြောင်းလဲခြင်း၊ ကား / ဆိုင်ကယ် / စက်ဘီး ကြာချိန်နှင့် အိမ်စီးကား ဆီကုန်ကျမှု တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "မိုင်",
    is_visible: true,
    sort_order: 6,
  },
  {
    id: "builtin-age",
    builtin_key: "age",
    title: "အသက်တွက်ချက်ခြင်း (နှစ် / လ / ရက်)",
    description: "မွေးနေ့မှ စတင်၍ အသက်ကို နှစ်/လ/ရက် အထိ တိတိကျကျ တွက်ချက်ပြီး နောက်လာမည့် မွေးနေ့နှင့် မွေးဖွားပြီး ရက်ပေါင်းကိုပါ ပြသပေးပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "နှစ်",
    is_visible: true,
    sort_order: 7,
  },
  {
    id: "builtin-land",
    builtin_key: "land",
    title: "အိမ်ခြံမြေ ဧရိယာ နှင့် တန်ဖိုး တွက်ချက်ခြင်း",
    description: "အလျား (ပေ) × အနံ (ပေ) ဖြင့် စတုရန်းပေ၊ မြေဧက နှင့် ၁ စတုရန်းပေ တန်ဖိုးတို့ကို တွက်ချက်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "ကျပ်",
    is_visible: true,
    sort_order: 8,
  },
  {
    id: "builtin-lottery",
    builtin_key: "lottery",
    title: "မဲနှိုက်ခြင်း / ဆုမဲ (ကျပန်း ရွေးချယ်)",
    description: "ကိန်းဂဏန်း သို့မဟုတ် အမည် စသည့် စာရင်းမှ တစ်ခုကို ကျပန်း မဲနှိုက်ရွေးချယ်ပါသည်။",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "",
    is_visible: true,
    sort_order: 9,
  },
  {
    id: "builtin-team",
    builtin_key: "team",
    title: "အဖွဲ့ခွဲခြားခြင်း နှင့် ဦးဆောင်သူရွေးချယ်ခြင်း",
    description: "ကျပန်း အသင်းခွဲကာ အစီအစဉ်တာဝန်ခံ/ကိုယ်စားလှယ်ကို ဆုံးဖြတ်ခြင်း",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "",
    is_visible: true,
    sort_order: 10,
  },
  {
    id: "builtin-password",
    builtin_key: "password",
    title: "စကားဝှက်ထုတ်လုပ်ခြင်း (Password)",
    description: "လုံခြုံသော ကျပန်း password ကို ထုတ်လုပ်ပါ",
    fields: [],
    expression: "0",
    result_label: "",
    result_unit: "",
    is_visible: true,
    sort_order: 11,
  },
];

const db = supabase as any;

export async function fetchCalculations(): Promise<CalcFormula[]> {
  const { data, error } = await db
    .from("app_settings")
    .select("value")
    .eq("key", CALC_SETTINGS_KEY)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const list = data?.value?.list;
  if (!Array.isArray(list) || list.length === 0) return DEFAULT_CALCULATIONS;

  const existingKeys = new Set(list.map((x: CalcFormula) => x.builtin_key).filter(Boolean));
  const merged = [...list];
  for (const def of DEFAULT_CALCULATIONS) {
    if (def.builtin_key && !existingKeys.has(def.builtin_key)) {
      merged.push({ ...def, sort_order: merged.length + 1 });
    }
  }
  return merged.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

export async function saveCalculations(list: CalcFormula[]): Promise<void> {
  const ordered = list.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
  const { error } = await db.from("app_settings").upsert({
    key: CALC_SETTINGS_KEY,
    value: { list: ordered },
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export function evaluateFormula(expression: string, values: Record<string, number>): number | null {
  const cleanExpr = toLatinDigits(expression)
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .trim();
  if (!cleanExpr) return null;

  if (!/^[0-9a-zA-Z_+\-*/().%\s]+$/.test(cleanExpr)) return null;
  if (/\b(?:window|document|globalThis|eval|Function|constructor|prototype|__proto__|return|new|this)\b/i.test(cleanExpr)) {
    return null;
  }

  const keys = Object.keys(values).sort((a, b) => b.length - a.length);
  let substituted = cleanExpr;
  for (const k of keys) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(k)) continue;
    const val = Number.isFinite(values[k]) ? values[k] : 0;
    const re = new RegExp(`\\b${k}\\b`, "gi");
    substituted = substituted.replace(re, `(${val})`);
  }

  if (!/^[0-9+\-*/().%\s]+$/.test(substituted)) return null;

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict"; return (${substituted});`);
    const result = Number(fn());
    return Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}
