/**
 * Notification schedule rules (Myanmar time, UTC+6:30), shared by Admin and the phone app.
 * A one-time notification shows from send_at until end_at (or forever when no end).
 * A daily notification shows every day between the Myanmar time of day of send_at and end_at,
 * from send_at's day until Admin deletes it. Each daily showing gets its own key, so a phone
 * that viewed today's copy sees it again tomorrow.
 */
type BellNotification = { id: string; is_visible: boolean; send_at: string; end_at?: string | null; repeat_daily?: boolean | null };

const MM_OFFSET = 390 * 60_000;
const DAY = 86_400_000;

function mmMinutesOf(ms: number): number {
  return Math.floor((((ms + MM_OFFSET) % DAY) + DAY) % DAY / 60_000);
}

/** Key of the showing that is live right now, or null when the notification should not show. */
export function notificationShowingKey(row: BellNotification, now: number): string | null {
  if (!row.is_visible) return null;
  const start = Date.parse(row.send_at);
  if (Number.isNaN(start) || now < start) return null;
  const end = row.end_at ? Date.parse(row.end_at) : Number.NaN;
  if (!row.repeat_daily) return Number.isNaN(end) || now <= end ? row.id : null;
  const s = mmMinutesOf(start);
  const e = Number.isNaN(end) ? 1439 : mmMinutesOf(end);
  const cur = mmMinutesOf(now);
  const inWindow = s <= e ? cur >= s && cur <= e : cur >= s || cur <= e;
  if (!inWindow) return null;
  let day = Math.floor((now + MM_OFFSET) / DAY);
  if (s > e && cur <= e) day -= 1; // overnight window started yesterday
  return `${row.id}@${day}`;
}

export function unreadBellNotifications<T extends BellNotification>(rows: T[], read: string[], now: number): (T & { showingKey: string })[] {
  return rows
    .map((row) => ({ ...row, showingKey: notificationShowingKey(row, now) }))
    .filter((row): row is T & { showingKey: string } => row.showingKey !== null && !read.includes(row.showingKey))
    .sort((a, b) => Date.parse(b.send_at) - Date.parse(a.send_at));
}

/** Myanmar date (YYYY-MM-DD) and time (HH:MM) of a stored moment, for Admin inputs. */
export function toMyanmarParts(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return { date: "", time: "" };
  const d = new Date(ms + MM_OFFSET).toISOString();
  return { date: d.slice(0, 10), time: d.slice(11, 16) };
}

/** Builds send_at / end_at from Admin's Myanmar date + start/end times. An end at or before the start rolls to the next day. */
export function scheduleFromMyanmar(date: string, startTime: string, endTime: string): { send_at: string; end_at: string | null } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) return null;
  const start = Date.parse(`${date}T${startTime}:00+06:30`);
  if (Number.isNaN(start)) return null;
  if (!endTime) return { send_at: new Date(start).toISOString(), end_at: null };
  if (!/^\d{2}:\d{2}$/.test(endTime)) return null;
  let end = Date.parse(`${date}T${endTime}:00+06:30`);
  if (end <= start) end += DAY;
  return { send_at: new Date(start).toISOString(), end_at: new Date(end).toISOString() };
}
