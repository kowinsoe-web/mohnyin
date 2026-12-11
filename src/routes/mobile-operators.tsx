import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Copy,
  PhoneCall,
  RefreshCw,
  Search,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { readCache, useOnline, writeCache } from "@/lib/offline";
import { SubpageHeader } from "@/components/SubpageHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/mobile-operators")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Mobile အော်ပရေတာများ | မိုးညှင်း ရထားခရီးစဉ်" },
      {
        name: "description",
        content:
          "MPT, Atom, U9, Mytel Package ဝယ်နည်း၊ စစ်နည်း၊ ဖုန်းနံပါတ်စစ်နည်း၊ ဘေချေး/လွှဲနည်းနှင့် SIM မှတ်ပုံတင်စစ်နည်း USSD ကုဒ်များ။",
      },
    ],
  }),
  component: MobileOperatorsPage,
});

export type MobileOperatorRow = {
  id: string;
  category: string;
  operator: string;
  ussd_code: string;
  note?: string | null;
  sort_order: number;
};

const CACHE_KEY = "mobile-operator-codes-v1";

export const DEFAULT_OPERATOR_CODES: MobileOperatorRow[] = [
  // Package ဝယ်နည်း
  { id: "def-1", category: "Package ဝယ်နည်း", operator: "MPT", ussd_code: "*777#", sort_order: 10 },
  { id: "def-2", category: "Package ဝယ်နည်း", operator: "Atom", ussd_code: "*979#", sort_order: 11 },
  { id: "def-3", category: "Package ဝယ်နည်း", operator: "U9", ussd_code: "*140#", sort_order: 12 },
  { id: "def-4", category: "Package ဝယ်နည်း", operator: "Mytel", ussd_code: "*966#", sort_order: 13 },

  // Package စစ်နည်း
  { id: "def-5", category: "Package စစ်နည်း", operator: "MPT", ussd_code: "*224#", sort_order: 20 },
  { id: "def-6", category: "Package စစ်နည်း", operator: "Atom", ussd_code: "*124*1#", sort_order: 21 },
  { id: "def-7", category: "Package စစ်နည်း", operator: "U9", ussd_code: "*4646#", sort_order: 22 },
  { id: "def-8", category: "Package စစ်နည်း", operator: "Mytel", ussd_code: "*124*3#", sort_order: 23 },

  // ဖုန်းနံပါတ်စစ်နည်း
  { id: "def-9", category: "ဖုန်းနံပါတ်စစ်နည်း", operator: "MPT", ussd_code: "*88#", sort_order: 30 },
  { id: "def-10", category: "ဖုန်းနံပါတ်စစ်နည်း", operator: "Atom", ussd_code: "*97#", sort_order: 31 },
  { id: "def-11", category: "ဖုန်းနံပါတ်စစ်နည်း", operator: "U9", ussd_code: "*133*6*2#", sort_order: 32 },
  { id: "def-12", category: "ဖုန်းနံပါတ်စစ်နည်း", operator: "Mytel", ussd_code: "*88#", sort_order: 33 },

  // ဖုန်းဘေချေးနည်း
  { id: "def-13", category: "ဖုန်းဘေချေးနည်း", operator: "MPT", ussd_code: "*800#", sort_order: 40 },
  { id: "def-14", category: "ဖုန်းဘေချေးနည်း", operator: "Atom", ussd_code: "*500#", sort_order: 41 },
  { id: "def-15", category: "ဖုန်းဘေချေးနည်း", operator: "U9", ussd_code: "*125#", sort_order: 42 },
  { id: "def-16", category: "ဖုန်းဘေချေးနည်း", operator: "Mytel", ussd_code: "*588#", sort_order: 43 },

  // ဖုန်းဘေလွှဲနည်း
  {
    id: "def-17",
    category: "ဖုန်းဘေလွှဲနည်း",
    operator: "MPT",
    ussd_code: "*223*ပမာဏ*ဖုန်းနံပါတ်#",
    note: "ဥပမာ - *223*1000*09xxxxxxxx#",
    sort_order: 50,
  },
  { id: "def-18", category: "ဖုန်းဘေလွှဲနည်း", operator: "Atom", ussd_code: "*979*4#", sort_order: 51 },
  {
    id: "def-19",
    category: "ဖုန်းဘေလွှဲနည်း",
    operator: "U9",
    ussd_code: "*155*ပမာဏ*ဖုန်းနံပါတ်#",
    note: "ဥပမာ - *155*1000*09xxxxxxxx#",
    sort_order: 52,
  },
  { id: "def-20", category: "ဖုန်းဘေလွှဲနည်း", operator: "Mytel", ussd_code: "*966*3#", sort_order: 53 },

  // Call Centre ဝန်ဆောင်မှုများ
  { id: "def-21", category: "Call Centre ဝန်ဆောင်မှုများ", operator: "MPT", ussd_code: "*106#", sort_order: 60 },
  { id: "def-22", category: "Call Centre ဝန်ဆောင်မှုများ", operator: "Atom", ussd_code: "*979#", sort_order: 61 },
  { id: "def-23", category: "Call Centre ဝန်ဆောင်မှုများ", operator: "U9", ussd_code: "*133#", sort_order: 62 },
  { id: "def-24", category: "Call Centre ဝန်ဆောင်မှုများ", operator: "Mytel", ussd_code: "*966#", sort_order: 63 },

  // SIM Card မှတ်ပုံတင်စစ်ရန်
  { id: "def-25", category: "SIM Card မှတ်ပုံတင်စစ်ရန်", operator: "MPT", ussd_code: "*601#", sort_order: 70 },
  { id: "def-26", category: "SIM Card မှတ်ပုံတင်စစ်ရန်", operator: "Atom", ussd_code: "*979*3*3#", sort_order: 71 },
  { id: "def-27", category: "SIM Card မှတ်ပုံတင်စစ်ရန်", operator: "U9", ussd_code: "*666#", sort_order: 72 },
  { id: "def-28", category: "SIM Card မှတ်ပုံတင်စစ်ရန်", operator: "Mytel", ussd_code: "*966*6#", sort_order: 73 },
];

