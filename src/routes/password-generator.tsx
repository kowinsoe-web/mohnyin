import { createFileRoute } from "@tanstack/react-router";
import { PasswordGeneratorPage } from "@/components/app/PasswordGeneratorPage";

export const Route = createFileRoute("/password-generator")({
  ssr: false,
  component: PasswordGeneratorPage,
});
