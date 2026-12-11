import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Fuel,
  Milestone,
  Plus,
  Route,
  Share2,
  Trash2,
  Truck,
  Utensils,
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

type ExpenseKind = "gate" | "food" | "fuel_repair";

type TripExpenseItem = {
  id: string;
  kind: ExpenseKind;
  name: string;
  amount: number;
  createdAt: number;
};

type DriverTrip = {
  id: string;
  routeName: string;
  date: string; // YYYY-MM-DD
  income: number;
  note?: string;
  items: TripExpenseItem[];
  createdAt: number;
};

const TRIPS_KEY = "driver-ledger-trips-v1";
const ROUTES_KEY = "driver-ledger-routes-v1";
const GATE_NAMES_KEY = "driver-ledger-gates-v1";
const FOOD_NAMES_KEY = "driver-ledger-foods-v1";
const FUEL_NAMES_KEY = "driver-ledger-fuels-v1";

const DEFAULT_ROUTES = [
  "မြစ်ကြီးနား - မန္တလေး",
  "မိုးညှင်း - မန္တလေး",
  "မိုးညှင်း - ဖားကန့်",
  "မြစ်ကြီးနား - ဗန်းမော်",
];

const DEFAULT_GATES = ["နန့်စီးအောင်ဂိတ်", "မော်ဟန်ဂိတ်", "အင်းတော်ဂိတ်", "တံတားကြေး"];
const DEFAULT_FOODS = ["မနက်စာ", "နေ့လယ်စာ", "ညစာ", "လက်ဖက်ရည် / ရေသန့်"];
const DEFAULT_FUELS = ["ဒီဇယ်ဆီ", "ဓာတ်ဆီ", "အင်ဂျင်ဝိုင်", "တာယာဖာ / ပြုပြင်ခ"];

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

