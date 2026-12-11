import { createFileRoute } from "@tanstack/react-router";
import { LawSectionsPage } from "@/components/app/LawSectionsPage";

export const Route = createFileRoute("/law-sections")({
  ssr: false,
  component: LawSectionsPage,
});
