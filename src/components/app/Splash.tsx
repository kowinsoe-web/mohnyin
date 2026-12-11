import { useEffect, useState } from "react";
import type { SplashSlide } from "@/lib/data";

function textStyleClass(style: string): string {
  if (style === "blink") return "animate-blink";
  if (style === "float") return "animate-float-updown";
  return "";
}

// The opening screen plays once per app launch; coming back to the home page
// from another page (Shopping, Public Voice…) must not replay it.
let splashPlayed = false;
/** Called when the app opens on another page first, so returning home skips the opening screen. */
export function markSplashPlayed() {
  splashPlayed = true;
}

const DEFAULT_APP_FEATURES = [
  "🚆 ရထား · DEMU · အဝေးပြေးကား · ခရီးသွားလမ်းညွှန်",
  "🛍️ ဈေးရောင်း/ဝယ် · ဖုန်းနံပါတ်များ · ပြည်သူ့အသံ · ထီတိုက်",
  "🚛 ကားဆရာမှတ်တမ်း · နေ့စဉ်အသုံးစရိတ် · ⚖️ ဥပဒေရေးရာ",
  "🧮 ရွှေဈေး · မီတာခ · မြေတိုင်းနှင့် နေ့စဉ်တွက်နည်းစုံ",
];

export function Splash({ slides }: { slides: SplashSlide[] }) {
  const visible = slides.filter((s) => s.is_visible);
  const [show, setShow] = useState(() => !splashPlayed && visible.length > 0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    splashPlayed = true;
  }, []);

  useEffect(() => {
    if (!show || visible.length === 0) return;
    const perSlide = 5000 / visible.length;
    const step = window.setInterval(() => setIndex((i) => i + 1), perSlide);
    const done = window.setTimeout(() => setShow(false), 5000);
    return () => {
      window.clearInterval(step);
      window.clearTimeout(done);
    };
  }, [show, visible.length]);

  if (!show || visible.length === 0) return null;
  const slide = visible[Math.min(index, visible.length - 1)];
  const color = slide.color || "#ffffff";
  const anim = textStyleClass(slide.style ?? "plain");

  const isLegacyDefaultSubtext =
    !slide.subtext ||
    slide.subtext.trim() === "အချိန်ဇယားနှင့် လက်မှတ်ခ အချက်အလက်";

  return (
    <div
      className="surface-header fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 px-6 text-center"
      onClick={() => setShow(false)}
    >
      {slide.image_url ? (
        <img
          src={slide.image_url}
          alt={slide.text}
          className="animate-splash max-h-48 w-auto rounded-2xl object-contain shadow-card"
        />
      ) : (
        <div className="animate-splash text-6xl">🚆</div>
      )}

      <h1
        className={`animate-splash text-2xl font-extrabold drop-shadow ${anim}`}
        style={{ color }}
      >
        {slide.text}
      </h1>

      {isLegacyDefaultSubtext ? (
        <div
          className={`animate-splash w-full max-w-sm space-y-2 rounded-2xl bg-black/15 px-4 py-3.5 text-xs font-bold leading-relaxed backdrop-blur-xs ${anim}`}
          style={{ color }}
        >
          {DEFAULT_APP_FEATURES.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : (
        <p
          className={`animate-splash max-w-sm whitespace-pre-line text-sm font-bold leading-relaxed ${anim}`}
          style={{ color, opacity: 0.95 }}
        >
          {slide.subtext}
        </p>
      )}

      <div className="mt-3 flex gap-1.5">
        {visible.map((s, i) => (
          <span
            key={s.id}
            className={`h-1.5 rounded-full bg-primary-foreground transition-all ${
              i === Math.min(index, visible.length - 1) ? "w-6 opacity-100" : "w-1.5 opacity-50"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
