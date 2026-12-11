import { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowLeft,
  ArrowUpCircle,
  BarChart3,
  Calendar,
  Copy,
  Flame,
  NotebookPen,
  Plus,
  Share2,
  Tag,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type EntryType = "expense" | "income";
type ListFilter = "all" | "income" | "expense";

type ExpenseEntry = {
  id: string;
  type: EntryType;
  title: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: number;
};

const ENTRIES_KEY = "daily-expense-entries-v1";
const EXPENSE_CATS_KEY = "daily-expense-categories-v1";
const INCOME_CATS_KEY = "daily-income-categories-v1";

const DEFAULT_EXPENSE_CATEGORIES = [
  "စားသောက်စရိတ်",
  "ကုန်စုံ / ဈေးဝယ်",
  "စက်သုံးဆီ / သွားလာခ",
  "မီတာခ / ဖုန်းဘေလ်",
  "ကျန်းမာရေး",
  "ပညာရေး",
  "အလှူအတန်း",
  "အထွေထွေ",
];

const DEFAULT_INCOME_CATEGORIES = [
  "လစာ",
  "အရောင်းရငွေ",
  "လုပ်ခ / ဝန်ဆောင်ခ",
  "အမြတ်ငွေ / အတိုး",
  "မုန့်ဖိုး / လက်ဆောင်",
  "အခြားဝင်ငွေ",
];

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
function parseAmount(raw: string): number {
  const normalized = raw
    .replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)))
    .replace(/[^0-9]/g, "");
  return normalized ? Number(normalized) : 0;
}

function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  if (!y || !m) return ym;
  return `${mmNum(y)} ခုနှစ်၊ ${mmNum(String(Number(m)))} လပိုင်း`;
}

