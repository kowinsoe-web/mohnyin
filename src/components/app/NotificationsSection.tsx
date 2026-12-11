import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Volume2, X } from "lucide-react";
import type { AppNotification } from "@/lib/data";
import { mmNum, mmRelative } from "@/lib/mm";
import { Button } from "@/components/ui/button";
import { notificationShowingKey, unreadBellNotifications } from "@/lib/notification-rules";
import { useRememberMedia, useResolvedMediaUrl, useSavedMediaUrl } from "@/lib/media-cache";

/** Device-local "viewed" list: a viewed notification disappears from this phone only. */
const READ_KEY = "notif-read-ids";

function readIds(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(READ_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function markRead(key: string) {
  try {
    const ids = readIds();
    if (!ids.includes(key)) {
      ids.push(key);
      window.localStorage.setItem(READ_KEY, JSON.stringify(ids.slice(-300)));
      window.dispatchEvent(new Event("notif-read-change"));
    }
  } catch {
    /* ignore */
  }
}

/** Showings already auto-opened while this app is running, so returning to a page never re-opens them. */
const autoShown = new Set<string>();

function NotificationDialog({ n, onClose }: { n: AppNotification; onClose: () => void }) {
  const image = useSavedMediaUrl(n.image_url);
  const audio = useResolvedMediaUrl(n.audio_url);
  const audioRef = useRef<HTMLAudioElement>(null);

  // နိုတီဖွင့်တာနဲ့ အသံဖိုင် အလိုအလျောက် ဖွင့်မည်
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !audio) return;
    el.currentTime = 0;
    void el.play().catch(() => undefined);
    return () => el.pause();
  }, [audio]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 p-4" onClick={onClose}>
      <div role="dialog" aria-label={n.title || "အသိပေးစာ"} className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl bg-card p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="font-bold text-primary">{n.title || "အသိပေးစာ"}</h3>
          <Button variant="ghost" size="icon" aria-label="နိုတီ ပိတ်မည်" onClick={onClose}><X className="size-4" /></Button>
        </div>
        {image ? <img src={image} alt={n.title || "အသိပေးစာ ဓာတ်ပုံ"} className="mb-2 w-full rounded-lg" /> : null}
        {audio ? (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-muted p-2">
            <Volume2 className="size-4 shrink-0 text-primary" />
            <audio ref={audioRef} src={audio} controls className="w-full" aria-label="နိုတီ အသံဖိုင်" />
          </div>
        ) : null}
        {n.message ? <p className="whitespace-pre-wrap break-words text-sm">{n.message}</p> : null}
      </div>
    </div>
  );
}

export function NotificationsBell({ rows }: { rows?: AppNotification[] | null }) {
  const [now, setNow] = useState(() => Date.now());
  // Rendered only after hydration, so the phone's viewed list is read before the first auto-open check.
  // (Starting from an empty list re-opened already-viewed notices on every app/page open.)
  const [read, setRead] = useState<string[]>(() => readIds());
  const [panel, setPanel] = useState(false);
  const [open, setOpen] = useState<AppNotification | null>(null);

  useEffect(() => {
    setRead(readIds());
    const sync = () => setRead(readIds());
    window.addEventListener("notif-read-change", sync);
    window.addEventListener("storage", sync);
    // ချိန်ထားသောအချိန် ရောက်တာနဲ့ ပေါ်လာ/ပျောက်သွားစေရန် (အင်တာနက်မလို)
    const t = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.removeEventListener("notif-read-change", sync);
      window.removeEventListener("storage", sync);
      window.clearInterval(t);
    };
  }, []);

  // ယခု သို့မဟုတ် နောက်ပိုင်း ပြမည့် နိုတီများ၏ ဓာတ်ပုံ/အသံကို ဖုန်းထဲ ကြိုသိမ်းထားမည်
  const upcoming = useMemo(
    () => (rows ?? []).filter((n) => n.is_visible && (n.repeat_daily || !n.end_at || Date.parse(n.end_at) > Date.now())),
    [rows],
  );
  useRememberMedia(upcoming.flatMap((n) => [n.audio_url, n.image_url]));

  const unread = useMemo(() => unreadBellNotifications(rows ?? [], read, now), [rows, read, now]);

  // ချိန်ထားသောအချိန် ရောက်တာနဲ့ App ဖွင့်ထားရင် နိုတီကို အလိုအလျောက် ဖွင့်ပြမည် (အင်တာနက်မလို)
  const due = unread[0];
  useEffect(() => {
    if (!due || open || panel || autoShown.has(due.showingKey)) return;
    autoShown.add(due.showingKey);
    view(due);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due?.showingKey, open, panel]);

  function view(n: AppNotification) {
    const key = notificationShowingKey(n, Date.now());
    if (key) {
      markRead(key);
      setRead((prev) => (prev.includes(key) ? prev : [...prev, key]));
    }
    setOpen(n);
    setPanel(false);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="နိုတီများ"
        onClick={() => setPanel((v) => !v)}
        className="relative flex size-8 items-center justify-center rounded-full bg-card/85 text-primary"
      >
        <Bell className={`size-4 ${unread.length > 0 ? "animate-pulse" : ""}`} />
        {unread.length > 0 ? (
          <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-4 text-destructive-foreground ring-2 ring-card">
            {mmNum(String(unread.length))}
          </span>
        ) : null}
      </Button>
      {panel ? (
        <div className="fixed inset-x-3 top-16 z-50 mx-auto max-h-[70vh] max-w-md overflow-y-auto rounded-2xl border bg-card p-2 shadow-card">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-sm font-bold text-primary">နိုတီများ</span>
            <Button variant="ghost" size="icon" aria-label="နိုတီစာရင်း ပိတ်မည်" onClick={() => setPanel(false)}><X className="size-4" /></Button>
          </div>
          {unread.length === 0 ? (
            <p className="p-3 text-center text-xs text-muted-foreground">နိုတီအသစ် မရှိပါ။</p>
          ) : unread.map((n) => (
            <Button key={n.showingKey} variant="ghost" onClick={() => view(n)}
              className="block h-auto w-full whitespace-normal rounded-lg p-2 text-left hover:bg-muted">
              <div className="flex justify-between gap-2">
                <span className="line-clamp-1 flex items-center gap-1 text-sm font-semibold text-primary">
                  {n.audio_url ? <Volume2 className="size-3.5 shrink-0" /> : null}
                  {n.title || "အသိပေးစာ"}
                </span>
                <span className="whitespace-nowrap text-[11px] text-muted-foreground">{n.repeat_daily ? "ယနေ့" : mmRelative(n.send_at)}</span>
              </div>
              <p className="line-clamp-2 text-xs text-foreground/90">{n.message}</p>
            </Button>
          ))}
        </div>
      ) : null}
      {open ? <NotificationDialog n={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
