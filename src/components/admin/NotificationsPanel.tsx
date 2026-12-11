import { useEffect, useRef, useState } from "react";
import { Clock, Eye, EyeOff, Music, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { uploadMedia } from "@/lib/admin-auth";
import type { AppNotification } from "@/lib/data";
import { scheduleFromMyanmar, toMyanmarParts } from "@/lib/notification-rules";
import { supabase } from "@/integrations/supabase/client";
import { deleteRow, insertRow, saveRow } from "@/components/admin/AdminPanels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const MAX_TEXT = 300;
const MM_OFFSET_MS = 6.5 * 60 * 60 * 1000;

type Draft = {
  title: string;
  message: string;
  image_url: string;
  audio_url: string;
  date: string;
  start: string;
  end: string;
  duration_hours: 12 | 24 | null;
  repeat_daily: boolean;
};

function todayMyanmar() {
  return toMyanmarParts(new Date().toISOString());
}

function emptyDraft(): Draft {
  const t = todayMyanmar();
  return {
    title: "",
    message: "",
    image_url: "",
    audio_url: "",
    date: t.date,
    start: t.time,
    end: "",
    duration_hours: null,
    repeat_daily: false,
  };
}

function addHoursToMyanmarDateTime(dateStr: string, timeStr: string, hoursToAdd: number): { endDate: string; endTime: string; isoEnd: string } | null {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;

  // Convert Myanmar local time (UTC+6:30) to UTC timestamp
  const startUtcMs = Date.UTC(y, m - 1, d, hh, mm, 0) - MM_OFFSET_MS;
  const endUtcMs = startUtcMs + hoursToAdd * 60 * 60 * 1000;
  const isoEnd = new Date(endUtcMs).toISOString();
  const endParts = toMyanmarParts(isoEnd);
  return { endDate: endParts.date, endTime: endParts.time, isoEnd };
}

function draftFromRow(row: AppNotification): Draft {
  const s = toMyanmarParts(row.send_at);
  const e = toMyanmarParts(row.end_at);

  let detectedHours: 12 | 24 | null = null;
  if (!row.repeat_daily && row.send_at && row.end_at) {
    const diffHours = Math.round((new Date(row.end_at).getTime() - new Date(row.send_at).getTime()) / (60 * 60 * 1000));
    if (diffHours === 12) detectedHours = 12;
    else if (diffHours === 24) detectedHours = 24;
  }

  return {
    title: row.title,
    message: row.message,
    image_url: row.image_url ?? "",
    audio_url: row.audio_url ?? "",
    date: s.date,
    start: s.time,
    end: e.time,
    duration_hours: detectedHours,
    repeat_daily: row.repeat_daily,
  };
}

/** Validates the draft and turns it into the saved fields; shows the reason when it cannot. */
function toValues(d: Draft) {
  if (!d.message.trim() && !d.image_url && !d.audio_url) {
    toast.error("စာ၊ ဓာတ်ပုံ သို့မဟုတ် အသံဖိုင် တစ်ခုခု ထည့်ပါ။");
    return null;
  }
  if (d.repeat_daily && !d.end) {
    toast.error("နေ့စဉ်ပို့ရန် ဘယ်အချိန်ထိ ထည့်ပါ။");
    return null;
  }
  const schedule = scheduleFromMyanmar(d.date, d.start, d.end);
  if (!schedule) {
    toast.error("ရက်စွဲ နှင့် ပို့မည့်အချိန် ထည့်ပါ။");
    return null;
  }

  // If 12h or 24h quick button is active, ensure exact +12h / +24h timestamp (handles next-day rollover cleanly)
  let exactEndAt = schedule.end_at;
  if (!d.repeat_daily && d.duration_hours) {
    const calc = addHoursToMyanmarDateTime(d.date, d.start, d.duration_hours);
    if (calc) exactEndAt = calc.isoEnd;
  }

  return {
    title: d.title.trim(),
    message: d.message.trim().slice(0, MAX_TEXT),
    image_url: d.image_url || null,
    audio_url: d.audio_url || null,
    repeat_daily: d.repeat_daily,
    ...schedule,
    end_at: exactEndAt,
  };
}

function NotificationFields({ draft, setDraft, idPrefix }: { draft: Draft; setDraft: (d: Draft) => void; idPrefix: string }) {
  const [busy, setBusy] = useState<"image" | "audio" | null>(null);

  async function upload(file: File, kind: "image" | "audio") {
    setBusy(kind);
    try {
      const url = await uploadMedia(file, kind === "image" ? "notifications" : "notification-audio");
      setDraft({ ...draft, [kind === "image" ? "image_url" : "audio_url"]: url });
      toast.success(kind === "image" ? "ဓာတ်ပုံ တင်ပြီးပါပြီ။" : "အသံဖိုင် တင်ပြီးပါပြီ။");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function applyDurationHours(hours: 12 | 24 | null) {
    if (hours === null) {
      setDraft({ ...draft, duration_hours: null, end: "" });
      return;
    }
    const baseDate = draft.date || todayMyanmar().date;
    const baseTime = draft.start || todayMyanmar().time;
    const calc = addHoursToMyanmarDateTime(baseDate, baseTime, hours);
    if (!calc) {
      toast.error("စတင်မည့်နေ့ နှင့် ပို့မည့်အချိန် အရင်ရွေးပါ။");
      return;
    }
    setDraft({
      ...draft,
      date: baseDate,
      start: baseTime,
      end: calc.endTime,
      duration_hours: hours,
      repeat_daily: false,
    });
  }

  function onStartOrDateChange(nextDate: string, nextStart: string) {
    if (draft.duration_hours && !draft.repeat_daily) {
      const calc = addHoursToMyanmarDateTime(nextDate, nextStart, draft.duration_hours);
      if (calc) {
        setDraft({ ...draft, date: nextDate, start: nextStart, end: calc.endTime });
        return;
      }
    }
    setDraft({ ...draft, date: nextDate, start: nextStart });
  }

  const quickEndInfo =
    !draft.repeat_daily && draft.duration_hours
      ? addHoursToMyanmarDateTime(draft.date, draft.start, draft.duration_hours)
      : null;

  return (
    <>
      <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="ခေါင်းစဉ်" aria-label="နိုတီ ခေါင်းစဉ်" />
      <Textarea
        rows={3}
        maxLength={MAX_TEXT}
        value={draft.message}
        onChange={(e) => setDraft({ ...draft, message: e.target.value.slice(0, MAX_TEXT) })}
        placeholder="စာသား (၃၀၀ လုံးအထိ)"
        aria-label="နိုတီ စာသား"
      />
      <p className="text-right text-[11px] text-muted-foreground">{draft.message.length} / {MAX_TEXT}</p>

      <Label htmlFor={`${idPrefix}-image`}>ဓာတ်ပုံ</Label>
      <div className="flex items-center gap-2">
        <Input id={`${idPrefix}-image`} type="file" accept="image/*" disabled={busy !== null}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f, "image"); e.target.value = ""; }} />
        <Upload className="size-4 shrink-0 text-muted-foreground" />
      </div>
      {draft.image_url ? (
        <div className="relative">
          <img src={draft.image_url} alt="နိုတီ ဓာတ်ပုံ" className="max-h-40 rounded-lg object-cover" />
          <Button variant="secondary" size="sm" className="mt-1" onClick={() => setDraft({ ...draft, image_url: "" })}><X className="size-4" /> ဓာတ်ပုံ ဖယ်မည်</Button>
        </div>
      ) : null}

      <Label htmlFor={`${idPrefix}-audio`}>အသံဖိုင် (User ဖွင့်တာနဲ့ အလိုအလျောက် ဖွင့်မည်)</Label>
      <div className="flex items-center gap-2">
        <Input id={`${idPrefix}-audio`} type="file" accept="audio/*" disabled={busy !== null}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f, "audio"); e.target.value = ""; }} />
        <Music className="size-4 shrink-0 text-muted-foreground" />
      </div>
      {busy ? <p className="text-xs text-muted-foreground">တင်နေသည်…</p> : null}
      {draft.audio_url ? (
        <div className="space-y-1">
          <audio src={draft.audio_url} controls className="w-full" aria-label="နိုတီ အသံဖိုင်" />
          <Button variant="secondary" size="sm" onClick={() => setDraft({ ...draft, audio_url: "" })}><X className="size-4" /> အသံဖိုင် ဖယ်မည်</Button>
        </div>
      ) : null}

      {/* Quick Duration Buttons: 12 Hours / 24 Hours */}
      <div className="space-y-1.5 rounded-xl border border-primary/25 bg-primary/5 p-2.5">
        <Label className="flex items-center gap-1.5 text-xs font-bold text-primary">
          <Clock className="size-3.5" /> သတ်မှတ်နာရီပြည့်လျှင် Auto ဖျက်ရန် အမြန်ရွေးခလုတ်
        </Label>
        <div className="grid grid-cols-3 gap-2">
          <Button
            type="button"
            size="sm"
            variant={draft.duration_hours === 12 && !draft.repeat_daily ? "default" : "outline"}
            onClick={() => applyDurationHours(12)}
            className="font-bold"
          >
            ၁၂ နာရီ
          </Button>
          <Button
            type="button"
            size="sm"
            variant={draft.duration_hours === 24 && !draft.repeat_daily ? "default" : "outline"}
            onClick={() => applyDurationHours(24)}
            className="font-bold"
          >
            ၂၄ နာရီ
          </Button>
          <Button
            type="button"
            size="sm"
            variant={draft.duration_hours === null && !draft.end && !draft.repeat_daily ? "secondary" : "ghost"}
            onClick={() => applyDurationHours(null)}
            className="text-xs"
          >
            အမြဲတမ်း
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-date`} className="text-xs">စတင်မည့်နေ့</Label>
          <Input id={`${idPrefix}-date`} type="date" value={draft.date} onChange={(e) => onStartOrDateChange(e.target.value, draft.start)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-start`} className="text-xs">ပို့မည့်အချိန်</Label>
          <Input id={`${idPrefix}-start`} type="time" value={draft.start} onChange={(e) => onStartOrDateChange(draft.date, e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-end`} className="text-xs">ဘယ်အချိန်ထိ</Label>
          <Input
            id={`${idPrefix}-end`}
            type="time"
            value={draft.end}
            onChange={(e) => setDraft({ ...draft, end: e.target.value, duration_hours: null })}
          />
        </div>
      </div>

      <label className="flex items-center justify-between gap-2 rounded-lg bg-muted p-2 text-sm">
        <span>Admin မဖျက်မချင်း နေ့စဉ် ပို့မည်</span>
        <Switch
          checked={draft.repeat_daily}
          onCheckedChange={(v) => setDraft({ ...draft, repeat_daily: v, duration_hours: v ? null : draft.duration_hours })}
          aria-label="နေ့စဉ် ပို့မည်"
        />
      </label>

      <p className="text-[11px] text-muted-foreground">
        {draft.repeat_daily
          ? `နေ့တိုင်း ${draft.start || "--:--"} မှ ${draft.end || "--:--"} အတွင်း User များဆီ ပြမည် (မြန်မာစံတော်ချိန်)။`
          : quickEndInfo
            ? `${draft.date} ${draft.start} မှ ${quickEndInfo.endDate} ${quickEndInfo.endTime} (${draft.duration_hours} နာရီပြည့်သည်) အထိ ပြပြီး Auto ဖျက်ပါမည်။`
            : draft.end
              ? `${draft.start || "--:--"} မှ ${draft.end} အထိ ပြပြီး သတ်မှတ်ချိန်ပြည့်လျှင် Auto ဖျက်ပါမည်။`
              : "ပို့မည့်အချိန်မှစ၍ ပြမည် (ဘယ်အချိန်ထိ မထည့်ရင် Admin ဖျက်သည်အထိ)။"}
      </p>
    </>
  );
}

function scheduleLabel(row: AppNotification) {
  const s = toMyanmarParts(row.send_at);
  const e = toMyanmarParts(row.end_at);
  if (row.repeat_daily) return `နေ့စဉ် ${s.time} – ${e.time} (${s.date} မှစ)`;
  return e.time ? `${s.date} ${s.time} – ${e.date} ${e.time} (Auto ဖျက်မည်)` : `${s.date} ${s.time} မှစ`;
}

function NotificationRow({ row, refresh }: { row: AppNotification; refresh: () => void }) {
  const [draft, setDraft] = useState<Draft>(() => draftFromRow(row));
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
      <p className="text-xs font-semibold text-primary">{scheduleLabel(row)}</p>
      <NotificationFields draft={draft} setDraft={setDraft} idPrefix={`n-${row.id}`} />
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
          {row.is_visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
          <Switch checked={row.is_visible} aria-label="App မှာ ပြမည်"
            onCheckedChange={(v) => saveRow("notifications", row.id, { is_visible: v }, refresh)} />
        </span>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { const v = toValues(draft); if (v) void saveRow("notifications", row.id, v, refresh); }}>
            <Save className="size-4" /> သိမ်းမည်
          </Button>
          <Button variant="destructive" size="icon" onClick={() => deleteRow("notifications", row.id, refresh)} aria-label="နိုတီ ဖျက်မည်">
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function NotificationsPanel({ rows, refresh }: { rows: AppNotification[]; refresh: () => void }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const cleaningRef = useRef(false);

  // Auto-delete expired non-repeating notifications when end_at has passed
  useEffect(() => {
    async function cleanupExpired() {
      if (cleaningRef.current) return;
      const nowMs = Date.now();
      const expiredIds = rows
        .filter((r) => !r.repeat_daily && r.end_at && new Date(r.end_at).getTime() <= nowMs)
        .map((r) => r.id);

      if (expiredIds.length === 0) return;
      cleaningRef.current = true;
      try {
        const { error } = await (supabase as any).from("notifications").delete().in("id", expiredIds);
        if (!error) {
          toast.info(`သတ်မှတ်နာရီပြည့်သွားသော နိုတီ ${expiredIds.length} ခုကို Auto ဖျက်ပြီးပါပြီ။`);
          refresh();
        }
      } finally {
        cleaningRef.current = false;
      }
    }

    void cleanupExpired();
    const timer = window.setInterval(() => {
      void cleanupExpired();
    }, 60 * 1000);
    return () => window.clearInterval(timer);
  }, [rows, refresh]);

  async function add() {
    const values = toValues(draft);
    if (!values) return;
    await insertRow("notifications", { ...values, is_visible: true }, refresh);
    setDraft(emptyDraft());
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <Label>အသိပေးစာ အသစ်ပို့ရန်</Label>
        <NotificationFields draft={draft} setDraft={setDraft} idPrefix="new-notif" />
        <Button onClick={add} className="w-full">
          <Plus className="size-4" /> ပို့မည်
        </Button>
      </div>
      {rows.map((row) => (
        <NotificationRow key={`${row.id}-${row.updated_at}`} row={row} refresh={refresh} />
      ))}
    </div>
  );
}