export function DailyExpensePage() {
  const goHome = useGoHome();

  // Stored entries & user-saved categories (Offline in phone)
  const [entries, setEntries] = useState<ExpenseEntry[]>(
    () => readCache<ExpenseEntry[]>(ENTRIES_KEY) ?? []
  );
  const [expenseCategories, setExpenseCategories] = useState<string[]>(() => {
    const saved = readCache<string[]>(EXPENSE_CATS_KEY);
    return saved && saved.length > 0 ? saved : DEFAULT_EXPENSE_CATEGORIES;
  });
  const [incomeCategories, setIncomeCategories] = useState<string[]>(() => {
    const saved = readCache<string[]>(INCOME_CATS_KEY);
    return saved && saved.length > 0 ? saved : DEFAULT_INCOME_CATEGORIES;
  });

  // Form states
  const [entryType, setEntryType] = useState<EntryType>("expense");
  const [titleInput, setTitleInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [selectedExpenseCat, setSelectedExpenseCat] = useState<string>(
    () => expenseCategories[0] ?? "စားသောက်စရိတ်"
  );
  const [selectedIncomeCat, setSelectedIncomeCat] = useState<string>(
    () => incomeCategories[0] ?? "လစာ"
  );
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [showAddCat, setShowAddCat] = useState(false);
  const [dateInput, setDateInput] = useState(getTodayISO);
  const [noteInput, setNoteInput] = useState("");

  // Monthly filter & list filter
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayISO().slice(0, 7));
  const [listFilter, setListFilter] = useState<ListFilter>("all");

  const isIncome = entryType === "income";
  const activeCategories = isIncome ? incomeCategories : expenseCategories;
  const activeSelectedCat = isIncome ? selectedIncomeCat : selectedExpenseCat;
  const defaultSet = isIncome ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;

  function persistEntries(next: ExpenseEntry[]) {
    setEntries(next);
    writeCache(ENTRIES_KEY, next);
  }

  // Clicking any saved category chip selects it AND auto-fills the title/source field
  function handlePickCategory(cat: string) {
    if (isIncome) {
      setSelectedIncomeCat(cat);
    } else {
      setSelectedExpenseCat(cat);
    }
    setTitleInput(cat);
  }

  function handleSwitchType(nextType: EntryType) {
    setEntryType(nextType);
    setShowAddCat(false);
    setNewCategoryInput("");
    setTitleInput("");
  }

  function handleAddCategory() {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) {
      toast.info("အမျိုးအမည် ရိုက်ထည့်ပါ။");
      return;
    }
    if (isIncome) {
      if (!incomeCategories.includes(trimmed)) {
        const next = [...incomeCategories, trimmed];
        setIncomeCategories(next);
        writeCache(INCOME_CATS_KEY, next);
      }
      setSelectedIncomeCat(trimmed);
    } else {
      if (!expenseCategories.includes(trimmed)) {
        const next = [...expenseCategories, trimmed];
        setExpenseCategories(next);
        writeCache(EXPENSE_CATS_KEY, next);
      }
      setSelectedExpenseCat(trimmed);
    }
    setTitleInput(trimmed);
    setNewCategoryInput("");
    setShowAddCat(false);
    toast.success(`"${trimmed}" ကို မှတ်ထားပြီးပါပြီ။`);
  }

  function handleDeleteCategory(cat: string) {
    if (activeCategories.length <= 1) {
      toast.info("အနည်းဆုံး အမျိုးအမည် တစ်ခု ရှိရပါမည်။");
      return;
    }
    if (isIncome) {
      const next = incomeCategories.filter((c) => c !== cat);
      setIncomeCategories(next);
      writeCache(INCOME_CATS_KEY, next);
      if (selectedIncomeCat === cat) setSelectedIncomeCat(next[0]);
    } else {
      const next = expenseCategories.filter((c) => c !== cat);
      setExpenseCategories(next);
      writeCache(EXPENSE_CATS_KEY, next);
      if (selectedExpenseCat === cat) setSelectedExpenseCat(next[0]);
    }
    if (titleInput === cat) {
      setTitleInput("");
    }
    toast.info(`"${cat}" ကို ဖယ်ရှားပြီးပါပြီ။`);
  }

  function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    const title = titleInput.trim() || activeSelectedCat.trim();
    const amount = parseAmount(amountInput);

    if (!title) {
      toast.info(isIncome ? "ဝင်ငွေ ရရှိသည့် အကြောင်းအရာ ထည့်သွင်းပါ။" : "အကြောင်းအရာ / ပစ္စည်းအမည် ထည့်သွင်းပါ။");
      return;
    }
    if (amount <= 0) {
      toast.info("ငွေပမာဏ (ကျပ်) ထည့်သွင်းပါ။");
      return;
    }

    const cat = activeSelectedCat.trim() || (isIncome ? "အခြားဝင်ငွေ" : "အထွေထွေ");

    const newEntry: ExpenseEntry = {
      id: crypto.randomUUID(),
      type: entryType,
      title,
      category: cat,
      amount,
      date: dateInput || getTodayISO(),
      note: noteInput.trim() || undefined,
      createdAt: Date.now(),
    };

    const next = [newEntry, ...entries];
    persistEntries(next);

    if (newEntry.date.slice(0, 7) !== selectedMonth) {
      setSelectedMonth(newEntry.date.slice(0, 7));
    }

    setTitleInput("");
    setAmountInput("");
    setNoteInput("");
    toast.success(isIncome ? "ဝင်ငွေမှတ်တမ်း သိမ်းဆည်းပြီးပါပြီ။" : "ထွက်ငွေမှတ်တမ်း သိမ်းဆည်းပြီးပါပြီ။");
  }

  function handleDeleteEntry(id: string) {
    const next = entries.filter((item) => item.id !== id);
    persistEntries(next);
    toast.info("မှတ်တမ်းကို ဖျက်ပြီးပါပြီ။");
  }

  // Frequently used item names filtered by current mode (income vs expense)
  const frequentByCurrentType = useMemo(() => {
    const map = new Map<
      string,
      { title: string; count: number; totalAmount: number; lastCategory: string }
    >();
    for (const item of entries) {
      if (item.type !== entryType) continue;
      const key = item.title.trim();
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.totalAmount += item.amount;
      } else {
        map.set(key, {
          title: key,
          count: 1,
          totalAmount: item.amount,
          lastCategory: item.category,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count || b.totalAmount - a.totalAmount)
      .slice(0, 8);
  }, [entries, entryType]);

  // All frequent names for bottom ranking card
  const allFrequentNames = useMemo(() => {
    const map = new Map<
      string,
      { title: string; type: EntryType; count: number; totalAmount: number; lastCategory: string }
    >();
    for (const item of entries) {
      const key = `${item.type}:${item.title.trim()}`;
      if (!item.title.trim()) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.totalAmount += item.amount;
      } else {
        map.set(key, {
          title: item.title.trim(),
          type: item.type,
          count: 1,
          totalAmount: item.amount,
          lastCategory: item.category,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count || b.totalAmount - a.totalAmount)
      .slice(0, 8);
  }, [entries]);

  // Available months list
  const availableMonths = useMemo(() => {
    const set = new Set<string>([getTodayISO().slice(0, 7), selectedMonth]);
    for (const item of entries) {
      if (item.date && item.date.length >= 7) {
        set.add(item.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [entries, selectedMonth]);

  // Monthly filtered entries & summary
  const monthlyData = useMemo(() => {
    const list = entries
      .filter((item) => item.date.startsWith(selectedMonth))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

    let totalIncome = 0;
    let totalExpense = 0;
    const catMap = new Map<string, number>();

    for (const item of list) {
      if (item.type === "income") {
        totalIncome += item.amount;
      } else {
        totalExpense += item.amount;
        catMap.set(item.category, (catMap.get(item.category) ?? 0) + item.amount);
      }
    }

    const categoryBreakdown = Array.from(catMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const filteredList =
      listFilter === "all" ? list : list.filter((item) => item.type === listFilter);

    return {
      list,
      filteredList,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      categoryBreakdown,
    };
  }, [entries, selectedMonth, listFilter]);

  function buildMonthlySummaryText() {
    const lines = [
      `📒 နေ့စဉ်အသုံးစရိတ် လချုပ် (${formatMonthLabel(selectedMonth)})`,
      `• စုစုပေါင်း ဝင်ငွေ: ${monthlyData.totalIncome.toLocaleString("en-US")} ကျပ်`,
      `• စုစုပေါင်း ထွက်ငွေ: ${monthlyData.totalExpense.toLocaleString("en-US")} ကျပ်`,
      `• လက်ကျန်ငွေ: ${monthlyData.balance.toLocaleString("en-US")} ကျပ်`,
    ];

    if (monthlyData.categoryBreakdown.length > 0) {
      lines.push("", "📊 အမျိုးအစားအလိုက် အသုံးစရိတ်:");
      for (const c of monthlyData.categoryBreakdown) {
        lines.push(`  - ${c.category}: ${c.amount.toLocaleString("en-US")} ကျပ် (${c.percent}%)`);
      }
    }

    if (monthlyData.list.length > 0) {
      lines.push("", `📝 စာရင်းအသေးစိတ် (${monthlyData.list.length} ကြိမ်):`);
      for (const item of monthlyData.list.slice(0, 30)) {
        const sign = item.type === "income" ? "+" : "-";
        lines.push(`  • ${item.date} | ${item.title} (${item.category}): ${sign}${item.amount.toLocaleString("en-US")} ကျပ်`);
      }
    }

    return lines.join("\n");
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(buildMonthlySummaryText());
      toast.success("လချုပ်စာရင်းကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShareSummary() {
    const text = buildMonthlySummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: `📒 နေ့စဉ်အသုံးစရိတ် လချုပ် (${selectedMonth})`, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopySummary();
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <NotebookPen className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">
            နေ့စဉ်အသုံးစရိတ်မှတ်တမ်း
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* 1. Add New Record Form */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 text-white transition-colors ${
              isIncome
                ? "bg-gradient-to-r from-emerald-600 to-teal-600"
                : "bg-gradient-to-r from-rose-600 to-pink-600"
            }`}
          >
            {isIncome ? <ArrowDownCircle className="size-5 shrink-0" /> : <ArrowUpCircle className="size-5 shrink-0" />}
            <h2 className="text-base font-extrabold">
              {isIncome ? "ဝင်ငွေ မှတ်တမ်းသွင်းရန်" : "ထွက်ငွေ (အသုံးစရိတ်) မှတ်တမ်းသွင်းရန်"}
            </h2>
          </div>

          <form onSubmit={handleAddEntry} className="space-y-4 p-4">
            {/* Expense vs Income Switch */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSwitchType("expense")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-3 text-sm font-extrabold transition ${
                  !isIncome
                    ? "border-rose-600 bg-rose-600 text-white shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                <ArrowUpCircle className="size-4 shrink-0" />
                <span>ထွက်ငွေ (အသုံးစရိတ်)</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchType("income")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-3 text-sm font-extrabold transition ${
                  isIncome
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                    : "border-border bg-background text-foreground"
                }`}
              >
                <ArrowDownCircle className="size-4 shrink-0" />
                <span>ဝင်ငွေ</span>
              </button>
            </div>

            {/* Saved Categories (Tapping auto-fills the Title / Source input below) */}
            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <Tag className="size-3.5 text-primary" />
                  {isIncome
                    ? "ဝင်ငွေ အမျိုးအမည် (ထိလိုက်ပါက အလိုအလျောက် ဖြည့်ပေးမည်)"
                    : "ထွက်ငွေ အမျိုးအမည် (ထိလိုက်ပါက အလိုအလျောက် ဖြည့်ပေးမည်)"}
                </Label>
                <button
                  type="button"
                  onClick={() => setShowAddCat((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold text-primary"
                >
                  <Plus className="size-3" /> အသစ်ထည့်မည်
                </button>
              </div>

              {showAddCat ? (
                <div className="flex gap-2 pt-1">
                  <Input
                    type="text"
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder={isIncome ? "ဝင်ငွေအမျိုးအမည်အသစ်..." : "ထွက်ငွေအမျိုးအမည်အသစ်..."}
                    className="h-9 bg-card text-xs font-bold"
                  />
                  <Button type="button" size="sm" className="h-9 text-xs font-bold" onClick={handleAddCategory}>
                    မှတ်မည်
                  </Button>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeCategories.map((cat) => {
                  const active = activeSelectedCat === cat;
                  return (
                    <div
                      key={cat}
                      className={`inline-flex items-center rounded-full border text-xs font-bold transition ${
                        active
                          ? isIncome
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                            : "border-rose-600 bg-rose-600 text-white shadow-sm"
                          : "border-border bg-card text-foreground hover:bg-muted"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handlePickCategory(cat)}
                        className="px-3 py-1.5"
                      >
                        {cat}
                      </button>
                      {!defaultSet.includes(cat) ? (
                        <button
                          type="button"
                          aria-label="ဖျက်မည်"
                          onClick={() => handleDeleteCategory(cat)}
                          className="pr-2 opacity-75 hover:opacity-100"
                        >
                          <X className="size-3" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Frequently Used Names (Quick Pick) */}
            {frequentByCurrentType.length > 0 ? (
              <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 dark:border-amber-900/40 dark:bg-amber-950/15">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                  <Flame className="size-3.5 text-orange-500" />
                  {isIncome ? "အသုံးများ ဝင်ငွေနာမည်များ" : "အသုံးများ ထွက်ငွေနာမည်များ"} (နှိပ်၍ အမြန်ရွေးပါ)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {frequentByCurrentType.map((fn) => (
                    <button
                      key={fn.title}
                      type="button"
                      onClick={() => {
                        setTitleInput(fn.title);
                        if (isIncome) setSelectedIncomeCat(fn.lastCategory);
                        else setSelectedExpenseCat(fn.lastCategory);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-card px-2.5 py-1 text-xs font-bold text-foreground shadow-sm transition hover:bg-amber-100/60"
                    >
                      <span>{fn.title}</span>
                      <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-extrabold text-primary">
                        {mmNum(String(fn.count))}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Title & Amount */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="exp-title" className="text-xs font-bold">
                  {isIncome ? "ဝင်ငွေ ရရှိသည့် အရင်းအမြစ် / အကြောင်းအရာ" : "အကြောင်းအရာ / ပစ္စည်းအမည်"}
                </Label>
                <Input
                  id="exp-title"
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder={isIncome ? "ဥပမာ - လစာ၊ အရောင်းရငွေ၊ အမြတ်ငွေ" : "ဥပမာ - မနက်စာ၊ ဓာတ်ဆီ၊ ဈေးဝယ်"}
                  className="h-11 rounded-xl text-sm font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="exp-amount" className="text-xs font-bold">
                  {isIncome ? "ဝင်ငွေ ပမာဏ (ကျပ်)" : "ထွက်ငွေ ပမာဏ (ကျပ်)"}
                </Label>
                <Input
                  id="exp-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="ဥပမာ - 50000"
                  className="h-11 rounded-xl text-base font-extrabold"
                />
              </div>
            </div>

            {/* Date & Optional Note */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="exp-date" className="text-xs font-bold">
                  ရက်စွဲ
                </Label>
                <Input
                  id="exp-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="exp-note" className="text-xs font-bold">
                  မှတ်ချက် (စိတ်ကြိုက်)
                </Label>
                <Input
                  id="exp-note"
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="ဥပမာ - အသေးစိတ်မှတ်ချက်"
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <Button
              type="submit"
              className={`h-12 w-full gap-2 rounded-2xl text-base font-extrabold text-white shadow-card hover:opacity-95 ${
                isIncome
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600"
                  : "bg-gradient-to-r from-rose-600 to-pink-600"
              }`}
            >
              <Plus className="size-4" />
              {isIncome ? "ဝင်ငွေမှတ်တမ်း သိမ်းမည်" : "ထွက်ငွေမှတ်တမ်း သိမ်းမည်"}
            </Button>
          </form>
        </section>

        {/* 2. Monthly Summary Card (လချုပ်) */}
        <section className="space-y-4 rounded-2xl border-2 border-primary/25 bg-card p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-base font-extrabold text-primary">
              <Wallet className="size-5" /> လချုပ် စာရင်းရှင်းတမ်း
            </h3>

            <div className="flex items-center gap-1.5">
              <Calendar className="size-4 text-muted-foreground" />
              <select
                aria-label="လရွေးချယ်ရန်"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-extrabold text-foreground"
              >
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthLabel(ym)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Income / Expense / Balance Summary Boxes */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-500/10 p-3 dark:border-emerald-900/50">
              <p className="text-[11px] font-bold text-muted-foreground">စုစုပေါင်း ဝင်ငွေ</p>
              <p className="mt-1 text-sm font-extrabold text-emerald-700 dark:text-emerald-300 sm:text-base">
                {mmNum(monthlyData.totalIncome.toLocaleString("en-US"))}
              </p>
              <p className="text-[10px] text-muted-foreground">ကျပ်</p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-500/10 p-3 dark:border-rose-900/50">
              <p className="text-[11px] font-bold text-muted-foreground">စုစုပေါင်း ထွက်ငွေ</p>
              <p className="mt-1 text-sm font-extrabold text-rose-700 dark:text-rose-300 sm:text-base">
                {mmNum(monthlyData.totalExpense.toLocaleString("en-US"))}
              </p>
              <p className="text-[10px] text-muted-foreground">ကျပ်</p>
            </div>

            <div className="rounded-2xl border border-primary/25 bg-primary/10 p-3">
              <p className="text-[11px] font-bold text-muted-foreground">လက်ကျန်ငွေ</p>
              <p
                className={`mt-1 text-sm font-extrabold sm:text-base ${
                  monthlyData.balance >= 0 ? "text-primary" : "text-destructive"
                }`}
              >
                {mmNum(monthlyData.balance.toLocaleString("en-US"))}
              </p>
              <p className="text-[10px] text-muted-foreground">ကျပ်</p>
            </div>
          </div>

          {/* Category Breakdown Bar Chart */}
          {monthlyData.categoryBreakdown.length > 0 ? (
            <div className="space-y-2.5 rounded-xl border border-border/80 bg-muted/30 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                <BarChart3 className="size-4 text-primary" /> အမျိုးအစားအလိုက် အသုံးစရိတ် ခွဲခြမ်းစိတ်ဖြာမှု
              </p>
              <div className="space-y-2">
                {monthlyData.categoryBreakdown.map((item) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-foreground">{item.category}</span>
                      <span className="font-extrabold text-primary">
                        {mmNum(item.amount.toLocaleString("en-US"))} ကျပ် ({mmNum(String(item.percent))}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, Math.max(4, item.percent))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="sm" className="text-xs font-bold" onClick={() => void handleCopySummary()}>
              <Copy className="size-3.5" /> လချုပ် Copy ကူးမည်
            </Button>
            <Button type="button" variant="outline" size="sm" className="text-xs font-bold" onClick={() => void handleShareSummary()}>
              <Share2 className="size-3.5" /> လချုပ် မျှဝေမည်
            </Button>
          </div>
        </section>

        {/* 3. Most Used Names Ranking Card */}
        {allFrequentNames.length > 0 ? (
          <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-foreground">
              <Flame className="size-4 text-orange-500" /> အသုံးအများဆုံး နာမည်စာရင်း
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allFrequentNames.slice(0, 6).map((fn, idx) => (
                <div
                  key={`${fn.type}-${fn.title}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-foreground">
                      {mmNum(String(idx + 1))}. {fn.title}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {fn.type === "income" ? "ဝင်ငွေ" : "ထွက်ငွေ"} · {fn.lastCategory}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-xs font-extrabold ${
                        fn.type === "income" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {mmNum(fn.totalAmount.toLocaleString("en-US"))} ကျပ်
                    </p>
                    <p className="text-[10px] text-muted-foreground">{mmNum(String(fn.count))} ကြိမ်</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* 4. Monthly Transactions List with Filter Tabs */}
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-foreground">
              {formatMonthLabel(selectedMonth)} စာရင်းများ ({mmNum(String(monthlyData.filteredList.length))} ကြိမ်)
            </h3>

            <div className="inline-flex rounded-xl border border-border bg-muted p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setListFilter("all")}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  listFilter === "all" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                အားလုံး
              </button>
              <button
                type="button"
                onClick={() => setListFilter("income")}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  listFilter === "income" ? "bg-emerald-600 text-white shadow-sm" : "text-muted-foreground"
                }`}
              >
                ဝင်ငွေ
              </button>
              <button
                type="button"
                onClick={() => setListFilter("expense")}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  listFilter === "expense" ? "bg-rose-600 text-white shadow-sm" : "text-muted-foreground"
                }`}
              >
                ထွက်ငွေ
              </button>
            </div>
          </div>

          {monthlyData.filteredList.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
              မှတ်တမ်း မရှိသေးပါ။ အပေါ်မှ စတင်ထည့်သွင်းပါ။
            </p>
          ) : (
            <div className="space-y-2">
              {monthlyData.filteredList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/75 bg-background p-3"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                          item.type === "income"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {item.type === "income" ? "ဝင်ငွေ" : "ထွက်ငွေ"}
                      </span>
                      <span className="text-sm font-extrabold text-foreground">{item.title}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {mmNum(item.date)}
                      {item.note ? ` · ${item.note}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-sm font-extrabold ${
                        item.type === "income"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {item.type === "income" ? "+" : "-"}
                      {mmNum(item.amount.toLocaleString("en-US"))} ကျပ်
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="ဖျက်မည်"
                      onClick={() => handleDeleteEntry(item.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
