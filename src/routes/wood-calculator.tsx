import { createFileRoute } from "@tanstack/react-router";
import { WoodCalculatorPage } from "@/components/app/WoodCalculatorPage";

export const Route = createFileRoute("/wood-calculator")({
  ssr: false,
  component: WoodCalculatorPage,
});
