import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { markSplashPlayed } from "@/components/app/Splash";

/** Leaves a sub page (Shopping, Public Voice…) back to the home page without a new history entry. */
export function useGoHome() {
  const router = useRouter();
  return () => {
    if (router.history.canGoBack()) router.history.back();
    else void router.navigate({ to: "/", replace: true });
  };
}

/**
 * Android phone back button: from any sub page go to the home page
 * (never close the app and replay the opening screen); from home, close the app.
 * Does nothing in a normal web browser.
 */
export function useNativeBackButton() {
  const router = useRouter();
  useEffect(() => {
    if (router.state.location.pathname !== "/") markSplashPlayed();
  }, [router]);
  useEffect(() => {
    let remove: (() => void) | undefined;
    let cancelled = false;
    void (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import("@capacitor/app");
      const handle = await App.addListener("backButton", ({ canGoBack }) => {
        if (router.state.location.pathname !== "/") {
          if (canGoBack) router.history.back();
          else void router.navigate({ to: "/", replace: true });
        } else {
          void App.exitApp();
        }
      });
      if (cancelled) void handle.remove();
      else remove = () => void handle.remove();
    })().catch(() => undefined);
    return () => {
      cancelled = true;
      remove?.();
    };
  }, [router]);
}
