import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/mentor")({
  beforeLoad: ({ context }) => {
    if (context.user.role !== "mentor") throw redirect({ to: "/dashboard" });
  },
  component: () => <Outlet />,
});
