import { createFileRoute } from "@tanstack/react-router";
import { DriverLedgerPage } from "@/components/app/DriverLedgerPage";

export const Route = createFileRoute("/driver-ledger")({
  ssr: false,
  component: DriverLedgerPage,
});
