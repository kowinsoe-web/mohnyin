import { createFileRoute } from "@tanstack/react-router";
import { LuckyDrawPage } from "@/components/app/LuckyDrawPage";

export const Route = createFileRoute("/lucky-draw")({
  ssr: false,
  component: LuckyDrawPage,
});
