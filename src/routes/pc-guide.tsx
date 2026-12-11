import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  FileText,
  Globe,
  Keyboard,
  Laptop,
  Monitor,
  Mouse,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { SubpageHeader } from "@/components/SubpageHeader";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/pc-guide")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ကွန်ပျူတာ အသုံးပြုနည်း | မိုးညှင်း ရထားခရီးစဉ်" },
      {
        name: "description",
        content: "ကွန်ပျူတာ အခြေခံ ဖြတ်လမ်းခလုတ်များ (Shortcuts) နှင့် Mouse အသုံးပြုနည်း လမ်းညွှန်။",
      },
    ],
  }),
  component: PcGuidePage,
});

type ShortcutItem = {
  keys: string[];
  title: string;
  desc: string;
  category: "basic" | "windows" | "office" | "browser" | "mouse";
};

const CATEGORIES = [
  {
    key: "all",
    label: "အားလုံး",
    badge: "bg-gradient-to-r from-indigo-600 to-blue-600 text-white",
  },
  {
    key: "basic",
    label: "အခြေခံခလုတ်များ",
    badge: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white",
  },
  {
    key: "windows",
    label: "Windows စနစ်",
    badge: "bg-gradient-to-r from-sky-600 to-cyan-600 text-white",
  },
  {
    key: "office",
    label: "Word / Excel",
    badge: "bg-gradient-to-r from-amber-600 to-orange-600 text-white",
  },
  {
    key: "browser",
    label: "အင်တာနက် Browser",
    badge: "bg-gradient-to-r from-purple-600 to-pink-600 text-white",
  },
  {
    key: "mouse",
    label: "Mouse ထိနည်း/နှိပ်နည်း",
    badge: "bg-gradient-to-r from-rose-600 to-red-600 text-white",
  },
] as const;

const CATEGORY_STYLE: Record<
  ShortcutItem["category"],
  {
    card: string;
    keyPill: string;
    tag: string;
    tagLabel: string;
  }
> = {
  basic: {
    card: "border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-card dark:to-teal-950/20",
    keyPill: "bg-gradient-to-b from-emerald-600 to-teal-700 text-white shadow-sm",
    tag: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
    tagLabel: "အခြေခံ",
  },
  windows: {
    card: "border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/70 dark:border-sky-900/50 dark:from-sky-950/30 dark:via-card dark:to-cyan-950/20",
    keyPill: "bg-gradient-to-b from-sky-600 to-blue-700 text-white shadow-sm",
    tag: "bg-sky-500/15 text-sky-800 dark:text-sky-300",
    tagLabel: "Windows",
  },
  office: {
    card: "border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/70 dark:border-amber-900/50 dark:from-amber-950/30 dark:via-card dark:to-orange-950/20",
    keyPill: "bg-gradient-to-b from-amber-600 to-orange-700 text-white shadow-sm",
    tag: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    tagLabel: "Word / Excel",
  },
  browser: {
    card: "border-purple-200/80 bg-gradient-to-br from-purple-50/90 via-white to-pink-50/70 dark:border-purple-900/50 dark:from-purple-950/30 dark:via-card dark:to-pink-950/20",
    keyPill: "bg-gradient-to-b from-purple-600 to-pink-700 text-white shadow-sm",
    tag: "bg-purple-500/15 text-purple-800 dark:text-purple-300",
    tagLabel: "Browser",
  },
  mouse: {
    card: "border-rose-200/80 bg-gradient-to-br from-rose-50/90 via-white to-red-50/70 dark:border-rose-900/50 dark:from-rose-950/30 dark:via-card dark:to-red-950/20",
    keyPill: "bg-gradient-to-b from-rose-600 to-red-700 text-white shadow-sm",
    tag: "bg-rose-500/15 text-rose-800 dark:text-rose-300",
    tagLabel: "Mouse အသုံးပြုနည်း",
  },
};

