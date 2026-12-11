import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw, TrainFront } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemuSection } from "@/components/app/DemuSection";
import { SubPage, useSectionLabel } from "@/components/app/SubPage";
import { fetchAppBundle, type AppBundle } from "@/lib/data";
import { useCached, useOnline } from "@/lib/offline";

export const Route = createFileRoute("/demu")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "DEMU ရထားခရီးစဥ် | မိုးညှင်း" },
      { name: "description", content: "DEMU ရထားများ၏ ခရီးစဉ်၊ ထွက်ချိန်၊ ဆိုက်ချိန်နှင့် လက်မှတ်ခ — အင်တာနက်မရှိလည်း ကြည့်နိုင်သည်။" },
      { property: "og:title", content: "DEMU ရထားခရီးစဥ် | မိုးညှင်း" },
      { property: "og:description", content: "DEMU ရထားခရီးစဉ်၊ အချိန်နှင့် လက်မှတ်ခ။" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemuPage,
});

function DemuPage() {
  const online = useOnline();
  const { data, loading, refresh } = useCached<AppBundle>("app-bundle", fetchAppBundle);
  const title = useSectionLabel("demu", "DEMU ရထားခရီးစဥ်");
  return (
    <SubPage
      title={title}
      icon={<TrainFront className="size-5 shrink-0" />}
      actions={
        <Button variant="ghost" size="icon" aria-label="DEMU အသစ်ရယူရန်" disabled={loading} onClick={() => void refresh()}>
          <RefreshCw className={loading ? "animate-spin" : ""} />
        </Button>
      }
    >
      {!online && data ? (
        <p className="rounded-xl bg-sun/25 p-3 text-xs text-sun-foreground">
          အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားသော ခရီးစဉ်များကို ပြသနေပါသည်။
        </p>
      ) : null}
      {!data && loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">ရယူနေသည်…</p>
      ) : (
        <DemuSection rows={data?.demu ?? []} />
      )}
    </SubPage>
  );
}
