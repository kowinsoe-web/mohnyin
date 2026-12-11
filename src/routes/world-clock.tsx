import { createFileRoute } from "@tanstack/react-router";
import { WorldClockPage } from "@/components/app/WorldClockPage";

export const Route = createFileRoute("/world-clock")({
  ssr: false,
  component: WorldClockPage,
});