const SHORTCUT_ITEMS: ShortcutItem[] = [
  // Basic Shortcuts
  {
    keys: ["Ctrl", "C"],
    title: "ကူးယူရန် (Copy)",
    desc: "ရွေးထားသော စာသား၊ ပုံ သို့မဟုတ် ဖိုင်ကို မိတ္တူကူးယူပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "V"],
    title: "ပြန်ချရန် (Paste)",
    desc: "Copy သို့မဟုတ် Cut လုပ်ထားသော စာသား/ဖိုင်ကို လိုချင်သည့်နေရာတွင် ပြန်ချပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "X"],
    title: "ဖြတ်ယူရန် (Cut)",
    desc: "မူလနေရာမှ ဖြတ်ယူပြီး အခြားနေရာသို့ ရွှေ့ပြောင်းရန် အသုံးပြုပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "Z"],
    title: "နောက်ပြန်ဆုတ်ရန် (Undo)",
    desc: "မှားဖျက်မိခြင်း၊ မှားရိုက်မိခြင်းများကို အရင်အခြေအနေသို့ ချက်ချင်း ပြန်ခေါ်ပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "Y"],
    title: "ရှေ့ပြန်တိုးရန် (Redo)",
    desc: "Undo လုပ်ပြီး နောက်ပြန်ဆုတ်ထားသည်ကို ပြန်လည်လုပ်ဆောင်ပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "A"],
    title: "အားလုံးရွေးရန် (Select All)",
    desc: "စာမျက်နှာ သို့မဟုတ် ဖိုဒါထဲရှိ စာသား/ဖိုင် အားလုံးကို တစ်ခါတည်း ရွေးချယ်ပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "S"],
    title: "ဖိုင်သိမ်းရန် (Save)",
    desc: "ရေးထားသော စာဖိုင်၊ ပုံ သို့မဟုတ် အလုပ်ဖိုင်များကို သိမ်းဆည်းပါသည်။",
    category: "basic",
  },
  {
    keys: ["Ctrl", "P"],
    title: "ပရင့်ထုတ်ရန် (Print)",
    desc: "လက်ရှိစာမျက်နှာကို ပရင်တာဖြင့် စာရွက်ထုတ်ရန် (သို့) PDF ပြောင်းရန် ဖွင့်ပါသည်။",
    category: "basic",
  },
  {
    keys: ["Delete"],
    title: "အမှိုက်ပုံးထဲ ပို့ရန် (Delete)",
    desc: "ရွေးထားသော ဖိုင်ကို Recycle Bin (အမှိုက်ပုံး) ထဲသို့ ဖျက်ထည့်ပါသည်။",
    category: "basic",
  },
  {
    keys: ["Shift", "Delete"],
    title: "အပြီးတိုင် ဖျက်ရန် (Permanent Delete)",
    desc: "အမှိုက်ပုံး (Recycle Bin) ထဲ မဝင်တော့ဘဲ ကွန်ပျူတာထဲမှ အပြီးဖျက်ပစ်ပါသည်။",
    category: "basic",
  },
  {
    keys: ["F2"],
    title: "ဖိုင်အမည် ပြောင်းရန် (Rename)",
    desc: "ရွေးထားသော ဖိုင် သို့မဟုတ် ဖိုဒါ၏ နာမည်ကို အမြန်ပြောင်းလဲနိုင်ပါသည်။",
    category: "basic",
  },

  // Windows System
  {
    keys: ["Win", "D"],
    title: "Desktop ပင်မမျက်နှာပြင်သို့ ပြန်ရန်",
    desc: "ဖွင့်ထားသမျှ ဝင်းဒိုးအားလုံးကို ခဏချထားပြီး Desktop ပင်မမျက်နှာပြင်ကို ပြပါသည်။",
    category: "windows",
  },
  {
    keys: ["Win", "E"],
    title: "ဖိုင်မန်နေဂျာ ဖွင့်ရန် (File Explorer)",
    desc: "This PC နှင့် ဖိုင်ဖိုဒါများ ကြည့်ရန် File Explorer ကို တိုက်ရိုက်ဖွင့်ပါသည်။",
    category: "windows",
  },
  {
    keys: ["Win", "L"],
    title: "ကွန်ပျူတာ Lock ချရန် (Lock Screen)",
    desc: "ခဏထသွားချိန် အခြားသူ မသုံးနိုင်အောင် စခရင်ကို Password Lock ချပါသည်။",
    category: "windows",
  },
  {
    keys: ["Win", "Shift", "S"],
    title: "စခရင်ပုံ ဖြတ်ရိုက်ရန် (Screenshot)",
    desc: "စခရင်ပေါ်မှ လိုချင်သော အပိုင်းကို ဖြတ်တောက်ပြီး ပုံ (Screenshot) ရိုက်ယူပါသည်။",
    category: "windows",
  },
  {
    keys: ["Win", "Space"],
    title: "မြန်မာ / အင်္ဂလိပ် ကီးဘုတ်ပြောင်းရန်",
    desc: "လက်ကွက်ဘာသာစကား (Myanmar / English) ကို အမြန်ပြောင်းလဲပေးပါသည်။",
    category: "windows",
  },
  {
    keys: ["Win", "I"],
    title: "Windows Settings ဖွင့်ရန်",
    desc: "Wi-Fi၊ Bluetooth၊ အသံနှင့် စနစ်ဆက်တင်များ ပြင်ရန် Settings ကို ဖွင့်ပါသည်။",
    category: "windows",
  },
  {
    keys: ["Win", "V"],
    title: "Clipboard မှတ်တမ်း ကြည့်ရန်",
    desc: "အရင် Copy ကူးထားခဲ့ဖူးသော စာသားဟောင်းများကို ပြန်ရွေးယူနိုင်ပါသည်။",
    category: "windows",
  },
  {
    keys: ["Alt", "Tab"],
    title: "ဖွင့်ထားသော App များ ပြောင်းရန်",
    desc: "ဖွင့်ထားသည့် ဆော့ဖ်ဝဲလ် တစ်ခုနှင့်တစ်ခုကြား အမြန်ကူးပြောင်းနိုင်ပါသည်။",
    category: "windows",
  },
  {
    keys: ["Alt", "F4"],
    title: "လက်ရှိ App / ကွန်ပျူတာ ပိတ်ရန်",
    desc: "ဖွင့်ထားသည့် ဆော့ဖ်ဝဲလ်ကို ပိတ်ပါသည်။ Desktop ပေါ်တွင် နှိပ်ပါက Shut Down မီနူးပေါ်ပါမည်။",
    category: "windows",
  },
  {
    keys: ["Ctrl", "Shift", "Esc"],
    title: "Task Manager ဖွင့်ရန်",
    desc: "ကွန်ပျူတာ ဟန်း (Hang) နေချိန်တွင် ဟန်းနေသော App ကို အတင်းပိတ်ရန် သုံးပါသည်။",
    category: "windows",
  },

  // Word / Excel
  {
    keys: ["Ctrl", "B"],
    title: "စာလုံး အမည်းထူ (Bold)",
    desc: "ရွေးထားသော စာသားကို ထင်ရှားအောင် အမည်းထူ ပြောင်းပေးပါသည်။",
    category: "office",
  },
  {
    keys: ["Ctrl", "I"],
    title: "စာလုံး အစောင်း (Italic)",
    desc: "ရွေးထားသော စာသားကို စာလုံးစောင်းပုံစံ ပြောင်းပေးပါသည်။",
    category: "office",
  },
  {
    keys: ["Ctrl", "U"],
    title: "အောက်မျဉ်းတားရန် (Underline)",
    desc: "ရွေးထားသော စာသားအောက်တွင် မျဉ်းတားပေးပါသည်။",
    category: "office",
  },
  {
    keys: ["Ctrl", "F"],
    title: "စာသား ရှာဖွေရန် (Find)",
    desc: "စာမျက်နှာ အရှည်ကြီးထဲမှ လိုချင်သော စကားလုံးကို အမြန်ရှာဖွေပါသည်။",
    category: "office",
  },
  {
    keys: ["Ctrl", "H"],
    title: "စာသား အစားထိုးရန် (Replace)",
    desc: "စာလုံးအဟောင်းနေရာတွင် စာလုံးအသစ်ဖြင့် အလိုအလျောက် အစားထိုးလဲလှယ်ပါသည်။",
    category: "office",
  },
  {
    keys: ["Ctrl", "N"],
    title: "စာမျက်နှာအသစ် ဖွင့်ရန် (New)",
    desc: "Word / Excel ဖိုင်အလွတ် အသစ်တစ်ခု ချက်ချင်းဖွင့်ပါသည်။",
    category: "office",
  },

  // Browser
  {
    keys: ["Ctrl", "T"],
    title: "Tab အသစ် ဖွင့်ရန်",
    desc: "Chrome / Edge Browser ထဲတွင် ဝဘ်စာမျက်နှာ Tab အသစ်တစ်ခု ဖွင့်ပါသည်။",
    category: "browser",
  },
  {
    keys: ["Ctrl", "W"],
    title: "လက်ရှိ Tab ပိတ်ရန်",
    desc: "လက်ရှိ ကြည့်နေသော Browser Tab ကို ပိတ်ပါသည်။",
    category: "browser",
  },
  {
    keys: ["Ctrl", "Shift", "T"],
    title: "မှားပိတ်မိသော Tab ပြန်ဖွင့်ရန်",
    desc: "မတော်တဆ ပိတ်မိသွားသော ဝဘ်စာမျက်နှာ Tab ကို ချက်ချင်း ပြန်ဖော်ပေးပါသည်။",
    category: "browser",
  },
  {
    keys: ["Ctrl", "D"],
    title: "ဝဘ်ဆိုက်ကို မှတ်ထားရန် (Bookmark)",
    desc: "နောက်တစ်ကြိမ် အလွယ်ပြန်ဖွင့်နိုင်ရန် Bookmark အဖြစ် သိမ်းဆည်းပါသည်။",
    category: "browser",
  },
  {
    keys: ["F5"],
    title: "စာမျက်နှာ ပြန်လည်ဆွဲတင်ရန် (Refresh)",
    desc: "ဝဘ်စာမျက်နှာကို အသစ်ပြန်လည် Reload လုပ်ပေးပါသည်။",
    category: "browser",
  },

  // Mouse Actions
  {
    keys: ["Left Click (၁ ချက်)"],
    title: "ရွေးချယ်ရန် / ခလုတ်နှိပ်ရန်",
    desc: "မောက်စ် ဘယ်ဘက်ခလုတ်ကို တစ်ချက်နှိပ်လျှင် ဖိုင်ရွေးခြင်း၊ လင့်ခ်နှင့် ခလုတ်များ ဖွင့်ခြင်း လုပ်ဆောင်ပါသည်။",
    category: "mouse",
  },
  {
    keys: ["Double Click (၂ ချက်)"],
    title: "ဖိုင် / ဖိုဒါ / ဆော့ဖ်ဝဲလ် ဖွင့်ရန်",
    desc: "မောက်စ် ဘယ်ဘက်ခလုတ်ကို ခပ်သွက်သွက် နှစ်ချက်ဆက်တိုက် နှိပ်လျှင် ဖိုင်နှင့် App များ ပွင့်လာပါသည်။",
    category: "mouse",
  },
  {
    keys: ["Right Click (ညာဘက် ၁ ချက်)"],
    title: "ရွေးချယ်စရာ မီနူး (Context Menu) ဖွင့်ရန်",
    desc: "မောက်စ် ညာဘက်ခလုတ် နှိပ်လျှင် Copy, Paste, Rename, Delete, Properties စသည့် လုပ်ဆောင်ချက်စာရင်း ပေါ်လာပါသည်။",
    category: "mouse",
  },
  {
    keys: ["Scroll Wheel (အလယ်ဘီးလုံး)"],
    title: "စာမျက်နှာ အပေါ် / အောက် ရွှေ့ရန်",
    desc: "အလယ်ဘီးလုံးကို အပေါ်/အောက် လှိမ့်လျှင် စာမျက်နှာကို အပေါ်အောက် ဆွဲကြည့်နိုင်ပါသည်။",
    category: "mouse",
  },
  {
    keys: ["Ctrl", "Scroll Wheel"],
    title: "စာလုံး / ပုံ အကြီး အသေး ချဲ့ရန် (Zoom)",
    desc: "Ctrl ကို ဖိထားပြီး မောက်စ် အလယ်ဘီးလုံးကို လှိမ့်ပါက စာလုံးနှင့် မျက်နှာပြင်ကို အကြီး/အသေး ချဲ့ကြည့်နိုင်ပါသည်။",
    category: "mouse",
  },
  {
    keys: ["Left Click ဖိဆွဲခြင်း (Drag & Drop)"],
    title: "ဖိုင်ရွှေ့ရန် / စာသားရွေးရန်",
    desc: "မောက်စ် ဘယ်ဘက်ခလုတ်ကို ဖိထားပြီး ဆွဲသွားပါက ဖိုင်နေရာရွှေ့ခြင်းနှင့် စာသားအတန်းလိုက် Select မှတ်ခြင်း လုပ်နိုင်ပါသည်။",
    category: "mouse",
  },
];

