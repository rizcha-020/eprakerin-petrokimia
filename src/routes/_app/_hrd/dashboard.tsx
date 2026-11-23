import { EarlyWarning } from "@/components/app/early-warning";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, Clock, Plus, UserCheck, Users } from "lucide-react";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltipBox, TooltipRow } from "@/components/app/chart-tooltip";
import { InitialsAvatar } from "@/components/app/initials-avatar";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { hrdStats, monthlyRegistrations } from "@/lib/domain";
import { formatDate, formatToday } from "@/lib/format";
import { useDB } from "@/lib/store";
import { PROGRAMS, type ApplicantStatus } from "@/lib/types";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/_hrd/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard HRD — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Ringkasan pendaftaran, seleksi, dan sertifikat program magang." },
      { property: "og:title", content: "Dashboard HRD — e-Prakerin" },
      { property: "og:description", content: "Ringkasan pendaftaran, seleksi, dan sertifikat program magang." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HrdDashboard,
});

const STATUS_ROWS: { status: ApplicantStatus; color: string; bar: string }[] = [
  { status: "Diterima", color: "var(--success)", bar: "bg-success" },
  { status: "Dalam Review", color: "var(--info)", bar: "bg-info" },
  { status: "Menunggu", color: "var(--gold)", bar: "bg-gold" },
  { status: "Ditolak", color: "var(--danger)", bar: "bg-danger" },
];

