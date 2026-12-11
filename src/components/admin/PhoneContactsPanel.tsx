import { useCallback, useEffect, useMemo, useState } from "react";
import { FolderEdit, FolderPlus, RefreshCw, Save, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deletePhoneContact, fetchPhoneContacts, updatePhoneContact, type PhoneContact } from "@/lib/phone-contacts";
import { DEFAULT_GROUP_NAME, extractGroupNames, joinContactGroup, splitContactGroup } from "@/lib/phone-contacts-rules";
import { ROW_COLORS } from "@/components/app/PhoneContacts";
import { mmNum } from "@/lib/mm";

function EditRow({
  row,
  index,
  allGroups,
  refresh,
}: {
  row: PhoneContact;
  index: number;
  allGroups: string[];
  refresh: () => Promise<void>;
}) {
  const initial = useMemo(() => splitContactGroup(row.name), [row.name]);
  const [group, setGroup] = useState(initial.group);
  const [name, setName] = useState(initial.cleanName);
  const [phone, setPhone] = useState(row.phone);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setGroup(initial.group);
    setName(initial.cleanName);
    setPhone(row.phone);
  }, [initial, row.phone]);

  const combinedName = joinContactGroup(group, name);
  const changed = combinedName !== row.name || phone !== row.phone;

  return (
    <div className={`space-y-2 rounded-lg border border-border border-l-4 p-3 ${ROW_COLORS[index % ROW_COLORS.length]}`}>
      {/* အုပ်စုရွေးချယ်ရန် / အသစ်ရိုက်ထည့်ရန် အပိုင်း */}
      <div className="flex flex-wrap items-center gap-2 pl-8">
        <Tag className="size-3.5 shrink-0 text-primary" />
        <select
          aria-label="အုပ်စုရွေးမည်"
          className="h-8 rounded-md border border-input bg-card px-2 text-xs font-semibold text-foreground"
          value={allGroups.includes(group) ? group : group ? "__custom__" : ""}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "__custom__") return;
            setGroup(val);
          }}
        >
          <option value="">{DEFAULT_GROUP_NAME} (အုပ်စုမခွဲရသေး)</option>
          {allGroups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
          {group && !allGroups.includes(group) ? <option value="__custom__">{group}</option> : null}
        </select>

        <Input
          aria-label="အုပ်စုနာမည် ရိုက်ထည့်ရန်"
          className="h-8 flex-1 bg-card text-xs"
          maxLength={40}
          placeholder="အုပ်စုနာမည် (ဥပမာ - ဆေးရုံ၊ မီးသတ်)"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        />
      </div>

      {/* နာမည် ပြင်ရန် */}
      <div className="flex items-center gap-2">
        <span className="w-6 text-center text-sm font-bold text-muted-foreground">{mmNum(String(index + 1))}</span>
        <Input aria-label="နာမည်" className="bg-card" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      {/* ဖုန်းနံပါတ် ပြင်ရန်နှင့် သိမ်း/ဖျက် ခလုတ်များ */}
      <div className="flex items-center gap-2 pl-8">
        <Input aria-label="ဖုန်းနံပတ်" className="bg-card" type="tel" inputMode="tel" maxLength={25} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Button
          size="icon"
          aria-label={`${name} သိမ်းမည်`}
          disabled={busy || !changed}
          onClick={async () => {
            setBusy(true);
            try {
              await updatePhoneContact(row.id, { name: combinedName, phone });
              toast.success("သိမ်းပြီးပါပြီ။");
              await refresh();
            } catch (err) {
              toast.error(err instanceof Error && err.message ? err.message : "မသိမ်းနိုင်ပါ။");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Save className="size-4" />
        </Button>
        <Button
          size="icon"
          variant="destructive"
          aria-label={`${name} ဖျက်မည်`}
          disabled={busy}
          onClick={async () => {
            if (!confirm(`${name} ကို ဖျက်မလား။`)) return;
            setBusy(true);
            try {
              await deletePhoneContact(row.id);
              toast.success("ဖျက်ပြီးပါပြီ။");
              await refresh();
            } catch {
              toast.error("ဖျက်မရပါ။");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

export function PhoneContactsPanel() {
  const [rows, setRows] = useState<PhoneContact[]>([]);
  const [error, setError] = useState("");
  const [filterGroup, setFilterGroup] = useState<string>("ALL");
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");
  const [renaming, setRenaming] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await fetchPhoneContacts());
      setError("");
    } catch {
      setError("ဖုန်းနံပတ်များ ရယူမရပါ။");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const allGroups = useMemo(() => extractGroupNames(rows), [rows]);

  const filteredRows = useMemo(() => {
    if (filterGroup === "ALL") return rows;
    if (filterGroup === "UNGROUPED") {
      return rows.filter((r) => !splitContactGroup(r.name).group);
    }
    return rows.filter((r) => splitContactGroup(r.name).group === filterGroup);
  }, [rows, filterGroup]);

  /** Renames an existing group across all contacts inside that group at once. */
  async function handleRenameGroup() {
    const oldName = renameFrom.trim();
    const newName = renameTo.trim();
    if (!oldName || !newName || oldName === newName) return;

    const targets = rows.filter((r) => splitContactGroup(r.name).group === oldName);
    if (!targets.length) return;

    setRenaming(true);
    try {
      for (const item of targets) {
        const { cleanName } = splitContactGroup(item.name);
        await updatePhoneContact(item.id, {
          name: joinContactGroup(newName, cleanName),
          phone: item.phone,
        });
      }
      toast.success(`"${oldName}" အုပ်စုကို "${newName}" သို့ ပြောင်းလဲပြီးပါပြီ။`);
      setRenameFrom("");
      setRenameTo("");
      if (filterGroup === oldName) setFilterGroup(newName);
      await load();
    } catch {
      toast.error("အုပ်စုနာမည် ပြင်မရပါ။");
    } finally {
      setRenaming(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-primary">ဖုန်းနံပတ်များ ({mmNum(String(rows.length))})</h2>
        <Button variant="outline" size="icon" aria-label="အသစ်ရယူရန်" onClick={load}><RefreshCw /></Button>
      </div>

      {/* အုပ်စုနာမည် တစ်ခုလုံးကို တစ်ခါတည်း ပြင်ဆင်ရန် အပိုင်း */}
      {allGroups.length > 0 ? (
        <div className="space-y-2 rounded-lg border border-border bg-card p-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <FolderEdit className="size-4 text-primary" /> အုပ်စုနာမည် ပြင်ဆင်ရန် (User အသစ်မှတ်လျှင် Auto ပေါ်မည်)
          </p>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="ပြင်မည့် အုပ်စုရွေးရန်"
              className="h-9 rounded-md border border-input bg-background px-2 text-xs font-semibold"
              value={renameFrom}
              onChange={(e) => {
                setRenameFrom(e.target.value);
                setRenameTo(e.target.value);
              }}
            >
              <option value="">အုပ်စုရွေးပါ...</option>
              {allGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <Input
              aria-label="အုပ်စုနာမည် အသစ်"
              className="h-9 flex-1 text-xs"
              maxLength={40}
              placeholder="အုပ်စုနာမည် အသစ်ရိုက်ပါ"
              value={renameTo}
              disabled={!renameFrom}
              onChange={(e) => setRenameTo(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              disabled={renaming || !renameFrom || !renameTo.trim() || renameFrom === renameTo.trim()}
              onClick={handleRenameGroup}
            >
              ပြင်မည်
            </Button>
          </div>
        </div>
      ) : null}

      {/* အုပ်စုအလိုက် စစ်ထုတ်ကြည့်ရန် ခလုတ်များ */}
      <div className="flex flex-wrap items-center gap-1.5">
        <FolderPlus className="size-4 text-muted-foreground" />
        <Button
          type="button"
          size="sm"
          variant={filterGroup === "ALL" ? "default" : "outline"}
          onClick={() => setFilterGroup("ALL")}
        >
          အားလုံး ({mmNum(String(rows.length))})
        </Button>
        {allGroups.map((g) => {
          const count = rows.filter((r) => splitContactGroup(r.name).group === g).length;
          return (
            <Button
              key={g}
              type="button"
              size="sm"
              variant={filterGroup === g ? "default" : "outline"}
              onClick={() => setFilterGroup(g)}
            >
              {g} ({mmNum(String(count))})
            </Button>
          );
        })}
        <Button
          type="button"
          size="sm"
          variant={filterGroup === "UNGROUPED" ? "default" : "outline"}
          onClick={() => setFilterGroup("UNGROUPED")}
        >
          {DEFAULT_GROUP_NAME}
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="space-y-2.5">
        {filteredRows.map((row, i) => (
          <EditRow key={`${row.id}:${row.name}:${row.phone}`} row={row} index={i} allGroups={allGroups} refresh={load} />
        ))}
      </div>
      {!filteredRows.length && !error ? <p className="py-6 text-center text-sm text-muted-foreground">ဖုန်းနံပတ် မရှိသေးပါ။</p> : null}
    </div>
  );
}
