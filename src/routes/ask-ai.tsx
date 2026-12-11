import { createFileRoute } from "@tanstack/react-router";
import { AskAI } from "@/components/app/AskAI";

export const Route = createFileRoute("/ask-ai")({
  ssr: false,
  head: () => ({ meta: [
    { title: "AI မေးရန် | မိုးညှင်း ရထားခရီးစဉ်" },
    { name: "description", content: "ဖုန်းထဲသိမ်းထားသော ရထားအချိန်၊ လက်မှတ်ခနှင့် သတင်းများမှ အဖြေရှာရန်။" },
    { property: "og:title", content: "AI မေးရန် | မိုးညှင်း ရထားခရီးစဉ်" },
    { property: "og:description", content: "အင်တာနက်မရှိလည်း ဖုန်းထဲမှ အချက်အလက်များကို မေးမြန်းနိုင်ပါသည်။" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AskAI,
});