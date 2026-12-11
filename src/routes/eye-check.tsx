import { createFileRoute } from "@tanstack/react-router";
import { EyeCheckPage } from "@/components/app/EyeCheckPage";

export const Route = createFileRoute("/eye-check")({
  ssr: false,
  component: EyeCheckPage,
});
