import { createFileRoute } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import { TravelContent } from "@/components/app/TravelSection";
import { PageBanner } from "@/components/app/PageBanner";
import { SubPage, useSectionLabel } from "@/components/app/SubPage";

export const Route = createFileRoute("/travel")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ခရီးသွားလမ်းညွှန် | မိုးညှင်း" },
      { name: "description", content: "မြို့အလိုက် ဟိုတယ်၊ စားသောက်ဆိုင်နှင့် ခရီးသွားလုပ်ငန်း ကြော်ငြာများ ကြည့်ရန်နှင့် တင်ရန်။" },
      { property: "og:title", content: "ခရီးသွားလမ်းညွှန် | မိုးညှင်း" },
      { property: "og:description", content: "မြို့အလိုက် ခရီးသွားလမ်းညွှန် ကြော်ငြာများ။" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TravelPage,
});

function TravelPage() {
  const title = useSectionLabel("travel", "ခရီးသွားလမ်းညွှန်");
  return (
    <SubPage title={title} icon={<Compass className="size-5 shrink-0" />}>
      <PageBanner />
      <TravelContent />
    </SubPage>
  );
}
