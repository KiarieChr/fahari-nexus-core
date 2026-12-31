import { createFileRoute } from "@tanstack/react-router";
import { CasualsScheduleWorkspace } from "@/components/hr/CasualsScheduleWorkspace";

export const Route = createFileRoute("/hr/casuals")({
  head: () => ({
    meta: [{ title: "Casuals Payroll & Bulk B2C Schedule — Fahari Nexus" }],
  }),
  component: CasualsScheduleWorkspace,
});
