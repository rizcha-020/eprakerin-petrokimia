import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Award,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  MapPin,
  NotebookPen,
  RotateCcw,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/lib/auth";
import { mentorLogbooks } from "@/lib/domain";
import { formatToday } from "@/lib/format";
import { resetDB, useDB } from "@/lib/store";
import type { DB, Employee } from "@/lib/types";

import { BrandLogo, BrandMark } from "./brand-logo";
import { InitialsAvatar } from "./initials-avatar";

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  badge?: (db: DB, user: Employee) => number;
}

const HRD_NAV: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  {
    title: "Pendaftaran",
    url: "/pendaftaran",
    icon: FileText,
    badge: (db) => db.applicants.filter((a) => a.status === "Menunggu").length,
  },
  { title: "Peserta Magang", url: "/peserta", icon: Users },
  { title: "Presensi GPS", url: "/presensi", icon: MapPin },
  { title: "Logbook Harian", url: "/logbook", icon: NotebookPen },
  { title: "Penilaian", url: "/penilaian", icon: ClipboardCheck },
  { title: "Dokumen & Sertifikat", url: "/sertifikat", icon: Award },
];

const MENTOR_NAV: NavItem[] = [
  { title: "Dashboard Mentor", url: "/mentor", icon: LayoutDashboard },
  { title: "Peserta Bimbingan", url: "/mentor/bimbingan", icon: Users },
  {
    title: "Review Logbook",
    url: "/mentor/logbook",
    icon: NotebookPen,
    badge: (db, u) => mentorLogbooks(db, u.id).filter((l) => l.status === "Menunggu").length,
  },
  { title: "Presensi & Perizinan", url: "/mentor/presensi", icon: MapPin },
  { title: "Evaluasi Peserta", url: "/mentor/evaluasi", icon: Star },
  { title: "Dokumen Peserta", url: "/mentor/dokumen", icon: FolderOpen },
];

function AppSidebar({ user }: { user: Employee }) {
  const db = useDB();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = user.role === "hrd" ? HRD_NAV : MENTOR_NAV;

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="px-3 pt-5 pb-3">
        {collapsed ? (
          <BrandMark className="mx-auto" />
        ) : (
          <div className="space-y-3">
            <BrandLogo className="justify-start shadow-card" />
            <div className="flex items-center justify-between rounded-lg bg-sidebar-accent px-3 py-1.5">
              <span className="text-[11px] font-bold tracking-[0.18em] text-sidebar-primary">
                e-PRAKERIN
              </span>
              <span className="text-[10px] font-medium text-sidebar-foreground/70">
                {user.role === "hrd" ? "HRD Workspace" : "Mentor Workspace"}
              </span>
            </div>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-bold tracking-[0.16em] text-sidebar-foreground/55 uppercase">
            {user.role === "hrd" ? "Menu Utama" : "Menu Mentor"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => {
                const active =
                  item.url === "/mentor" ? pathname === "/mentor" : pathname.startsWith(item.url);
                const count = item.badge?.(db, user) ?? 0;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.title}
                      className="h-10 px-3 text-sidebar-foreground/85"
                    >
                      <Link to={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                    {count > 0 && (
                      <SidebarMenuBadge className="top-2.5 rounded-full bg-sidebar-primary text-sidebar-primary-foreground">
                        {count}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3">
          <InitialsAvatar name={user.name} className="bg-sidebar-primary text-sidebar-primary-foreground ring-sidebar-border" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{user.name}</p>
              <p className="truncate text-xs text-sidebar-foreground/65">
                {user.roleLabel} · {user.unit}
              </p>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function Topbar({ user }: { user: Employee }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = user.role === "hrd" ? HRD_NAV : MENTOR_NAV;
  const current =
    items.find((i) => (i.url === "/mentor" ? pathname === "/mentor" : pathname.startsWith(i.url))) ??
    items[0]!;

  const logout = async () => {
    await signOut();
    navigate({ to: "/", replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/85 px-4 backdrop-blur-md sm:px-6">
      <SidebarTrigger className="-ml-1" />
      <div className="h-6 w-px bg-border" />
      <nav className="min-w-0 text-sm">
        <span className="text-muted-foreground">
          {user.role === "hrd" ? "HRD Workspace" : "Mentor Workspace"}
        </span>
        <span className="mx-2 text-muted-foreground/50">/</span>
        <span className="font-semibold">{current.title}</span>
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground md:flex">
          <CalendarDays className="size-3.5" />
          {formatToday()}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 shadow-card transition hover:border-primary/40">
            <InitialsAvatar name={user.name} className="size-8" />
            <div className="hidden text-left sm:block">
              <p className="text-xs leading-tight font-bold">{user.name}</p>
              <p className="text-[11px] leading-tight text-muted-foreground">{user.roleLabel}</p>
            </div>
            <ChevronDown className="size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              <p className="font-semibold">{user.name}</p>
              <p className="text-xs font-normal text-muted-foreground">
                ID {user.id} · {user.unit}
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {user.role === "hrd" && <DropdownMenuItem
              onClick={() => {
                toast.promise(resetDB(), {
                  loading: "Mengembalikan data demo...",
                  success: "Data demo dikembalikan ke kondisi awal",
                  error: (e: Error) => `Reset gagal: ${e.message}`,
                });
              }}
            >
              <RotateCcw /> Reset data demo
            </DropdownMenuItem>}
            <DropdownMenuItem onClick={logout} className="text-danger focus:text-danger">
              <LogOut /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export function AppShell({ user, children }: { user: Employee; children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar user={user} />
        <SidebarInset className="min-w-0 bg-background">
          <Topbar user={user} />
          <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
