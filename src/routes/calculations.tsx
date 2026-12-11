import { createFileRoute } from "@tanstack/react-router";
import { DailyExpensePage } from "@/components/app/DailyExpensePage";

export const Route = createFileRoute("/calculations")({
  ssr: false,
  component: DailyExpensePage,
});
