import { createFileRoute } from "@tanstack/react-router";
import { ElectricityCalculatorPage } from "@/components/app/ElectricityCalculatorPage";

export const Route = createFileRoute("/electricity-calculator")({
  ssr: false,
  component: ElectricityCalculatorPage,
});