const OPERATOR_STYLES: Record<
  string,
  {
    badge: string;
    codeText: string;
    button: string;
    rowBg: string;
  }
> = {
  MPT: {
    badge: "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950",
    codeText: "text-amber-700 dark:text-amber-300",
    button: "bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 hover:opacity-95",
    rowBg: "border-amber-200/80 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20",
  },
  Atom: {
    badge: "bg-gradient-to-r from-blue-600 to-cyan-500 text-white",
    codeText: "text-blue-700 dark:text-blue-300",
    button: "bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:opacity-95",
    rowBg: "border-blue-200/80 bg-blue-50/60 dark:border-blue-900/40 dark:bg-blue-950/20",
  },
  U9: {
    badge: "bg-gradient-to-r from-purple-600 to-pink-500 text-white",
    codeText: "text-purple-700 dark:text-purple-300",
    button: "bg-gradient-to-r from-purple-600 to-pink-500 text-white hover:opacity-95",
    rowBg: "border-purple-200/80 bg-purple-50/60 dark:border-purple-900/40 dark:bg-purple-950/20",
  },
  Mytel: {
    badge: "bg-gradient-to-r from-orange-600 to-red-500 text-white",
    codeText: "text-orange-700 dark:text-orange-300",
    button: "bg-gradient-to-r from-orange-600 to-red-500 text-white hover:opacity-95",
    rowBg: "border-orange-200/80 bg-orange-50/60 dark:border-orange-900/40 dark:bg-orange-950/20",
  },
};

const CATEGORY_HEADERS = [
  "from-indigo-600 to-blue-600",
  "from-emerald-600 to-teal-600",
  "from-sky-600 to-cyan-600",
  "from-amber-600 to-orange-600",
  "from-purple-600 to-pink-600",
  "from-rose-600 to-red-600",
  "from-teal-600 to-green-600",
];

function getOperatorStyle(op: string) {
  const key = Object.keys(OPERATOR_STYLES).find(
    (k) => k.toLowerCase() === op.trim().toLowerCase()
  );
  return (
    (key ? OPERATOR_STYLES[key] : null) ?? {
      badge: "bg-gradient-to-r from-teal-600 to-emerald-600 text-white",
      codeText: "text-teal-700 dark:text-teal-300",
      button: "bg-gradient-to-r from-teal-600 to-emerald-600 text-white hover:opacity-95",
      rowBg: "border-teal-200/80 bg-teal-50/60 dark:border-teal-900/40 dark:bg-teal-950/20",
    }
  );
}