function PcGuidePage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHORTCUT_ITEMS.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const keyText = item.keys.join(" ").toLowerCase();
      return (
        keyText.includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory]);

  return (
    <div className="min-h-screen bg-background pb-16">
      <SubpageHeader
        title="ကွန်ပျူတာ အသုံးပြုနည်း"
        subtitle="ဖြတ်လမ်းခလုတ်များ (Shortcuts) & Mouse နည်းလမ်းများ"
      />

      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4">
        {/* Colorful Hero Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-600 p-4 text-white shadow-card">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
              <Laptop className="size-6" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                <Sparkles className="size-3" /> အင်တာနက်မလို Offline ကြည့်နိုင်သည်
              </div>
              <h2 className="text-base font-extrabold leading-snug">
                ဘယ်ခလုတ်နဲ့ ဘယ်ဟာတွဲနှိပ်ရင် ဘာဖြစ်မလဲ?
              </h2>
              <p className="text-xs leading-relaxed text-white/90">
                ကွန်ပျူတာ အခြေခံ Keyboard ဖြတ်လမ်းခလုတ်များနှင့် Mouse ထိနည်း/နှိပ်နည်းများကို အရောင်စုံ ရှင်းရှင်းလင်းလင်း စုစည်းပေးထားပါသည်။
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
            <div className="flex items-center justify-center gap-1 rounded-xl bg-white/15 py-1.5">
              <Keyboard className="size-3.5" /> Keyboard ခလုတ်
            </div>
            <div className="flex items-center justify-center gap-1 rounded-xl bg-white/15 py-1.5">
              <Mouse className="size-3.5" /> Mouse နှိပ်နည်း
            </div>
            <div className="flex items-center justify-center gap-1 rounded-xl bg-white/15 py-1.5">
              <Monitor className="size-3.5" /> Windows / Office
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ခလုတ် သို့မဟုတ် လုပ်ဆောင်ချက် ရှာရန် (ဥပမာ - Ctrl, Screenshot, ကူးယူ)..."
            className="h-11 rounded-2xl pl-10 pr-10 text-sm shadow-card"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="ရှင်းလင်းရန်"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>

        {/* Category Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? `${cat.badge} shadow-sm scale-[1.02]`
                    : "border border-border bg-card text-foreground/80 hover:bg-muted"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Shortcut Cards */}
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              ရှာဖွေသော စာသားနှင့် ကိုက်ညီသည့် ခလုတ် မတွေ့ပါ။
            </div>
          ) : (
            filtered.map((item, idx) => {
              const style = CATEGORY_STYLE[item.category];
              return (
                <div
                  key={`${item.title}-${idx}`}
                  className={`rounded-2xl border p-3.5 shadow-card transition ${style.card}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Key Combination Badges */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.keys.map((k, kIdx) => (
                        <span key={`${k}-${kIdx}`} className="inline-flex items-center gap-1.5">
                          <kbd
                            className={`rounded-lg px-2.5 py-1 font-mono text-xs font-extrabold tracking-wide ${style.keyPill}`}
                          >
                            {k}
                          </kbd>
                          {kIdx < item.keys.length - 1 ? (
                            <span className="text-xs font-black text-muted-foreground">+</span>
                          ) : null}
                        </span>
                      ))}
                    </div>

                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${style.tag}`}>
                      {style.tagLabel}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-extrabold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.desc}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Helpful Tip Footer */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200/70 bg-indigo-50/70 p-3.5 text-xs dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <Globe className="mt-0.5 size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <p className="leading-relaxed text-foreground/85">
            <span className="font-extrabold text-indigo-700 dark:text-indigo-300">မှတ်ချက် —</span>{" "}
            <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-bold">Win</kbd>{" "}
            ဆိုသည်မှာ ကီးဘုတ် ဘယ်ဘက်အောက်ခြေရှိ Windows ပြတင်းပေါက်လေးပုံ ခလုတ်ကို ဆိုလိုပါသည်။
          </p>
        </div>
      </main>
    </div>
  );
}