export function DriverLedgerPage() {
  const goHome = useGoHome();

  // Offline saved data
  const [trips, setTrips] = useState<DriverTrip[]>(
    () => readCache<DriverTrip[]>(TRIPS_KEY) ?? []
  );
  const [savedRoutes, setSavedRoutes] = useState<string[]>(() => {
    const cached = readCache<string[]>(ROUTES_KEY);
    return cached && cached.length > 0 ? cached : DEFAULT_ROUTES;
  });
  const [savedGates, setSavedGates] = useState<string[]>(() => {
    const cached = readCache<string[]>(GATE_NAMES_KEY);
    return cached && cached.length > 0 ? cached : DEFAULT_GATES;
  });
  const [savedFoods, setSavedFoods] = useState<string[]>(() => {
    const cached = readCache<string[]>(FOOD_NAMES_KEY);
    return cached && cached.length > 0 ? cached : DEFAULT_FOODS;
  });
  const [savedFuels, setSavedFuels] = useState<string[]>(() => {
    const cached = readCache<string[]>(FUEL_NAMES_KEY);
    return cached && cached.length > 0 ? cached : DEFAULT_FUELS;
  });

  // New Trip / Route creation states
  const [routeInput, setRouteInput] = useState("");
  const [newRouteChipInput, setNewRouteChipInput] = useState("");
  const [showAddRouteChip, setShowAddRouteChip] = useState(false);
  const [tripDate, setTripDate] = useState(getTodayISO);
  const [tripIncomeInput, setTripIncomeInput] = useState("");
  const [tripNoteInput, setTripNoteInput] = useState("");

  // Currently selected trip to edit/add expenses
  const [activeTripId, setActiveTripId] = useState<string | null>(() => {
    const initial = readCache<DriverTrip[]>(TRIPS_KEY) ?? [];
    return initial[0]?.id ?? null;
  });

  // Expense entry states inside active trip
  const [expenseKind, setExpenseKind] = useState<ExpenseKind>("gate");
  const [itemNameInput, setItemNameInput] = useState("");
  const [itemAmountInput, setItemAmountInput] = useState("");
  const [newItemChipInput, setNewItemChipInput] = useState("");
  const [showAddItemChip, setShowAddItemChip] = useState(false);

  // Income edit state for active trip
  const [editIncomeInput, setEditIncomeInput] = useState("");

  function persistTrips(next: DriverTrip[]) {
    setTrips(next);
    writeCache(TRIPS_KEY, next);
  }

  // Add new route name to phone memory
  function handleSaveNewRouteChip() {
    const trimmed = newRouteChipInput.trim();
    if (!trimmed) {
      toast.info("လမ်းကြောင်းအမည် ရိုက်ထည့်ပါ။");
      return;
    }
    if (!savedRoutes.includes(trimmed)) {
      const next = [trimmed, ...savedRoutes];
      setSavedRoutes(next);
      writeCache(ROUTES_KEY, next);
    }
    setRouteInput(trimmed);
    setNewRouteChipInput("");
    setShowAddRouteChip(false);
    toast.success(`"${trimmed}" လမ်းကြောင်းကို မှတ်ထားပြီးပါပြီ။`);
  }

  function handleDeleteRouteChip(r: string) {
    const next = savedRoutes.filter((item) => item !== r);
    setSavedRoutes(next);
    writeCache(ROUTES_KEY, next);
  }

  // Create & save a new trip (လမ်းကြောင်းတစ်ခုချင်း သိမ်းမည်)
  function handleCreateTrip(e: React.FormEvent) {
    e.preventDefault();
    const rName = routeInput.trim();
    if (!rName) {
      toast.info("လမ်းကြောင်းအမည် ထည့်သွင်းပါ။");
      return;
    }

    if (!savedRoutes.includes(rName)) {
      const nextRoutes = [rName, ...savedRoutes];
      setSavedRoutes(nextRoutes);
      writeCache(ROUTES_KEY, nextRoutes);
    }

    const income = parseAmount(tripIncomeInput);
    const created: DriverTrip = {
      id: crypto.randomUUID(),
      routeName: rName,
      date: tripDate || getTodayISO(),
      income,
      note: tripNoteInput.trim() || undefined,
      items: [],
      createdAt: Date.now(),
    };

    const nextTrips = [created, ...trips];
    persistTrips(nextTrips);
    setActiveTripId(created.id);
    setEditIncomeInput(income > 0 ? String(income) : "");
    setRouteInput("");
    setTripIncomeInput("");
    setTripNoteInput("");
    toast.success(`"${rName}" လမ်းကြောင်း အသစ်ဖွင့်လှစ်ပြီးပါပြီ။`);
  }

  function handleDeleteTrip(id: string) {
    const next = trips.filter((t) => t.id !== id);
    persistTrips(next);
    if (activeTripId === id) {
      setActiveTripId(next[0]?.id ?? null);
    }
    toast.info("လမ်းကြောင်းမှတ်တမ်းကို ဖျက်ပြီးပါပြီ။");
  }

  const activeTrip = useMemo(
    () => trips.find((t) => t.id === activeTripId) ?? null,
    [trips, activeTripId]
  );

  // Active expense category chips
  const activeChips =
    expenseKind === "gate"
      ? savedGates
      : expenseKind === "food"
        ? savedFoods
        : savedFuels;

  const defaultChips =
    expenseKind === "gate"
      ? DEFAULT_GATES
      : expenseKind === "food"
        ? DEFAULT_FOODS
        : DEFAULT_FUELS;

  function handleSaveNewItemChip() {
    const trimmed = newItemChipInput.trim();
    if (!trimmed) {
      toast.info("နာမည်အသစ် ရိုက်ထည့်ပါ။");
      return;
    }
    if (expenseKind === "gate") {
      if (!savedGates.includes(trimmed)) {
        const next = [trimmed, ...savedGates];
        setSavedGates(next);
        writeCache(GATE_NAMES_KEY, next);
      }
    } else if (expenseKind === "food") {
      if (!savedFoods.includes(trimmed)) {
        const next = [trimmed, ...savedFoods];
        setSavedFoods(next);
        writeCache(FOOD_NAMES_KEY, next);
      }
    } else {
      if (!savedFuels.includes(trimmed)) {
        const next = [trimmed, ...savedFuels];
        setSavedFuels(next);
        writeCache(FUEL_NAMES_KEY, next);
      }
    }
    setItemNameInput(trimmed);
    setNewItemChipInput("");
    setShowAddItemChip(false);
    toast.success(`"${trimmed}" ကို မှတ်ထားပြီးပါပြီ။`);
  }

  function handleDeleteItemChip(chip: string) {
    if (expenseKind === "gate") {
      const next = savedGates.filter((c) => c !== chip);
      setSavedGates(next);
      writeCache(GATE_NAMES_KEY, next);
    } else if (expenseKind === "food") {
      const next = savedFoods.filter((c) => c !== chip);
      setSavedFoods(next);
      writeCache(FOOD_NAMES_KEY, next);
    } else {
      const next = savedFuels.filter((c) => c !== chip);
      setSavedFuels(next);
      writeCache(FUEL_NAMES_KEY, next);
    }
  }

  // Add expense item to active trip
  function handleAddExpenseToTrip(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTrip) return;

    const name = itemNameInput.trim();
    const amount = parseAmount(itemAmountInput);

    if (!name) {
      toast.info(
        expenseKind === "gate"
          ? "ဂိတ်နာမည် ထည့်သွင်းပါ။"
          : expenseKind === "food"
            ? "စားစရိတ် နာမည် ထည့်သွင်းပါ။"
            : "ဆီ/ပြုပြင်စရိတ် နာမည် ထည့်သွင်းပါ။"
      );
      return;
    }
    if (amount <= 0) {
      toast.info("ကုန်ကျငွေ (ကျပ်) ထည့်သွင်းပါ။");
      return;
    }

    // Auto-remember new name if user typed a custom one
    if (expenseKind === "gate" && !savedGates.includes(name)) {
      const next = [name, ...savedGates];
      setSavedGates(next);
      writeCache(GATE_NAMES_KEY, next);
    } else if (expenseKind === "food" && !savedFoods.includes(name)) {
      const next = [name, ...savedFoods];
      setSavedFoods(next);
      writeCache(FOOD_NAMES_KEY, next);
    } else if (expenseKind === "fuel_repair" && !savedFuels.includes(name)) {
      const next = [name, ...savedFuels];
      setSavedFuels(next);
      writeCache(FUEL_NAMES_KEY, next);
    }

    const newItem: TripExpenseItem = {
      id: crypto.randomUUID(),
      kind: expenseKind,
      name,
      amount,
      createdAt: Date.now(),
    };

    const nextTrips = trips.map((t) =>
      t.id === activeTrip.id ? { ...t, items: [newItem, ...t.items] } : t
    );
    persistTrips(nextTrips);
    setItemNameInput("");
    setItemAmountInput("");
    toast.success("စရိတ်စာရင်း ထည့်သွင်းပြီးပါပြီ။");
  }

  function handleRemoveExpenseItem(itemId: string) {
    if (!activeTrip) return;
    const nextTrips = trips.map((t) =>
      t.id === activeTrip.id ? { ...t, items: t.items.filter((i) => i.id !== itemId) } : t
    );
    persistTrips(nextTrips);
  }

  function handleUpdateTripIncome() {
    if (!activeTrip) return;
    const inc = parseAmount(editIncomeInput);
    const nextTrips = trips.map((t) =>
      t.id === activeTrip.id ? { ...t, income: inc } : t
    );
    persistTrips(nextTrips);
    toast.success("ကားခရရှိငွေ ပြင်ဆင်ပြီးပါပြီ။");
  }

  function calcTripTotals(trip: DriverTrip) {
    let gateTotal = 0;
    let foodTotal = 0;
    let fuelTotal = 0;
    for (const item of trip.items) {
      if (item.kind === "gate") gateTotal += item.amount;
      else if (item.kind === "food") foodTotal += item.amount;
      else fuelTotal += item.amount;
    }
    const totalExpense = gateTotal + foodTotal + fuelTotal;
    const netProfit = trip.income - totalExpense;
    return { gateTotal, foodTotal, fuelTotal, totalExpense, netProfit };
  }

  function kindLabel(kind: ExpenseKind) {
    if (kind === "gate") return "လမ်းဂိတ်ကြေး";
    if (kind === "food") return "စားစရိတ်";
    return "ကားဆီနှင့် ပြုပြင်စရိတ်";
  }

  function buildTripSummaryText(trip: DriverTrip) {
    const totals = calcTripTotals(trip);
    const lines = [
      `🚛 ကားဆရာ ခရီးစဉ်စာရင်းရှင်းတမ်း`,
      `• လမ်းကြောင်း: ${trip.routeName}`,
      `• ရက်စွဲ: ${trip.date}`,
      trip.note ? `• မှတ်ချက်: ${trip.note}` : null,
      `• ကားခရရှိငွေ: ${trip.income.toLocaleString("en-US")} ကျပ်`,
      `• လမ်းဂိတ်ကြေး စုစုပေါင်း: ${totals.gateTotal.toLocaleString("en-US")} ကျပ်`,
      `• စားစရိတ် စုစုပေါင်း: ${totals.foodTotal.toLocaleString("en-US")} ကျပ်`,
      `• ကားဆီနှင့် ပြုပြင်စရိတ် စုစုပေါင်း: ${totals.fuelTotal.toLocaleString("en-US")} ကျပ်`,
      `• စုစုပေါင်း ကုန်ကျစရိတ်: ${totals.totalExpense.toLocaleString("en-US")} ကျပ်`,
      `• အသားတင် ကျန်ငွေ: ${totals.netProfit.toLocaleString("en-US")} ကျပ်`,
    ].filter(Boolean) as string[];

    if (trip.items.length > 0) {
      lines.push("", "📝 အသေးစိတ် စာရင်း:");
      for (const item of trip.items) {
        lines.push(`  - [${kindLabel(item.kind)}] ${item.name}: ${item.amount.toLocaleString("en-US")} ကျပ်`);
      }
    }
    return lines.join("\n");
  }

  async function handleCopyTrip(trip: DriverTrip) {
    try {
      await navigator.clipboard.writeText(buildTripSummaryText(trip));
      toast.success("ခရီးစဉ်စာရင်းကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.error("Copy ကူးမရပါ။");
    }
  }

  async function handleShareTrip(trip: DriverTrip) {
    const text = buildTripSummaryText(trip);
    if (navigator.share) {
      try {
        await navigator.share({ title: `🚛 ${trip.routeName} (${trip.date})`, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyTrip(trip);
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Truck className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">
            ကားဆရာများ ခရီးစဉ်စာရင်းမှတ်တမ်း
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* 1. Start / Save a New Route Trip */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-sky-700 to-blue-600 px-4 py-3 text-white">
            <Route className="size-5 shrink-0" />
            <h2 className="text-base font-extrabold">လမ်းကြောင်းအသစ် ဖွင့်လှစ်သိမ်းဆည်းရန်</h2>
          </div>

          <form onSubmit={handleCreateTrip} className="space-y-3.5 p-4">
            {/* Saved Route Chips + Add New Route Name */}
            <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-extrabold text-foreground">
                  မှတ်ထားသော လမ်းကြောင်းများ (ထိလိုက်ပါက Auto ဖြည့်ပေးမည်)
                </Label>
                <button
                  type="button"
                  onClick={() => setShowAddRouteChip((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-600/15 px-2.5 py-1 text-[11px] font-extrabold text-sky-700 dark:text-sky-300"
                >
                  <Plus className="size-3" /> လမ်းကြောင်းအမည် အသစ်ထည့်မည်
                </button>
              </div>

              {showAddRouteChip ? (
                <div className="flex gap-2 pt-1">
                  <Input
                    type="text"
                    value={newRouteChipInput}
                    onChange={(e) => setNewRouteChipInput(e.target.value)}
                    placeholder="ဥပမာ - မိုးညှင်း - ဟိုပင် - ကသာ"
                    className="h-9 bg-card text-xs font-bold"
                  />
                  <Button type="button" size="sm" className="h-9 text-xs font-bold" onClick={handleSaveNewRouteChip}>
                    မှတ်မည်
                  </Button>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {savedRoutes.map((r) => {
                  const active = routeInput === r;
                  return (
                    <div
                      key={r}
                      className={`inline-flex items-center rounded-full border text-xs font-bold transition ${
                        active
                          ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setRouteInput(r)}
                        className="px-3 py-1.5"
                      >
                        {r}
                      </button>
                      {!DEFAULT_ROUTES.includes(r) ? (
                        <button
                          type="button"
                          aria-label="ဖျက်မည်"
                          onClick={() => handleDeleteRouteChip(r)}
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="trip-route" className="text-xs font-bold">
                  လမ်းကြောင်းအမည်
                </Label>
                <Input
                  id="trip-route"
                  type="text"
                  value={routeInput}
                  onChange={(e) => setRouteInput(e.target.value)}
                  placeholder="ဥပမာ - မြစ်ကြီးနား - မန္တလေး"
                  className="h-11 rounded-xl text-sm font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="trip-income" className="text-xs font-bold">
                  ကားခရရှိငွေ (ကျပ် - စိတ်ကြိုက်)
                </Label>
                <Input
                  id="trip-income"
                  type="text"
                  inputMode="numeric"
                  value={tripIncomeInput}
                  onChange={(e) => setTripIncomeInput(e.target.value)}
                  placeholder="ဥပမာ - 800000"
                  className="h-11 rounded-xl text-base font-extrabold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="trip-date" className="text-xs font-bold">
                  ခရီးစဉ် ရက်စွဲ
                </Label>
                <Input
                  id="trip-date"
                  type="date"
                  value={tripDate}
                  onChange={(e) => setTripDate(e.target.value)}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="trip-note" className="text-xs font-bold">
                  ကားနံပါတ် / မှတ်ချက် (စိတ်ကြိုက်)
                </Label>
                <Input
                  id="trip-note"
                  type="text"
                  value={tripNoteInput}
                  onChange={(e) => setTripNoteInput(e.target.value)}
                  placeholder="ဥပမာ - အသွားခေါက် / ကားနံပါတ်"
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="h-12 w-full gap-2 rounded-2xl bg-gradient-to-r from-sky-700 to-blue-600 text-base font-extrabold text-white shadow-card hover:opacity-95"
            >
              <Plus className="size-4" /> လမ်းကြောင်းတစ်ခုချင်း သိမ်းမည်
            </Button>
          </form>
        </section>

        {/* 2. Saved Trips Selector (လမ်းကြောင်းတစ်ခုချင်း ရွေးချယ်ရန်) */}
        {trips.length > 0 ? (
          <section className="space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-card">
            <h3 className="text-sm font-extrabold text-foreground">
              သိမ်းဆည်းထားသော လမ်းကြောင်းများ ({mmNum(String(trips.length))} ခေါက်) — နှိပ်၍ စရိတ်ထည့်ပါ
            </h3>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {trips.map((t) => {
                const selected = t.id === activeTripId;
                const totals = calcTripTotals(t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTripId(t.id);
                      setEditIncomeInput(t.income > 0 ? String(t.income) : "");
                    }}
                    className={`min-w-44 shrink-0 rounded-2xl border p-3 text-left transition ${
                      selected
                        ? "border-sky-600 bg-sky-600/10 ring-2 ring-sky-600/30"
                        : "border-border bg-background"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-extrabold text-foreground">{t.routeName}</span>
                      {selected ? <CheckCircle2 className="size-4 shrink-0 text-sky-600" /> : null}
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">{mmNum(t.date)}</p>
                    <p className="mt-1.5 text-xs font-extrabold text-primary">
                      ကျန်ငွေ: {mmNum(totals.netProfit.toLocaleString("en-US"))} ကျပ်
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 3. Active Trip Expense Manager & Summary */}
        {activeTrip ? (
          (() => {
            const totals = calcTripTotals(activeTrip);
            return (
              <section className="space-y-4 rounded-2xl border-2 border-sky-600/30 bg-card p-4 shadow-card">
                <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <span className="rounded-full bg-sky-600/15 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
                      လက်ရှိရွေးထားသော လမ်းကြောင်း
                    </span>
                    <h3 className="mt-1 text-lg font-extrabold text-foreground">{activeTrip.routeName}</h3>
                    <p className="text-xs text-muted-foreground">
                      {mmNum(activeTrip.date)}
                      {activeTrip.note ? ` · ${activeTrip.note}` : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="လမ်းကြောင်းဖျက်မည်"
                    onClick={() => handleDeleteTrip(activeTrip.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>

                {/* Update Trip Income */}
                <div className="flex items-end gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/15">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="active-income" className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                      ကားခရရှိငွေ (ကျပ်)
                    </Label>
                    <Input
                      id="active-income"
                      type="text"
                      inputMode="numeric"
                      value={editIncomeInput}
                      onChange={(e) => setEditIncomeInput(e.target.value)}
                      placeholder="0"
                      className="h-10 bg-background text-sm font-extrabold"
                    />
                  </div>
                  <Button type="button" size="sm" className="h-10 bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700" onClick={handleUpdateTripIncome}>
                    ရရှိငွေ သိမ်းမည်
                  </Button>
                </div>

                {/* 3 Expense Category Tabs */}
                <div className="space-y-3 rounded-2xl border border-border bg-muted/25 p-3.5">
                  <p className="text-xs font-extrabold text-foreground">
                    ကုန်ကျစရိတ် အမျိုးအစား ရွေးချယ်၍ ထည့်သွင်းရန်
                  </p>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setExpenseKind("gate");
                        setItemNameInput("");
                        setShowAddItemChip(false);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center text-xs font-extrabold transition ${
                        expenseKind === "gate"
                          ? "border-amber-600 bg-amber-600 text-white shadow-sm"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      <Milestone className="size-4" />
                      <span>လမ်းဂိတ်ကြေး</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExpenseKind("food");
                        setItemNameInput("");
                        setShowAddItemChip(false);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center text-xs font-extrabold transition ${
                        expenseKind === "food"
                          ? "border-rose-600 bg-rose-600 text-white shadow-sm"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      <Utensils className="size-4" />
                      <span>စားစရိတ်</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExpenseKind("fuel_repair");
                        setItemNameInput("");
                        setShowAddItemChip(false);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center text-[11px] font-extrabold leading-tight transition ${
                        expenseKind === "fuel_repair"
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      <Fuel className="size-4" />
                      <span>ကားဆီနှင့် ပြုပြင်စရိတ်</span>
                    </button>
                  </div>

                  {/* Saved Chips for Gate / Food / Fuel+Repair + Add New Name */}
                  <div className="space-y-2 rounded-xl border border-border/80 bg-card p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-foreground">
                        {expenseKind === "gate"
                          ? "ဂိတ်နာမည်များ (ထိလိုက်ပါက Auto ပြမည်)"
                          : expenseKind === "food"
                            ? "စားစရိတ် နာမည်များ (ထိလိုက်ပါက Auto ပြမည်)"
                            : "ဆီ/ပြုပြင်စရိတ် နာမည်များ (ထိလိုက်ပါက Auto ပြမည်)"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddItemChip((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold text-primary"
                      >
                        <Plus className="size-3" />
                        {expenseKind === "gate"
                          ? "ဂိတ်နာမည်အသစ်ထည့်မည်"
                          : "နာမည်အသစ်ထည့်မည်"}
                      </button>
                    </div>

                    {showAddItemChip ? (
                      <div className="flex gap-2 pt-1">
                        <Input
                          type="text"
                          value={newItemChipInput}
                          onChange={(e) => setNewItemChipInput(e.target.value)}
                          placeholder={
                            expenseKind === "gate"
                              ? "ဂိတ်နာမည်အသစ် ရိုက်ထည့်ပါ..."
                              : expenseKind === "food"
                                ? "စားစရိတ် နာမည်အသစ်..."
                                : "ဆီ/ပြုပြင်စရိတ် နာမည်အသစ်..."
                          }
                          className="h-9 text-xs font-bold"
                        />
                        <Button type="button" size="sm" className="h-9 text-xs font-bold" onClick={handleSaveNewItemChip}>
                          မှတ်မည်
                        </Button>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeChips.map((chip) => {
                        const active = itemNameInput === chip;
                        return (
                          <div
                            key={chip}
                            className={`inline-flex items-center rounded-full border text-xs font-bold transition ${
                              active
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border bg-muted/40 text-foreground"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setItemNameInput(chip)}
                              className="px-3 py-1.5"
                            >
                              {chip}
                            </button>
                            {!defaultChips.includes(chip) ? (
                              <button
                                type="button"
                                aria-label="ဖျက်မည်"
                                onClick={() => handleDeleteItemChip(chip)}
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

                  {/* Expense Name & Amount Input Form */}
                  <form onSubmit={handleAddExpenseToTrip} className="space-y-2.5">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor="exp-item-name" className="text-xs font-bold">
                          {expenseKind === "gate"
                            ? "ဂိတ်နာမည်"
                            : expenseKind === "food"
                              ? "စားစရိတ် အမည်"
                              : "ကားဆီ / ပြုပြင်စရိတ် အမည်"}
                        </Label>
                        <Input
                          id="exp-item-name"
                          type="text"
                          value={itemNameInput}
                          onChange={(e) => setItemNameInput(e.target.value)}
                          placeholder={
                            expenseKind === "gate"
                              ? "ဥပမာ - နန့်စီးအောင်ဂိတ်"
                              : expenseKind === "food"
                                ? "ဥပမာ - နေ့လယ်စာ"
                                : "ဥပမာ - ဒီဇယ်ဆီ"
                          }
                          className="h-11 rounded-xl bg-card text-sm font-bold"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="exp-item-amt" className="text-xs font-bold">
                          ကုန်ကျငွေ (ကျပ်)
                        </Label>
                        <Input
                          id="exp-item-amt"
                          type="text"
                          inputMode="numeric"
                          value={itemAmountInput}
                          onChange={(e) => setItemAmountInput(e.target.value)}
                          placeholder="ဥပမာ - 15000"
                          className="h-11 rounded-xl bg-card text-base font-extrabold"
                        />
                      </div>
                    </div>

                    <Button type="submit" className="h-11 w-full gap-1.5 rounded-xl text-sm font-extrabold">
                      <Plus className="size-4" /> {kindLabel(expenseKind)} စာရင်းထည့်မည်
                    </Button>
                  </form>
                </div>

                {/* Financial Summary Breakdown for Active Trip */}
                <div className="space-y-2.5 rounded-2xl border border-primary/25 bg-primary/5 p-3.5">
                  <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-primary">
                    <Wallet className="size-4" /> ဤလမ်းကြောင်း ငွေစာရင်းချုပ်
                  </h4>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-border bg-card p-2">
                      <p className="text-[10px] text-muted-foreground">လမ်းဂိတ်ကြေး</p>
                      <p className="mt-0.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                        {mmNum(totals.gateTotal.toLocaleString("en-US"))}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-2">
                      <p className="text-[10px] text-muted-foreground">စားစရိတ်</p>
                      <p className="mt-0.5 text-xs font-extrabold text-rose-700 dark:text-rose-300">
                        {mmNum(totals.foodTotal.toLocaleString("en-US"))}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-2">
                      <p className="text-[10px] text-muted-foreground">ဆီ/ပြုပြင်စရိတ်</p>
                      <p className="mt-0.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                        {mmNum(totals.fuelTotal.toLocaleString("en-US"))}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-center">
                    <div className="rounded-xl border border-rose-200 bg-rose-500/10 p-2.5 dark:border-rose-900/50">
                      <p className="text-[11px] font-bold text-muted-foreground">စုစုပေါင်း ကုန်ကျစရိတ်</p>
                      <p className="mt-0.5 text-base font-extrabold text-rose-700 dark:text-rose-300">
                        {mmNum(totals.totalExpense.toLocaleString("en-US"))} ကျပ်
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-500/10 p-2.5 dark:border-emerald-900/50">
                      <p className="text-[11px] font-bold text-muted-foreground">အသားတင် ကျန်ငွေ</p>
                      <p
                        className={`mt-0.5 text-base font-extrabold ${
                          totals.netProfit >= 0
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-destructive"
                        }`}
                      >
                        {mmNum(totals.netProfit.toLocaleString("en-US"))} ကျပ်
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs font-bold"
                      onClick={() => void handleCopyTrip(activeTrip)}
                    >
                      <Copy className="size-3.5" /> စာရင်း Copy ကူးမည်
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs font-bold"
                      onClick={() => void handleShareTrip(activeTrip)}
                    >
                      <Share2 className="size-3.5" /> စာရင်း မျှဝေမည်
                    </Button>
                  </div>
                </div>

                {/* Itemized Expense List inside Active Trip */}
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-foreground">
                    ထည့်သွင်းထားသော စရိတ်စာရင်းများ ({mmNum(String(activeTrip.items.length))} ခု)
                  </h4>

                  {activeTrip.items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      ဤလမ်းကြောင်းအတွက် စရိတ်စာရင်း မထည့်ရသေးပါ။
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {activeTrip.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <span
                              className={`mr-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                item.kind === "gate"
                                  ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                                  : item.kind === "food"
                                    ? "bg-rose-500/15 text-rose-800 dark:text-rose-300"
                                    : "bg-indigo-500/15 text-indigo-800 dark:text-indigo-300"
                              }`}
                            >
                              {kindLabel(item.kind)}
                            </span>
                            <span className="text-xs font-extrabold text-foreground">{item.name}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                              {mmNum(item.amount.toLocaleString("en-US"))} ကျပ်
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="ဖျက်မည်"
                              onClick={() => handleRemoveExpenseItem(item.id)}
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })()
        ) : null}
      </main>
    </div>
  );
}
