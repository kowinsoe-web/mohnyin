import { createFileRoute } from "@tanstack/react-router";
import { BrickCalculatorPage } from "@/components/app/BrickCalculatorPage";

export const Route = createFileRoute("/brick-calculator")({
  ssr: false,
  component: BrickCalculatorPage,
});
