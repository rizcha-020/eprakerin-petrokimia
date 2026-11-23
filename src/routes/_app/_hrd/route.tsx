import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/_hrd")({
  beforeLoad: ({ context }) => {
    if (context.user.role !== "hrd") throw redirect({ to: "/mentor" });
  },
  component: () => <Outlet />,
});
