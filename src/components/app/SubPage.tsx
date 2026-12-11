import type { ReactNode } from "react";
import { ArrowLeft, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGoHome } from "@/lib/native-back";
import { readCache, useOnline } from "@/lib/offline";
import type { AppBundle } from "@/lib/data";

/** Heading text Admin saved for a home section (offline: last saved copy). */
export function useSectionLabel(key: string, fallback: string) {
  const sections = readCache<AppBundle>("app-bundle")?.sections ?? [];
  return sections.find((s) => s.key === key)?.label?.trim() || fallback;
}

/** Shared frame for pages opened from the home page: back arrow always returns home. */
export function SubPage({ title, icon, actions, children }: { title: string; icon?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const goHome = useGoHome();
  const online = useOnline();
  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-20 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3 text-primary-foreground">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft />
          </Button>
          {icon}
          <h1 className="min-w-0 flex-1 break-words text-lg font-bold leading-relaxed">{title}</h1>
          {actions}
          {online ? <Wifi className="size-4" aria-label="Online" /> : <WifiOff className="size-4" aria-label="Offline" />}
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {children}
        <Button variant="outline" className="min-h-11 w-full" onClick={goHome}>
          <ArrowLeft className="size-4" /> ပင်မစာမျက်နှာသို့ ပြန်သွားရန်
        </Button>
      </main>
    </div>
  );
}