function dialUssd(code: string) {
  // Replace Burmese placeholder words so user can fill amount/number in dialer
  const cleanCode = code
    .replace(/ပမာဏ/g, "")
    .replace(/ဖုန်းနံပါတ်/g, "")
    .replace(/\s+/g, "");
  const encoded = cleanCode.replace(/#/g, "%23");
  window.location.href = `tel:${encoded}`;
}

function MobileOperatorsPage() {
  const online = useOnline();
  const [rows, setRows] = useState<MobileOperatorRow[]>(
    () => readCache<MobileOperatorRow[]>(CACHE_KEY) ?? DEFAULT_OPERATOR_CODES
  );
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedOp, setSelectedOp] = useState<string>("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase
        .from("mobile_operator_codes" as never)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }) as unknown as Promise<{
        data: MobileOperatorRow[] | null;
        error: unknown;
      }>);
      if (!error && Array.isArray(data) && data.length > 0) {
        setRows(data);
        writeCache(CACHE_KEY, data);
      }
    } catch {
      // Keep offline cached rows
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const operators = useMemo(() => {
    const set = new Set<string>(["MPT", "Atom", "U9", "Mytel"]);
    for (const r of rows) {
      if (r.operator?.trim()) set.add(r.operator.trim());
    }
    return ["ALL", ...Array.from(set)];
  }, [rows]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (selectedOp !== "ALL" && r.operator.toLowerCase() !== selectedOp.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        r.category.toLowerCase().includes(q) ||
        r.operator.toLowerCase().includes(q) ||
        r.ussd_code.toLowerCase().includes(q) ||
        (r.note ?? "").toLowerCase().includes(q)
      );
    });

    const map = new Map<string, MobileOperatorRow[]>();
    for (const item of filtered) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [rows, query, selectedOp]);

  return (
    <div className="min-h-screen bg-background pb-16">
      <SubpageHeader
        title="Mobile အော်ပရေတာများ"
        subtitle="နံပါတ်ကို တစ်ချက်ထိရုံဖြင့် တိုက်ရိုက် ခေါ်ဆိုအသုံးပြုနိုင်ပါသည်"
      />

      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4">
        {/* Hero Card */}
        <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-600 to-purple-600 p-4 text-white shadow-card">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
              <Smartphone className="size-6" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                <Sparkles className="size-3" /> တစ်ချက်ထိရုံဖြင့် ဖုန်းခေါ်ဆိုမည် (One-Tap Dial)
              </div>
              <h2 className="text-base font-extrabold leading-snug">
                MPT · Atom · U9 · Mytel အမြန်ကုဒ်များ
              </h2>
              <p className="text-xs leading-relaxed text-white/90">
                လိုချင်သော ဝန်ဆောင်မှုအောက်မှ ကုဒ်နံပါတ်ကို ထိလိုက်သည်နှင့် ဖုန်းခေါ်ဆိုမှု စာမျက်နှာသို့ တိုက်ရိုက်ရောက်ရှိပါမည်။
              </p>
            </div>
          </div>
        </div>

        {/* Search & Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ရှာဖွေရန် (ဥပမာ - Package, ဘေချေး, *777#, SIM)..."
              className="h-11 rounded-2xl pl-10 pr-9 text-sm shadow-card"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
          {online ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void load()}
              disabled={loading}
              className="size-11 shrink-0 rounded-2xl"
              aria-label="အသစ်ပြန်ဆွဲရန်"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          ) : null}
        </div>

        {/* Operator Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {operators.map((op) => {
            const active = selectedOp === op;
            const style = op === "ALL" ? null : getOperatorStyle(op);
            return (
              <button
                key={op}
                type="button"
                onClick={() => setSelectedOp(op)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? op === "ALL"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : `${style?.badge} shadow-sm scale-[1.03]`
                    : "border border-border bg-card text-foreground/80 hover:bg-muted"
                }`}
              >
                {op === "ALL" ? "အားလုံး (All)" : op}
              </button>
            );
          })}
        </div>

        {/* Grouped Cards by Function Heading */}
        {grouped.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            ရှာဖွေသော အချက်အလက် မတွေ့ပါ။
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map(([category, items], catIdx) => {
              const headerGradient = CATEGORY_HEADERS[catIdx % CATEGORY_HEADERS.length];
              return (
                <section
                  key={category}
                  className="overflow-hidden rounded-3xl border border-border bg-card shadow-card"
                >
                  {/* Function Heading */}
                  <div
                    className={`flex items-center justify-between bg-gradient-to-r ${headerGradient} px-4 py-3 text-white`}
                  >
                    <h3 className="text-base font-extrabold tracking-wide drop-shadow-sm">
                      {category}
                    </h3>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                      {items.length} ခု
                    </span>
                  </div>

                  {/* Operator Rows */}
                  <div className="divide-y divide-border/60 p-2.5 space-y-2">
                    {items.map((item) => {
                      const st = getOperatorStyle(item.operator);
                      return (
                        <div
                          key={item.id}
                          onClick={() => dialUssd(item.ussd_code)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              dialUssd(item.ussd_code);
                            }
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 transition active:scale-[0.98] hover:opacity-95 ${st.rowBg}`}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-lg px-2.5 py-0.5 text-xs font-extrabold tracking-wide shadow-xs ${st.badge}`}
                              >
                                {item.operator}
                              </span>
                              <span
                                className={`font-mono text-base font-extrabold tracking-wide ${st.codeText}`}
                              >
                                {item.ussd_code}
                              </span>
                            </div>
                            {item.note ? (
                              <p className="text-[11px] font-medium text-muted-foreground">
                                {item.note}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="ကုဒ်ကူးယူရန်"
                              onClick={(e) => {
                                e.stopPropagation();
                                void navigator.clipboard?.writeText(item.ussd_code);
                                toast.success(`"${item.ussd_code}" ကို Copy ကူးပြီးပါပြီ။`);
                              }}
                              className="flex size-9 items-center justify-center rounded-xl border border-border bg-background/80 text-muted-foreground hover:text-foreground"
                            >
                              <Copy className="size-4" />
                            </button>

                            <span
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold shadow-sm ${st.button}`}
                            >
                              <PhoneCall className="size-3.5" /> ခေါ်မည်
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
