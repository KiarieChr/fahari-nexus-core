import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/financials")({
  component: () => <Outlet />,
});
