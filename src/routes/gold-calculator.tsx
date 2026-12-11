import { createFileRoute } from "@tanstack/react-router";
import { GoldCalculatorPage } from "@/components/app/GoldCalculatorPage";

export const Route = createFileRoute("/gold-calculator")({
  ssr: false,
  component: GoldCalculatorPage,
});
