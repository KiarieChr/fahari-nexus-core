import { createFileRoute } from "@tanstack/react-router";
import { CasualsScheduleWorkspace } from "@/components/hr/CasualsScheduleWorkspace";

export const Route = createFileRoute("/purchases/casuals")({
  head: () => ({
    meta: [{ title: "Casuals & M-Pesa B2C Payouts — Fahari Nexus" }],
  }),
  component: CasualsScheduleWorkspace,
});
