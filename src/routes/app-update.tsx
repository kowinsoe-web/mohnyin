import { createFileRoute } from "@tanstack/react-router";
import { AppUpdatePage } from "@/components/app/AppUpdatePage";

export const Route = createFileRoute("/app-update")({
  ssr: false,
  component: AppUpdatePage,
});
