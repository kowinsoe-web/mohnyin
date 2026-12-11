import { PageBanner } from "@/components/app/PageBanner";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CloudOff, FolderOpen, Phone, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchPhoneContacts, type PhoneContact } from "@/lib/phone-contacts";
import {
  DEFAULT_GROUP_NAME,
  extractGroupNames,
  joinContactGroup,
  splitContactGroup,
  telHref,
  validatePhoneContact,
} from "@/lib/phone-contacts-rules";
import { readCache, writeCache, useOnline } from "@/lib/offline";
import { QUEUED_MESSAGE, submitOrQueue, useOnOutboxSent, useOutbox } from "@/lib/outbox";
import { useGoHome } from "@/lib/native-back";
import { mmNum } from "@/lib/mm";

const CACHE = "phone-contacts";

/** Rotating colours so each row is easy to tell apart. */
export const ROW_COLORS = [
  "bg-sky-soft border-l-primary",
  "bg-leaf-soft border-l-leaf",
  "bg-sun/20 border-l-sun",
  "bg-accent border-l-chart-4",
  "bg-muted border-l-chart-5",
];

export function PhoneRow({ index, name, phone, waiting = false }: { index: number; name: string; phone: string; waiting?: boolean }) {
  const { cleanName } = splitContactGroup(name);
  return (
    <a
      href={telHref(phone)}
      aria-label={`${cleanName} ကို ဖုန်းခေါ်မည်`}
      className={`flex items-center gap-3 rounded-lg border border-border border-l-4 p-3 shadow-card transition-transform active:scale-[0.99] ${ROW_COLORS[index % ROW_COLORS.length]}`}
    >
      <span className="w-7 shrink-0 text-center text-sm font-bold text-muted-foreground">{mmNum(String(index + 1))}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-base font-bold text-foreground">{cleanName}</span>
        <span className="block text-sm font-semibold tracking-wide text-primary">{phone}</span>
        {waiting ? (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-sun/25 px-2 py-0.5 text-[10px] font-semibold text-sun-foreground">
            <CloudOff className="size-3" />အင်တာနက်ရရင် တင်မည်
          </span>
        ) : null}
      </span>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-leaf text-leaf-foreground">
        <Phone className="size-5" />
      </span>
    </a>
  );
}

function AddForm({ groups, onSaved }: { groups: string[]; onSaved: () => Promise<void> }) {
  const [selectedGroup, setSelectedGroup] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Keep selectedGroup valid if groups list changes
  useEffect(() => {
    if (selectedGroup && !groups.includes(selectedGroup)) {
      setSelectedGroup("");
    }
  }, [groups, selectedGroup]);

  return (
    <form
      className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          const fullName = joinContactGroup(selectedGroup, name);
          const v = validatePhoneContact({ name: fullName, phone });
          setBusy(true);
          const r = await submitOrQueue("phone_contact", v);
          if (r === "queued") toast.info(QUEUED_MESSAGE);
          else {
            toast.success("မှတ်ပြီးပါပြီ။");
            await onSaved();
          }
          setName("");
          setPhone("");
        } catch (err) {
          setError(err instanceof Error && err.message && !err.message.startsWith("[") ? err.message : "မမှတ်နိုင်ပါ။ ပြန်ကြိုးစားပါ။");
        } finally {
          setBusy(false);
        }
      }}
    >
      {/* Admin သတ်မှတ်ထားသော အုပ်စုများရှိပါက User အသစ်မှတ်ရာတွင် Auto ပြပေးမည် */}
      {groups.length > 0 ? (
        <div className="space-y-1.5">
          <Label htmlFor="phone-group">အုပ်စု ရွေးချယ်ရန်</Label>
          <select
            id="phone-group"
            className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm font-semibold text-foreground"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
          >
            <option value="">{DEFAULT_GROUP_NAME}</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="space-y-1">
        <Label htmlFor="phone-name">နာမည်</Label>
        <Input id="phone-name" maxLength={100} required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="phone-number">ဖုန်းနံပတ်</Label>
        <Input id="phone-number" type="tel" inputMode="tel" maxLength={25} required placeholder="09xxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="min-h-11 w-full" disabled={busy}>
        <Save className="size-4" />{busy ? "မှတ်နေသည်…" : "မှတ်မည်"}
      </Button>
    </form>
  );
}

