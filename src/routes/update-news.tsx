import { createFileRoute } from "@tanstack/react-router";
import { UpdateNewsPage } from "@/components/app/UpdateNewsPage";

export const Route = createFileRoute("/update-news")({
  ssr: false,
  component: UpdateNewsPage,
});
