import { createFileRoute } from "@tanstack/react-router";
import { Building2, CalendarRange, Mail, Phone } from "lucide-react";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader, ProgressBar } from "@/components/app/page-header";
import { PredikatBadge, SafetyBadge } from "@/components/app/status-badge";
import { Badge } from "@/components/ui/badge";
import { evaluationOf, internshipProgress, mentorParticipants, participantPhase } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { useDB } from "@/lib/store";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/mentor/bimbingan")({
  head: () => ({
    meta: [
      { title: "Peserta Bimbingan — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Daftar peserta magang yang dibimbing mentor lapangan." },
      { property: "og:title", content: "Peserta Bimbingan — e-Prakerin" },
      { property: "og:description", content: "Daftar peserta magang yang dibimbing mentor lapangan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BimbinganPage,
});

function BimbinganPage() {
  const db = useDB();
  const user = useCurrentUser();
  const mine = mentorParticipants(db, user.id);

  return (
    <>
      <PageHeader title="Peserta Bimbingan" description={`${mine.length} peserta ditugaskan HRD kepada Anda (${user.id}).`} />
      {mine.length === 0 ? (
        <div className="surface"><EmptyState title="Belum ada peserta bimbingan" description="HRD akan menugaskan peserta saat proses penerimaan." /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mine.map((a, i) => {
            const logs = db.logbooks.filter((l) => l.applicantId === a.id);
            const ev = evaluationOf(db, a.id);
            const phase = participantPhase(a);
            return (
              <div key={a.id} className="surface surface-lift animate-rise flex flex-col p-5" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-start gap-3">
                  <InitialsAvatar name={a.name} className="size-11 text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.nim} · {a.major}</p>
                  </div>
                  <Badge variant={phase === "Berjalan" ? "success" : phase === "Selesai" || phase === "Selesai (Alumni)" ? "neutral" : "info"}>{phase}</Badge>
                </div>
                <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2"><Building2 className="size-3.5 text-success" /> {a.institution} · {a.program}</p>
                  <p className="flex items-center gap-2"><CalendarRange className="size-3.5 text-success" /> {formatDate(a.startDate)} – {formatDate(a.endDate)} · Unit {a.unit}</p>
                  <p className="flex items-center gap-2"><Mail className="size-3.5 text-success" /> {a.email}</p>
                  <p className="flex items-center gap-2"><Phone className="size-3.5 text-success" /> {a.phone}</p>
                </div>
                <div className="mt-4">
                  <p className="mb-1 text-[11px] font-semibold text-muted-foreground uppercase">Progres Magang</p>
                  <ProgressBar value={internshipProgress(a)} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-muted p-2">
                    <p className="font-extrabold">{logs.length}</p>
                    <p className="text-[10px] text-muted-foreground">Logbook</p>
                  </div>
                  <div className="rounded-lg bg-gold-soft p-2">
                    <p className="font-extrabold text-warning">{logs.filter((l) => l.status === "Menunggu").length}</p>
                    <p className="text-[10px] text-muted-foreground">Menunggu</p>
                  </div>
                  <div className="rounded-lg bg-success-soft p-2">
                    <p className="font-extrabold text-success">{logs.filter((l) => l.status === "Disetujui").length}</p>
                    <p className="text-[10px] text-muted-foreground">Disetujui</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                  <SafetyBadge value={a.safetyInduction} />
                  {ev ? <PredikatBadge predikat={ev.predikat} /> : <Badge variant="neutral">Belum dievaluasi</Badge>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
