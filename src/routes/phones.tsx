import { createFileRoute } from "@tanstack/react-router";
import { PhoneContactsPage } from "@/components/app/PhoneContacts";

export const Route = createFileRoute("/phones")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ဖုန်းနံပတ်များ | မိုးညှင်း" },
      { name: "description", content: "မိုးညှင်း ဖုန်းနံပတ်များ — နာမည်နှင့် ဖုန်းနံပတ် မှတ်ထားပြီး နှိပ်ရုံဖြင့် ဖုန်းခေါ်နိုင်သည်။" },
      { property: "og:title", content: "ဖုန်းနံပတ်များ | မိုးညှင်း" },
      { property: "og:description", content: "နာမည်နှင့် ဖုန်းနံပတ်များ — နှိပ်၍ ခေါ်ဆိုနိုင်သည်။" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PhoneContactsPage,
});
