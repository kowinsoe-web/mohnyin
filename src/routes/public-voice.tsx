import { createFileRoute } from "@tanstack/react-router";
import { PublicVoicePage } from "@/components/app/PublicVoice";

export const Route = createFileRoute("/public-voice")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ပြည်သူ့အသံ | မိုးညှင်း" },
      { name: "description", content: "မိုးညှင်း ပြည်သူ့အသံ — အကြောင်းအရာ၊ နာမည်နှင့် စာတင်ခြင်း၊ မှတ်ချက်ရေးခြင်းနှင့် စကားပြောခြင်း။" },
      { property: "og:title", content: "ပြည်သူ့အသံ | မိုးညှင်း" },
      { property: "og:description", content: "ပြည်သူများ၏ အသံနှင့် ဆွေးနွေးမှုများ။" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PublicVoicePage,
});
