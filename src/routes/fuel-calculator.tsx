import { createFileRoute } from "@tanstack/react-router";
import { FuelCalculatorPage } from "@/components/app/FuelCalculatorPage";

export const Route = createFileRoute("/fuel-calculator")({
  ssr: false,
  component: FuelCalculatorPage,
});
