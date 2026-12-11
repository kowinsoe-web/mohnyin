import { ArrowLeft, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGoHome } from "@/lib/native-back";
import { useOnline } from "@/lib/offline";

/**
 * Header for pages opened from the home page: the back arrow always returns
 * home, and the wifi mark tells the user whether the copy on their phone is
 * the live one or a saved one.
 */
export function SubpageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const goHome = useGoHome();
  const online = useOnline();
  return (
    <header className="surface-header sticky top-0 z-20 shadow-card">
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 text-primary-foreground">
        <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
          <ArrowLeft />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="min-w-0 break-words text-lg font-bold leading-relaxed">{title}</h1>
          {subtitle ? (
            <p className="min-w-0 break-words text-xs leading-relaxed text-primary-foreground/80">{subtitle}</p>
          ) : null}
        </div>
        {online ? (
          <Wifi className="size-4" aria-label="Online" />
        ) : (
          <WifiOff className="size-4" aria-label="Offline" />
        )}
      </div>
    </header>
  );
}
