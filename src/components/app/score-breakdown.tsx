import { collaborativeScore, predikatFor } from "@/lib/domain";
import type { DB, EvaluationScores } from "@/lib/types";
import { PredikatBadge } from "./status-badge";

export function ScoreBreakdown({ db, applicantId, scores }: { db: DB; applicantId: string; scores: EvaluationScores }) {
  const s = collaborativeScore(db, applicantId, scores);
  return <section className="space-y-3 border-t py-4 text-sm">
    <h3 className="font-bold">Rincian Nilai Akhir</h3>
    <dl className="grid gap-2 sm:grid-cols-2">
      <div><dt className="text-muted-foreground">Skor Mentor · 70%</dt><dd className="font-semibold">{s.mentor.toFixed(2)} × 70% = {s.mentorContribution.toFixed(2)}</dd></div>
      <div><dt className="text-muted-foreground">Kedisiplinan HRD · 30%</dt><dd className="font-semibold">{s.discipline.toFixed(2)} × 30% = {s.hrdContribution.toFixed(2)}</dd></div>
    </dl>
    <p className="text-xs text-muted-foreground">Kehadiran {s.percentage}% ({s.present} hadir + {s.excused} izin sah / {s.total} hari kerja) · Tepat waktu {s.punctuality}% ({s.late} terlambat) · K3 {s.safety}/100</p>
    <p className="text-xs text-muted-foreground">Kedisiplinan = Kehadiran × 50% + Tepat waktu × 30% + K3 × 20%</p>
    <div className="flex flex-wrap items-center gap-3"><strong className="text-success">{s.mentorContribution.toFixed(2)} + {s.hrdContribution.toFixed(2)} = {s.final.toFixed(2)}</strong><PredikatBadge predikat={predikatFor(s.final)} /></div>
  </section>;
}
