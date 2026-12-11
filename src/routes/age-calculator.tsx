import { createFileRoute } from "@tanstack/react-router";
import { AgeCalculatorPage } from "@/components/app/AgeCalculatorPage";

export const Route = createFileRoute("/age-calculator")({
  ssr: false,
  component: AgeCalculatorPage,
});
