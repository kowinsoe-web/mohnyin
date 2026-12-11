import { createFileRoute } from "@tanstack/react-router";
import { LotteryPage } from "@/components/app/LotteryPage";

export const Route = createFileRoute("/lottery")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ထီတိုက်ရန် | မိုးညှင်း" },
      { name: "description", content: "မိုးညှင်း ထီတိုက်ရန် — ထီနံပါတ် ရိုက်ထည့်ပြီး ပေါက်/မပေါက် ချက်ချင်း သိနိုင်သည်။ အင်တာနက်မရှိလည်း တိုက်နိုင်သည်။" },
      { property: "og:title", content: "ထီတိုက်ရန် | မိုးညှင်း" },
      { property: "og:description", content: "ထီနံပါတ် ရိုက်ရှာပြီး ထီပေါက်/မပေါက် စစ်ဆေးပါ။" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LotteryPage,
});
