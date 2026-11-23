import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app/app-shell";
import { getSessionEmployee } from "@/lib/auth";
import { ensureLoaded } from "@/lib/store";

// Sesi tersimpan di browser, jadi area internal dirender di sisi klien saja.
export const Route = createFileRoute("/_app")({
  ssr: false,
  beforeLoad: async () => {
    const user = await getSessionEmployee();
    if (!user) throw redirect({ to: "/" });
    return { user };
  },
  loader: () => ensureLoaded(),
  pendingComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
      Memuat data e-Prakerin...
    </div>
  ),
  component: AppLayout,
});

function AppLayout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell user={user}>
      <Outlet />
    </AppShell>
  );
}