const PROGRAM_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function HrdDashboard() {
  const db = useDB();
  const user = useCurrentUser();
  const now = new Date();
  const stats = hrdStats(db, now);
  const monthly = useMemo(() => monthlyRegistrations(db.applicants, new Date(), 6), [db.applicants]);
  const recent = useMemo(
    () => [...db.applicants].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).slice(0, 6),
    [db.applicants],
  );
  const programs = useMemo(
    () =>
      PROGRAMS.map((p) => ({ name: p, value: db.applicants.filter((a) => a.program === p).length })).filter(
        (p) => p.value > 0,
      ),
    [db.applicants],
  );

  return (
    <>
      <section className="animate-rise relative overflow-hidden rounded-2xl bg-gradient-welcome p-6 text-brand-foreground shadow-elevated sm:p-8">
        <div className="dot-grid absolute inset-0 opacity-40" />
        <div className="absolute -top-16 -right-10 size-56 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-brand-foreground/75">{formatToday(now)}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Selamat datang, {user.name} 👋
            </h1>
            <p className="mt-1 max-w-xl text-sm text-brand-foreground/80">
              Ada <b className="text-gold">{stats.waiting} pengajuan</b> menunggu verifikasi dan{" "}
              <b className="text-gold">{stats.pendingCertificates} sertifikat</b> siap diterbitkan.
            </p>
          </div>
          <Button variant="gold" size="lg" asChild>
            <Link to="/pendaftaran" search={{ tambah: true }}>
              <Plus /> Tambah Pendaftaran
            </Link>
          </Button>
        </div>
      </section>

      <EarlyWarning />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pendaftar"
          value={stats.total}
          icon={Users}
          tone="primary"
          trend={{ value: stats.trendPct, label: `${stats.thisMonth} pendaftar bulan ini` }}
        />
        <StatCard
          label="Menunggu Verifikasi"
          value={stats.waiting}
          icon={Clock}
          tone="gold"
          hint={`${stats.newWaiting} baru · ${stats.inReview} dalam review`}
          delay={60}
        />
        <StatCard
          label="Peserta Aktif"
          value={stats.active}
          icon={UserCheck}
          tone="brand"
          hint={`${stats.running} sedang menjalani magang`}
          delay={120}
        />
        <StatCard
          label="Sertifikat Terbit"
          value={stats.certificates}
          icon={Award}
          tone="info"
          hint={`${stats.pendingCertificates} menunggu diterbitkan`}
          delay={180}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface animate-rise p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold">Aktivitas Pendaftaran</h2>
              <p className="text-xs text-muted-foreground">Jumlah pengajuan masuk 6 bulan terakhir</p>
            </div>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-success">
              6 bulan terakhir
            </span>
          </div>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 24, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                <Tooltip
                  cursor={{ fill: "var(--muted)", radius: 8 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]!.payload as (typeof monthly)[number];
                    return (
                      <ChartTooltipBox title={d.label}>
                        <TooltipRow color="var(--chart-1)" label="Total pengajuan" value={d.count} />
                        <TooltipRow color="var(--success)" label="Diterima" value={d.accepted} />
                        <TooltipRow color="var(--gold)" label="Belum/ditolak" value={d.count - d.accepted} />
                      </ChartTooltipBox>
                    );
                  }}
                />
                <Bar dataKey="count" radius={[10, 10, 4, 4]} maxBarSize={56} animationDuration={900}>
                  {monthly.map((m) => (
                    <Cell key={m.key} fill={m.isCurrent ? "var(--chart-1)" : "var(--chart-soft)"} />
                  ))}
                  <LabelList dataKey="count" position="top" fontSize={12} fontWeight={700} fill="var(--foreground)" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface animate-rise p-5 sm:p-6">
          <h2 className="font-bold">Status Seleksi</h2>
          <p className="text-xs text-muted-foreground">Distribusi {stats.total} pengajuan peserta</p>
          <div className="mt-6 space-y-5">
            {STATUS_ROWS.map((r) => {
              const count = stats.counts[r.status];
              const pct = stats.total ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div key={r.status}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="size-2.5 rounded-full" style={{ background: r.color }} />
                      {r.status}
                    </span>
                    <span className="font-bold tabular-nums">
                      {count} <span className="text-xs font-medium text-muted-foreground">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${r.bar} transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t pt-4 text-center">
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xl font-extrabold">{stats.noSafety}</p>
              <p className="text-[11px] text-muted-foreground">Belum Safety Induction</p>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xl font-extrabold">{stats.pendingLogbooks}</p>
              <p className="text-[11px] text-muted-foreground">Logbook menunggu mentor</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface animate-rise overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between p-5 sm:px-6">
            <div>
              <h2 className="font-bold">Pendaftaran Terbaru</h2>
              <p className="text-xs text-muted-foreground">Pengajuan yang membutuhkan tindak lanjut</p>
            </div>
            <Button variant="soft" size="sm" asChild>
              <Link to="/pendaftaran">
                Lihat semua <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-6 py-3">Nama Peserta</th>
                  <th className="px-3 py-3">Asal Instansi</th>
                  <th className="px-3 py-3">Program</th>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((a) => (
                  <tr key={a.id} className="border-t transition-colors hover:bg-muted/40">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <InitialsAvatar name={a.name} />
                        <div>
                          <p className="font-semibold">{a.name}</p>
                          <p className="text-xs text-muted-foreground">{a.nim}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{a.institution}</td>
                    <td className="px-3 py-3">{a.program}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDate(a.appliedAt)}</td>
                    <td className="px-6 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface animate-rise p-5 sm:p-6">
          <h2 className="font-bold">Sebaran Program</h2>
          <p className="text-xs text-muted-foreground">Berdasarkan seluruh pendaftar</p>
          <div className="relative mt-2 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={programs}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="none"
                  animationDuration={900}
                >
                  {programs.map((p) => (
                    <Cell key={p.name} fill={PROGRAM_COLORS[PROGRAMS.indexOf(p.name)]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0]!;
                    const pct = Math.round(((p.value as number) / stats.total) * 100);
                    return (
                      <ChartTooltipBox title={String(p.name)}>
                        <TooltipRow color={String(p.payload.fill)} label="Pendaftar" value={`${p.value} (${pct}%)`} />
                      </ChartTooltipBox>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold">{stats.total}</span>
              <span className="text-[11px] text-muted-foreground">pendaftar</span>
            </div>
          </div>
          <ul className="mt-2 space-y-2 text-sm">
            {programs.map((p) => (
              <li key={p.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: PROGRAM_COLORS[PROGRAMS.indexOf(p.name)] }} />
                  {p.name}
                </span>
                <span className="font-bold tabular-nums">{p.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
