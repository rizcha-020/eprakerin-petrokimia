import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Download, NotebookPen, PlayCircle, Search, ShieldAlert, UserCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader, ProgressBar } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { SafetyBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCSV } from "@/lib/csv";
import { acceptedParticipants, hrdStats, internshipProgress, participantPhase, setSafetyInduction } from "@/lib/domain";
import { mentorName } from "@/lib/employees";
import { formatDate, toISODate } from "@/lib/format";
import { updateDB, useDB } from "@/lib/store";
import { UNITS } from "@/lib/types";

export const Route = createFileRoute("/_app/_hrd/peserta")({
  head: () => ({
    meta: [
      { title: "Peserta Magang Aktif — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Pantau penempatan unit, mentor, safety induction, dan progres peserta magang." },
      { property: "og:title", content: "Peserta Magang Aktif — e-Prakerin" },
      { property: "og:description", content: "Pantau penempatan unit, mentor, safety induction, dan progres peserta magang." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PesertaPage,
});

const FLOW = ["Pendaftaran", "Safety Induction", "Penempatan", "Presensi & Logbook", "Penilaian", "E-Sertifikat"];

function PesertaPage() {
  const db = useDB();
  const [query, setQuery] = useState("");
  const [unit, setUnit] = useState("all");
  const now = new Date();
  const stats = hrdStats(db, now);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return acceptedParticipants(db)
      .filter((a) => unit === "all" || a.unit === unit)
      .filter((a) => !q || a.name.toLowerCase().includes(q) || a.institution.toLowerCase().includes(q) || a.nim.includes(q))
      .sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""));
  }, [db, query, unit]);

  const exportCSV = () => {
    downloadCSV(
      `rekap-peserta-aktif_${toISODate(new Date())}.csv`,
      ["No", "Nama", "NIM/NISN", "Instansi", "Program", "Unit Kerja", "Mentor", "Mulai", "Selesai", "Safety Induction K3", "Progres (%)", "Status Periode"],
      rows.map((a, i) => [
        i + 1,
        a.name,
        a.nim,
        a.institution,
        a.program,
        a.unit,
        mentorName(a.mentorId),
        formatDate(a.startDate),
        formatDate(a.endDate),
        a.safetyInduction,
        internshipProgress(a, now),
        participantPhase(a, now),
      ]),
    );
    toast.success(`${rows.length} peserta aktif diekspor`);
  };

  const toggleSafety = (id: string, name: string, passed: boolean) => {
    updateDB((db) => setSafetyInduction(db, id, passed));
    toast.success(passed ? `${name} dinyatakan lulus Safety Induction K3` : `Status K3 ${name} dibatalkan`);
  };

  return (
    <>
      <PageHeader
        title="Peserta Magang Aktif"
        description="Informasi peserta berstatus Diterima: unit kerja, pembimbing, K3, dan progres magang."
        actions={
          <Button variant="outline" onClick={exportCSV} disabled={!rows.length}>
            <Download /> Export Excel (.csv)
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Peserta Aktif" value={stats.active} icon={UserCheck} tone="brand" hint="Status diterima" />
        <StatCard label="Sedang Berjalan" value={stats.running} icon={PlayCircle} tone="primary" hint="Dalam periode magang" delay={60} />
        <StatCard label="Belum Safety Induction" value={stats.noSafety} icon={ShieldAlert} tone="danger" hint="Wajib lulus sebelum mulai" delay={120} />
        <StatCard label="Logbook Perlu Review" value={stats.pendingLogbooks} icon={NotebookPen} tone="gold" hint="Menunggu mentor" delay={180} />
      </div>

      <div className="surface animate-rise overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:p-5">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari peserta..." className="h-10 bg-background pl-9" maxLength={100} />
          </div>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger className="h-10 w-full bg-background sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Unit Kerja</SelectItem>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Belum ada peserta aktif" description="Terima pendaftar dari menu Pendaftaran untuk menempatkan peserta." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3">Peserta</th>
                  <th className="px-3 py-3">Unit Kerja</th>
                  <th className="px-3 py-3">Pembimbing</th>
                  <th className="px-3 py-3">Periode</th>
                  <th className="px-3 py-3">Safety Induction K3</th>
                  <th className="min-w-40 px-5 py-3">Progres</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const phase = participantPhase(a, now);
                  return (
                    <tr key={a.id} className="border-t transition-colors hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar name={a.name} />
                          <div>
                            <Link to="/peserta/$id" params={{ id: a.id }} className="font-semibold text-brand hover:underline">{a.name}</Link>
                            <p className="text-xs text-muted-foreground">
                              {a.program} · {a.institution}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold">{a.unit}</td>
                      <td className="px-3 py-3 text-muted-foreground">{mentorName(a.mentorId)}</td>
                      <td className="px-3 py-3 text-xs whitespace-nowrap text-muted-foreground">
                        {formatDate(a.startDate)} – {formatDate(a.endDate)}
                        <p className="mt-0.5 font-semibold text-foreground">{phase}</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          <SafetyBadge value={a.safetyInduction} />
                          {a.safetyInduction === "Belum" ? (
                            <button onClick={() => toggleSafety(a.id, a.name, true)} className="text-xs font-bold text-success hover:underline">
                              Tandai Lulus →
                            </button>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">{formatDate(a.safetyDate)}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <ProgressBar value={internshipProgress(a, now)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="surface flex flex-wrap items-center gap-2 px-5 py-4 text-xs">
        <span className="font-bold text-brand">Alur peserta:</span>
        {FLOW.map((f, i) => (
          <span key={f} className="flex items-center gap-2">
            <span className="rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-success">{f}</span>
            {i < FLOW.length - 1 && <ArrowRight className="size-3.5 text-muted-foreground" />}
          </span>
        ))}
      </div>
    </>
  );
}
