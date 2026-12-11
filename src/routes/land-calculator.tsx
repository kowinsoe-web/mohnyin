import { createFileRoute } from "@tanstack/react-router";
import { LandCalculatorPage } from "@/components/app/LandCalculatorPage";

export const Route = createFileRoute("/land-calculator")({
  ssr: false,
  component: LandCalculatorPage,
});
