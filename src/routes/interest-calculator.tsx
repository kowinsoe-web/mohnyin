import { createFileRoute } from "@tanstack/react-router";
import { InterestCalculatorPage } from "@/components/app/InterestCalculatorPage";

export const Route = createFileRoute("/interest-calculator")({
  ssr: false,
  component: InterestCalculatorPage,
});
