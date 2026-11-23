import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, CheckCircle2, Circle, Clock3, ShieldCheck, X } from "lucide-react";
import { InitialsAvatar } from "@/components/app/initials-avatar";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { evaluationOf, internshipWeek, isInsideGeofence, participantChecklist, participantJourney, participantPhase } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { useDB } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/_hrd/peserta_/$id")({
  head: () => ({ meta: [
    { title: "Detail Peserta — e-Prakerin PT Petrokimia Gresik" },
    { name: "description", content: "Profil, kelengkapan K3, dokumen, aktivitas, dan riwayat proses magang peserta." },
    { property: "og:title", content: "Detail Peserta — e-Prakerin PT Petrokimia Gresik" },
    { property: "og:description", content: "Profil dan riwayat proses magang peserta PT Petrokimia Gresik." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ParticipantDetail,
});

function ParticipantDetail() {
  const { id } = Route.useParams();
  const db = useDB();
  const a = db.applicants.find((item) => item.id === id);
  const back = <Button variant="ghost" asChild className="w-fit px-0 text-brand"><Link to="/peserta"><ArrowLeft /> Kembali ke Peserta Magang</Link></Button>;
  if (!a) return <>{back}<PageHeader title="Peserta tidak ditemukan" description="Data peserta tidak tersedia." /></>;
  const now = new Date();
  const attendance = db.attendance.filter((item) => item.applicantId === id).sort((x, y) => `${y.date} ${y.checkIn}`.localeCompare(`${x.date} ${x.checkIn}`))[0];
  const log = db.logbooks.filter((item) => item.applicantId === id).sort((x, y) => y.date.localeCompare(x.date))[0];
  const evaluation = evaluationOf(db, id);
  const phase = participantPhase(a, now);
  const steps = participantJourney(db, a, now);
  return <>
    {back}
    <PageHeader title="Detail Peserta" description="Profil, kelengkapan keselamatan kerja, dokumen, dan aktivitas peserta" />
    <section className="surface flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4">
        <InitialsAvatar name={a.name} className="size-16 rounded-xl text-xl" />
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold">{a.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">NIM {a.nim} · {a.institution}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-primary-soft px-3 py-1 text-success">{phase === "Berjalan" ? "Aktif" : phase}</span>
            <span className={cn("flex items-center gap-1 rounded-full px-3 py-1", a.safetyInduction === "Lulus" ? "bg-primary-soft text-success" : "bg-gold-soft text-gold-foreground")}><ShieldCheck className="size-3.5" />Safety Induction {a.safetyInduction === "Lulus" ? "selesai" : "belum selesai"}</span>
          </div>
        </div>
      </div>
      <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:min-w-72"><div><dt className="text-muted-foreground">Program</dt><dd className="mt-1 font-bold">{a.program}</dd></div><div><dt className="text-muted-foreground">Unit Penempatan</dt><dd className="mt-1 font-bold">{a.unit ?? "Belum ditempatkan"}</dd></div></dl>
    </section>
    {a.program === "Penelitian / Skripsi" && <section className="border-y py-5"><h2 className="font-bold">Judul Topik Penelitian</h2><p className="mt-2 text-sm">{a.researchTopic || "Belum diisi"}</p></section>}
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="surface p-6"><h2 className="mb-5 text-lg font-bold">Checklist K3 &amp; Dokumen</h2><ul className="space-y-4">
        {participantChecklist(a, now).map((item) => <li key={item.label} className="flex items-start gap-3 text-sm">
          {item.state === "done" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <Clock3 className="mt-0.5 size-4 shrink-0 text-gold-foreground" />}
          <span className="flex-1">{item.label}</span><span className={cn("max-w-36 text-right text-xs font-semibold", item.state === "done" ? "text-success" : "text-gold-foreground")}>{item.status}</span>
        </li>)}
      </ul></section>
      <section className="surface p-6"><h2 className="mb-2 text-lg font-bold">Ringkasan Aktivitas</h2><dl className="divide-y text-sm">
        <div className="py-4"><dt className="font-semibold">Presensi terakhir</dt><dd className="mt-2 text-muted-foreground">{attendance ? `${formatDate(attendance.date)} · ${attendance.checkIn} WIB` : "Belum ada presensi"}</dd>{attendance && <dd className={cn("mt-1 font-semibold", isInsideGeofence(attendance.distanceM) ? "text-success" : "text-danger")}>{isInsideGeofence(attendance.distanceM) ? "Hadir di area kerja" : "Di luar area kerja"}</dd>}</div>
        <div className="py-4"><dt className="font-semibold">Logbook terakhir</dt><dd className="mt-2 text-muted-foreground">{log ? formatDate(log.date) : "Belum ada logbook"}</dd>{log && <dd className="mt-1">{log.status === "Menunggu" ? "Menunggu review pembimbing" : log.status === "Revisi" ? "Perlu revisi" : "Disetujui pembimbing"}</dd>}</div>
        <div className="pt-4"><dt className="font-semibold">Evaluasi pembimbing</dt><dd className="mt-2 text-muted-foreground">{internshipWeek(a, now) > 0 ? `Minggu ke-${internshipWeek(a, now)}` : "Magang belum dimulai"}</dd><dd className="mt-1 font-semibold">{evaluation ? `Nilai sementara: ${evaluation.average} / 100 · ${evaluation.predikat}` : "Belum dinilai pembimbing"}</dd></div>
      </dl></section>
    </div>
    <section className="surface p-6"><h2 className="mb-6 text-lg font-bold">Riwayat Proses Magang</h2><ol className="grid gap-6 sm:grid-cols-3 xl:grid-cols-6">
      {steps.map((step, i) => <li key={step.label} className="relative flex flex-col items-center text-center text-xs">
        <div className={cn("relative z-10 mb-3 flex size-9 items-center justify-center rounded-full border-2", step.state === "done" ? "border-success bg-success text-primary-foreground" : step.state === "active" ? "border-gold bg-gold-soft text-gold-foreground" : step.state === "rejected" ? "border-danger text-danger" : "border-border bg-card text-muted-foreground")}>
          {step.state === "done" ? <Check className="size-4" /> : step.state === "rejected" ? <X className="size-4" /> : step.state === "active" ? <Circle className="size-3 fill-current" /> : i + 1}
        </div>
        {i < steps.length - 1 && <div className="absolute top-4 left-1/2 hidden h-px w-full bg-border xl:block" />}
        <p className="font-bold">{step.label}</p><p className="mt-2 text-muted-foreground">{formatDate(step.date)}</p><span className={cn("mt-3 rounded-full px-2.5 py-1 font-semibold", step.state === "done" ? "bg-primary-soft text-success" : step.state === "active" ? "bg-gold-soft text-gold-foreground" : step.state === "rejected" ? "bg-danger-soft text-danger" : "bg-muted text-muted-foreground")}>{step.state === "done" ? "Selesai" : step.state === "active" ? "Aktif" : step.state === "rejected" ? "Ditolak" : "Mendatang"}</span>
      </li>)}
    </ol></section>
  </>;
}