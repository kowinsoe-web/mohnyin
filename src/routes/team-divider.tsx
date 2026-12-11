import { createFileRoute } from "@tanstack/react-router";
import { TeamDividerPage } from "@/components/app/TeamDividerPage";

export const Route = createFileRoute("/team-divider")({
  ssr: false,
  component: TeamDividerPage,
});
