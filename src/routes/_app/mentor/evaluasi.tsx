import { ScoreBreakdown } from "@/components/app/score-breakdown";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { PredikatBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { collaborativeScore, clampScore, evaluationOf, mentorParticipants, predikatFor, saveEvaluation } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { updateDB, useDB } from "@/lib/store";
import type { EvaluationScores } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/mentor/evaluasi")({
  head: () => ({
    meta: [
      { title: "Evaluasi Peserta — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Form penilaian akhir peserta bimbingan dengan perhitungan predikat otomatis." },
      { property: "og:title", content: "Evaluasi Peserta — e-Prakerin" },
      { property: "og:description", content: "Form penilaian akhir peserta bimbingan dengan perhitungan predikat otomatis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EvaluasiPage,
});

const FIELDS: { key: keyof EvaluationScores; label: string; desc: string }[] = [
  { key: "teknis", label: "Kompetensi Teknis", desc: "Penguasaan tugas & pemahaman proses kerja" },
  { key: "disiplin", label: "Sikap Kerja", desc: "Inisiatif, tanggung jawab, dan etika kerja" },
  { key: "kerjasama", label: "Kerjasama Tim", desc: "Komunikasi dan kolaborasi dengan karyawan" },
  { key: "k3", label: "Kepatuhan K3", desc: "Penggunaan APD dan kepatuhan prosedur keselamatan" },
];

const DEFAULT: EvaluationScores = { teknis: 75, disiplin: 75, kerjasama: 75, k3: 75 };

function EvaluasiPage() {
  const db = useDB();
  const user = useCurrentUser();
  const mine = mentorParticipants(db, user.id);
  const [selected, setSelected] = useState<string | null>(mine[0]?.id ?? null);
  const [scores, setScores] = useState<EvaluationScores>(DEFAULT);
  const [notes, setNotes] = useState("");
  const current = mine.find((a) => a.id === selected);
  const existing = selected ? evaluationOf(db, selected) : undefined;

  useEffect(() => {
    const ev = selected ? evaluationOf(db, selected) : undefined;
    setScores(ev ? { teknis: ev.teknis, disiplin: ev.disiplin, kerjasama: ev.kerjasama, k3: ev.k3 } : DEFAULT);
    setNotes(ev?.notes ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const avg = selected ? collaborativeScore(db,selected,scores).final : 0;
  const predikat = predikatFor(avg);

  const save = () => {
    if (!current) return;
    try {
      updateDB((db) => saveEvaluation(db, current.id, user.id, scores, notes.trim().slice(0, 500)));
      toast.success(`Evaluasi ${current.name} tersimpan`, { description: `Nilai ${avg.toFixed(2)} · ${predikat} — terkirim ke HRD` });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <PageHeader title="Evaluasi Peserta" description="70% penilaian mentor + 30% kedisiplinan HRD." />
      {mine.length === 0 ? (
        <div className="surface"><EmptyState title="Belum ada peserta bimbingan" /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="surface animate-rise h-fit p-3">
            <p className="px-2 py-2 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">Peserta Bimbingan</p>
            <ul className="space-y-1">
              {mine.map((a) => {
                const ev = evaluationOf(db, a.id);
                return (
                  <li key={a.id}>
                    <button
                      onClick={() => setSelected(a.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition",
                        selected === a.id ? "bg-primary-soft ring-1 ring-primary/40" : "hover:bg-muted",
                      )}
                    >
                      <InitialsAvatar name={a.name} className="size-8" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{a.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{a.unit}</p>
                      </div>
                      {ev ? (
                        <CheckCircle2 className="size-4 shrink-0 text-success" />
                      ) : (
                        <span className="shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-bold text-warning">Belum</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {current && (
            <div className="surface animate-rise p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-3 border-b pb-4">
                <InitialsAvatar name={current.name} className="size-12 text-sm" />
                <div className="flex-1">
                  <p className="text-lg font-bold">{current.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {current.program} · {current.institution} · {formatDate(current.startDate)} – {formatDate(current.endDate)}
                  </p>
                </div>
                {existing && (
                  <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success">
                    Dinilai {formatDate(existing.evaluatedAt)}
                  </span>
                )}
              </div>

              <div className="mt-5 grid gap-6 xl:grid-cols-[1fr_240px]">
                <div className="space-y-6">
                  {FIELDS.map((f) => (
                    <div key={f.key}>
                      <div className="mb-2 flex items-end justify-between gap-3">
                        <div>
                          <Label className="text-sm font-bold">{f.label}</Label>
                          <p className="text-xs text-muted-foreground">{f.desc}</p>
                        </div>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={scores[f.key]}
                          onChange={(e) => setScores((s) => ({ ...s, [f.key]: clampScore(Number(e.target.value)) }))}
                          className="h-9 w-20 text-center font-bold"
                          aria-label={f.label}
                        />
                      </div>
                      <Slider
                        value={[scores[f.key]]}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={([v]) => setScores((s) => ({ ...s, [f.key]: v ?? 0 }))}
                      />
                    </div>
                  ))}
                  <ScoreBreakdown db={db} applicantId={current.id} scores={scores} />
                  <div className="space-y-1.5">
                    <Label htmlFor="ev-notes">Catatan Mentor</Label>
                    <Textarea id="ev-notes" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Kekuatan, area pengembangan, rekomendasi..." />
                  </div>
                </div>

                <div className="flex h-fit flex-col items-center rounded-2xl bg-gradient-welcome p-6 text-center text-brand-foreground shadow-elevated xl:sticky xl:top-24">
                  <p className="text-xs font-semibold tracking-wide text-brand-foreground/75 uppercase">Nilai Akhir</p>
                  <p className="mt-2 text-5xl font-extrabold tabular-nums">{avg.toFixed(1)}</p>
                  <div className="mt-3 rounded-full bg-card px-1 py-0.5">
                    <PredikatBadge predikat={predikat} />
                  </div>
                  <div className="mt-5 w-full space-y-1 text-left text-[11px] text-brand-foreground/75">
                    <p>≥ 85 · Sangat Baik</p>
                    <p>70 – 84,99 · Baik</p>
                    <p>&lt; 70 · Cukup</p>
                  </div>
                  <Button variant="gold" className="mt-5 w-full" onClick={save}>
                    <Save /> {existing ? "Perbarui Evaluasi" : "Simpan Evaluasi"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
