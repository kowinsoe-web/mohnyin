import { createFileRoute } from "@tanstack/react-router";
import { BusLinesPage } from "@/components/app/BusLines";

export const Route = createFileRoute("/bus")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား | မိုးညှင်း" },
      { name: "description", content: "အဝေးပြေး ကားဂိတ်များ၊ ကားထွက်ချိန်၊ ဖုန်းနှင့် Viber နံပါတ်များ — တင်ရန်၊ မှတ်ချက်ရေးရန်နှင့် စကားပြောရန်။" },
      { property: "og:title", content: "အဝေးပြေး ယာဉ်လိုင်းအချိန်ဇယား | မိုးညှင်း" },
      { property: "og:description", content: "အဝေးပြေး ကားဂိတ်များနှင့် ကားထွက်ချိန်များ။" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BusLinesPage,
});
