import { useEffect, useRef, useState } from "react";
import { Megaphone, Music, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageBanner } from "@/lib/page-banner";
import { bannerToShow, marqueeSeconds } from "@/lib/page-banner-rules";
import { savedMediaUrl, useRememberMedia } from "@/lib/media-cache";

/** Admin's message bar and MP3 list, shared by the guest pages. Sound plays only when the user taps. */
export function PageBanner() {
  const banner = bannerToShow(usePageBanner());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useRememberMedia(banner?.audios.map((a) => a.url) ?? []);

  useEffect(() => () => audioRef.current?.pause(), []);

  if (!banner) return null;

  async function toggle(url: string) {
    const el = audioRef.current;
    if (!el) return;
    setFailed(false);
    if (playing === url) {
      el.pause();
      setPlaying(null);
      return;
    }
    el.pause();
    el.src = await savedMediaUrl(url);
    setPlaying(url);
    try {
      await el.play();
    } catch {
      setPlaying(null);
      setFailed(true);
    }
  }

  const text = banner.text.trim();
  return (
    <section aria-label="Admin အသိပေးချက်" className="space-y-2 rounded-xl border border-border bg-card p-3 shadow-card">
      <audio ref={audioRef} preload="none" onEnded={() => setPlaying(null)} className="hidden" />
      {text && (
        <div className="flex items-start gap-2">
          <Megaphone className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
          {banner.style === "marquee" ? (
            <div className="min-w-0 flex-1 overflow-hidden" role="marquee" aria-label={text}>
              <div
                className="inline-block whitespace-nowrap pl-[100%] text-sm font-semibold leading-relaxed text-foreground animate-ticker motion-reduce:animate-none motion-reduce:whitespace-normal motion-reduce:pl-0"
                style={{ animationDuration: `${marqueeSeconds(text)}s` }}
              >
                {text}
              </div>
            </div>
          ) : (
            <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm font-semibold leading-relaxed text-foreground">{text}</p>
          )}
        </div>
      )}
      {banner.audios.length > 0 && (
        <ul className="space-y-1.5">
          {banner.audios.map((a) => (
            <li key={a.url}>
              <Button
                type="button"
                variant={playing === a.url ? "default" : "outline"}
                className="min-h-11 w-full justify-start gap-2 whitespace-normal text-left"
                onClick={() => void toggle(a.url)}
                aria-pressed={playing === a.url}
              >
                {playing === a.url ? <Pause className="size-4 shrink-0" /> : <Play className="size-4 shrink-0" />}
                <Music className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 break-words">{a.name}</span>
                <span className="shrink-0 text-xs">{playing === a.url ? "ရပ်ရန်" : "ဖွင့်ရန်"}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {failed && <p role="alert" className="text-xs text-destructive">အသံဖိုင် ဖွင့်မရပါ။ အင်တာနက်ရချိန် တစ်ခါ ဖွင့်ထားပြီးမှ အင်တာနက်မရှိလည်း ဖွင့်နိုင်ပါမည်။</p>}
    </section>
  );
}