export function PhoneContactsPage() {
  const goHome = useGoHome();
  const online = useOnline();
  const [rows, setRows] = useState<PhoneContact[]>(() => readCache<PhoneContact[]>(CACHE) ?? []);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const pending = useOutbox(["phone_contact"]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const fresh = await fetchPhoneContacts();
      setRows(fresh);
      writeCache(CACHE, fresh);
      setError("");
    } catch {
      setError(readCache(CACHE) ? "" : "ဖုန်းနံပတ်များ ရယူမရပါ။");
    } finally {
      setLoading(false);
    }
  }, []);

  useOnOutboxSent(load);
  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(() => extractGroupNames(rows), [rows]);

  // Build grouped sections so User sees contacts clearly divided by Admin's groups
  const groupedSections = useMemo(() => {
    const map = new Map<string, PhoneContact[]>();
    for (const g of groups) {
      map.set(g, []);
    }
    const ungrouped: PhoneContact[] = [];

    for (const row of rows) {
      const { group } = splitContactGroup(row.name);
      if (group && map.has(group)) {
        map.get(group)!.push(row);
      } else {
        ungrouped.push(row);
      }
    }

    const result: { title: string; items: PhoneContact[] }[] = [];
    for (const [g, items] of map.entries()) {
      if (items.length > 0 && (activeTab === "ALL" || activeTab === g)) {
        result.push({ title: g, items });
      }
    }
    if (ungrouped.length > 0 && (activeTab === "ALL" || activeTab === DEFAULT_GROUP_NAME)) {
      result.push({ title: DEFAULT_GROUP_NAME, items: ungrouped });
    }
    return result;
  }, [rows, groups, activeTab]);

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Phone className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-lg font-bold text-primary-foreground">ဖုန်းနံပတ်များ</h1>
          <Button variant="ghost" size="icon" aria-label="အသစ်ရယူရန်" onClick={load} disabled={loading}>
            <RefreshCw className={`text-primary-foreground ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        <PageBanner />
        {!online ? (
          <p className="rounded-lg bg-sun/25 p-3 text-xs text-sun-foreground">အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားသော နံပတ်များကို ပြနေပါသည်။</p>
        ) : null}

        <AddForm groups={groups} onSaved={load} />

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">နာမည် သို့မဟုတ် ဖုန်းနံပတ်ကို နှိပ်ပြီး ဖုန်းခေါ်နိုင်ပါသည်။</p>

        {/* အုပ်စုခွဲ ရွေးချယ်ကြည့်ရှုရန် ခလုတ်များ */}
        {groups.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={activeTab === "ALL" ? "default" : "outline"}
              onClick={() => setActiveTab("ALL")}
            >
              အားလုံး ({mmNum(String(rows.length))})
            </Button>
            {groups.map((g) => (
              <Button
                key={g}
                type="button"
                size="sm"
                variant={activeTab === g ? "default" : "outline"}
                onClick={() => setActiveTab(g)}
              >
                {g}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant={activeTab === DEFAULT_GROUP_NAME ? "default" : "outline"}
              onClick={() => setActiveTab(DEFAULT_GROUP_NAME)}
            >
              {DEFAULT_GROUP_NAME}
            </Button>
          </div>
        ) : null}

        {/* အုပ်စုအလိုက် ဖုန်းနံပတ်များ ပြသခြင်း */}
        <div className="space-y-4">
          {pending.length > 0 ? (
            <div className="space-y-2">
              {pending.map((item, i) => (
                <PhoneRow key={item.id} index={i} name={String(item.payload.name)} phone={String(item.payload.phone)} waiting />
              ))}
            </div>
          ) : null}

          {groupedSections.map((sec) => (
            <section key={sec.title} className="space-y-2">
              {groups.length > 0 ? (
                <h2 className="flex items-center gap-1.5 border-b border-border pb-1 text-sm font-extrabold text-primary">
                  <FolderOpen className="size-4" />
                  <span>{sec.title} ({mmNum(String(sec.items.length))})</span>
                </h2>
              ) : null}
              <div className="space-y-2">
                {sec.items.map((row, i) => (
                  <PhoneRow key={row.id} index={i} name={row.name} phone={row.phone} />
                ))}
              </div>
            </section>
          ))}

          {!rows.length && !pending.length && !error ? (
            <p className="py-6 text-center text-sm text-muted-foreground">ဖုန်းနံပတ် မရှိသေးပါ။</p>
          ) : null}
        </div>

        <Button variant="outline" className="min-h-11 w-full" onClick={goHome}>
          <ArrowLeft className="size-4" />ပင်မစာမျက်နှာသို့ ပြန်သွားမည်
        </Button>
      </main>
    </div>
  );
}
