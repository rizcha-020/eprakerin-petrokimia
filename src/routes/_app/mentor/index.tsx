import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, ClipboardCheck, NotebookPen, PlayCircle, ShieldAlert, Star, Users } from "lucide-react";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { LogbookBadge } from "@/components/app/status-badge";
import { earlyWarnings, mentorLogbooks, mentorParticipants, mentorStats } from "@/lib/domain";
import { formatToday, relativeTime } from "@/lib/format";
import { useDB } from "@/lib/store";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/mentor/")({
  head: () => ({
    meta: [
      { title: "Dashboard Mentor — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Ringkasan peserta bimbingan dan aktivitas yang perlu ditindaklanjuti mentor." },
      { property: "og:title", content: "Dashboard Mentor — e-Prakerin" },
      { property: "og:description", content: "Ringkasan peserta bimbingan dan aktivitas yang perlu ditindaklanjuti mentor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MentorDashboard,
});

function MentorDashboard() {
  const db = useDB();
  const user = useCurrentUser();
  const stats = mentorStats(db, user.id);
  const mine = mentorParticipants(db, user.id);
  const warnings = earlyWarnings(db, user.id);
  const byId = new Map(mine.map((a) => [a.id, a]));

  const activity = [
    ...mentorLogbooks(db, user.id).map((l) => ({
      id: l.id,
      name: byId.get(l.applicantId)?.name ?? "",
      text: `Mengirim logbook: ${l.title}`,
      at: l.submittedAt,
      badge: <LogbookBadge status={l.status} />,
    })),
    ...db.evaluations
      .filter((e) => byId.has(e.applicantId))
      .map((e) => ({
        id: `ev-${e.applicantId}`,
        name: byId.get(e.applicantId)!.name,
        text: `Evaluasi akhir disimpan · nilai ${e.average.toFixed(1)} (${e.predikat})`,
        at: e.evaluatedAt,
        badge: null,
      })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  const attention = [
    { show: stats.pendingLogbooks > 0, icon: NotebookPen, text: `${stats.pendingLogbooks} logbook menunggu review`, to: "/mentor/logbook" as const },
    { show: stats.noSafety > 0, icon: ShieldAlert, text: `${stats.noSafety} peserta belum lulus Safety Induction K3`, to: "/mentor/bimbingan" as const },
    { show: stats.notEvaluated > 0, icon: Star, text: `${stats.notEvaluated} evaluasi akhir belum diselesaikan`, to: "/mentor/evaluasi" as const },
    { show: stats.endingSoonNotEvaluated > 0, icon: AlertTriangle, text: `${stats.endingSoonNotEvaluated} peserta segera selesai (≤ 21 hari) tanpa nilai`, to: "/mentor/evaluasi" as const },
  ].filter((x) => x.show);

  return (
    <>
      <div className="animate-rise">
        <p className="text-sm text-muted-foreground">{formatToday()}</p>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[1.7rem]">Dashboard Mentor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Halo {user.name} — ringkasan peserta bimbingan Unit {user.unit} dan aktivitas yang membutuhkan tindak lanjut.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Peserta Bimbingan" value={stats.participants} icon={Users} tone="brand" hint="Ditugaskan oleh HRD" />
        <StatCard label="Logbook Menunggu" value={stats.pendingLogbooks} icon={NotebookPen} tone="gold" hint="Perlu direview" delay={60} />
        <StatCard label="Evaluasi Selesai" value={stats.evaluated} icon={ClipboardCheck} tone="info" hint="Penilaian terkirim" delay={120} />
        <StatCard label="Magang Berjalan" value={stats.running} icon={PlayCircle} tone="primary" hint="Peserta sedang aktif" delay={180} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface animate-rise lg:col-span-2">
          <div className="flex items-center justify-between p-5">
            <div>
              <h2 className="font-bold">Aktivitas Terbaru</h2>
              <p className="text-xs text-muted-foreground">Kiriman terbaru dari peserta bimbingan</p>
            </div>
          </div>
          {activity.length === 0 ? (
            <EmptyState title="Belum ada aktivitas" />
          ) : (
            <ul className="px-5 pb-3">
              {activity.map((x) => (
                <li key={x.id} className="flex items-center gap-3 border-t py-3.5 first:border-t-0">
                  <InitialsAvatar name={x.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{x.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{x.text}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-[11px] text-muted-foreground">{relativeTime(x.at)}</span>
                    {x.badge}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="animate-rise rounded-[var(--radius)] border border-primary/20 bg-primary-soft p-5 shadow-card">
          <h2 className="font-bold text-brand">Perlu Perhatian</h2>
          <p className="text-xs text-muted-foreground">Dihitung otomatis dari data bimbingan</p>
          {warnings.length > 0 && (
            <ul className="mt-4 space-y-2">
              {warnings.map((w) => (
                <li key={w.applicantId} className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
                  <p className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="size-4 shrink-0" />
                    {w.name}
                  </p>
                  <p className="mt-0.5 text-xs">{w.reasons.join(" · ")}</p>
                </li>
              ))}
            </ul>
          )}
          {attention.length === 0 && warnings.length === 0 ? (
            <p className="mt-6 text-sm font-semibold text-success">✓ Semua tugas bimbingan sudah ditindaklanjuti.</p>
          ) : attention.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {attention.map((x) => (
                <li key={x.text}>
                  <Link
                    to={x.to}
                    className="group flex items-center gap-3 rounded-xl bg-card p-3 text-sm shadow-card transition hover:-translate-y-px hover:shadow-card-hover"
                  >
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-warning">
                      <x.icon className="size-4" />
                    </div>
                    <span className="flex-1 font-medium">{x.text}</span>
                    <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-success" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </>
  );
}
