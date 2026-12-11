import { createFileRoute } from "@tanstack/react-router";
import { TripCalculatorPage } from "@/components/app/TripCalculatorPage";

export const Route = createFileRoute("/trip-calculator")({
  ssr: false,
  component: TripCalculatorPage,
});
