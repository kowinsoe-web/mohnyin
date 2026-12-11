import type { Audio } from "@/lib/data";
import { useRememberMedia, useSavedMediaUrl } from "@/lib/media-cache";

function SavedAudio({ a }: { a: Audio }) {
  const src = useSavedMediaUrl(a.url);
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-card">
      <p className="mb-2 text-sm font-bold text-primary">{a.title || "အသံဖိုင်"}</p>
      <audio controls preload="none" src={src ?? undefined} className="w-full">
        <track kind="captions" />
      </audio>
    </div>
  );
}

export function AudioSection({ audios }: { audios: Audio[] }) {
  const visible = audios.filter((a) => a.is_visible).slice(0, 5);
  // အင်တာနက်မရှိလည်း နားထောင်နိုင်ရန် ဖုန်းထဲ ကြိုသိမ်းထားမည်
  useRememberMedia(visible.map((a) => a.url));

  if (visible.length === 0) {
    return (
      <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">အသံဖိုင် မရှိသေးပါ။</p>
    );
  }

  return (
    <div className="space-y-3">
      {visible.map((a) => (
        <SavedAudio key={a.id} a={a} />
      ))}
    </div>
  );
}
