import { ScoreBreakdown } from "@/components/app/score-breakdown";
import { createFileRoute } from "@tanstack/react-router";
import { ClipboardCheck, Gauge, Hourglass, Trophy } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartTooltipBox, TooltipRow } from "@/components/app/chart-tooltip";
import { InitialsAvatar } from "@/components/app/initials-avatar";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { PredikatBadge } from "@/components/app/status-badge";
import { Badge } from "@/components/ui/badge";
import { acceptedParticipants, evaluationOf, collaborativeScore, predikatFor } from "@/lib/domain";
import { mentorName } from "@/lib/employees";
import { useDB } from "@/lib/store";

export const Route = createFileRoute("/_app/_hrd/penilaian")({
  head: () => ({
    meta: [
      { title: "Penilaian Peserta — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Rekap nilai akhir peserta magang dari mentor lapangan." },
      { property: "og:title", content: "Penilaian Peserta — e-Prakerin" },
      { property: "og:description", content: "Rekap nilai akhir peserta magang dari mentor lapangan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PenilaianPage,
});

const COMPONENTS = [
  { key: "teknis", label: "Kompetensi Teknis", color: "var(--chart-1)" },
  { key: "disiplin", label: "Sikap Kerja", color: "var(--chart-2)" },
  { key: "kerjasama", label: "Kerjasama Tim", color: "var(--chart-4)" },
  { key: "k3", label: "Kepatuhan K3", color: "var(--chart-3)" },
] as const;

function PenilaianPage() {
  const db = useDB();
  const participants = acceptedParticipants(db);
  const evaluated = db.evaluations.filter((e) => participants.some((p) => p.id === e.applicantId)).map(e => { const average = collaborativeScore(db,e.applicantId,e).final; return {...e,average,predikat:predikatFor(average)}; });
  const overall = evaluated.length ? evaluated.reduce((s, e) => s + e.average, 0) / evaluated.length : 0;
  const best = evaluated.filter((e) => e.predikat === "Sangat Baik").length;

  const chart = useMemo(
    () =>
      COMPONENTS.map((c) => ({
        ...c,
        value: evaluated.length ? Math.round((evaluated.reduce((s, e) => s + e[c.key], 0) / evaluated.length) * 10) / 10 : 0,
      })),
    [evaluated],
  );

  return (
    <>
      <PageHeader title="Penilaian Peserta" description="Penilaian kolaboratif 70% Mentor + 30% Kedisiplinan HRD." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sudah Dinilai" value={evaluated.length} icon={ClipboardCheck} tone="primary" hint={`dari ${participants.length} peserta aktif`} />
        <StatCard label="Menunggu Penilaian" value={participants.length - evaluated.length} icon={Hourglass} tone="gold" hint="Belum dinilai mentor" delay={60} />
        <StatCard label="Rata-rata Nilai" value={overall ? overall.toFixed(1) : "—"} icon={Gauge} tone="info" hint="Seluruh peserta dinilai" delay={120} />
        <StatCard label="Predikat Sangat Baik" value={best} icon={Trophy} tone="brand" hint="Nilai ≥ 85" delay={180} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface animate-rise p-5 sm:p-6">
          <h2 className="font-bold">Rata-rata per Komponen</h2>
          <p className="text-xs text-muted-foreground">Skala 0–100</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis type="category" dataKey="label" width={92} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <ChartTooltipBox title={String(payload[0]!.payload.label)}>
                        <TooltipRow color={payload[0]!.payload.color} label="Rata-rata" value={payload[0]!.value as number} />
                        <TooltipRow color="var(--muted-foreground)" label="Jumlah peserta" value={evaluated.length} />
                      </ChartTooltipBox>
                    ) : null
                  }
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={22} animationDuration={900}>
                  {chart.map((c) => (
                    <Cell key={c.key} fill={c.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface animate-rise overflow-hidden lg:col-span-2">
          <div className="p-5">
            <h2 className="font-bold">Rekap Nilai Peserta</h2>
            <p className="text-xs text-muted-foreground">Diperbarui otomatis saat mentor menyimpan evaluasi</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3">Peserta</th>
                  <th className="px-2 py-3 text-center">Teknis</th>
                  <th className="px-2 py-3 text-center">Sikap</th>
                  <th className="px-2 py-3 text-center">Tim</th>
                  <th className="px-2 py-3 text-center">K3</th>
                  <th className="px-2 py-3 text-center">Nilai Akhir</th>
                  <th className="px-5 py-3">Predikat</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((a) => {
                  const stored = evaluationOf(db, a.id);
                  const e = stored ? { ...stored, average: collaborativeScore(db,a.id,stored).final, predikat: predikatFor(collaborativeScore(db,a.id,stored).final) } : undefined;
                  return (
                    <tr key={a.id} className="border-t hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar name={a.name} className="size-8" />
                          <div>
                            <p className="font-semibold">{a.name}</p>
                            <p className="text-xs text-muted-foreground">Mentor: {mentorName(a.mentorId)}</p>
                          </div>
                        </div>
                      </td>
                      {e ? (
                        <>
                          {[e.teknis, e.disiplin, e.kerjasama, e.k3].map((v, i) => (
                            <td key={i} className="px-2 py-3 text-center tabular-nums">{v}</td>
                          ))}
                          <td className="px-2 py-3 text-center font-extrabold text-success tabular-nums">{e.average.toFixed(1)}</td>
                          <td className="px-5 py-3"><PredikatBadge predikat={e.predikat} /><details className="mt-2 min-w-64"><summary className="cursor-pointer text-xs text-brand">Tinjau rincian 70% / 30%</summary><ScoreBreakdown db={db} applicantId={a.id} scores={e} /></details></td>
                        </>
                      ) : (
                        <>
                          <td colSpan={5} className="px-2 py-3 text-center text-xs text-muted-foreground">Belum ada nilai dari mentor</td>
                          <td className="px-5 py-3"><Badge variant="neutral">Menunggu</Badge></td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
