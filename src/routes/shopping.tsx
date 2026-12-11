import { createFileRoute } from "@tanstack/react-router";
import { ShoppingPage } from "@/components/app/ShoppingPage";

export const Route = createFileRoute("/shopping")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Shopping | မိုးညှင်း" },
    { name: "description", content: "မိုးညှင်း Shopping ပစ္စည်းပုံ၊ စျေးနှုန်း၊ ဖုန်းနှင့် Viber။ ပို့စ်များ၊ မှတ်ချက်များနှင့် သီးသန့်စာပို့ခြင်း။" },
    { property: "og:title", content: "Shopping | မိုးညှင်း" },
    { property: "og:description", content: "မိုးညှင်း Shopping ပစ္စည်းကြော်ငြာများနှင့် ရောင်းသူ၊ ဝယ်သူ ဆက်သွယ်မှုများ။" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ShoppingPage,
});