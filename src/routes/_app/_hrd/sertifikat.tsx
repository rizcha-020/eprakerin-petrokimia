import { createFileRoute } from "@tanstack/react-router";
import { Award, Eye, FileCheck2, FileText, Hourglass, Stamp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CertificateDialog } from "@/components/app/certificate";
import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { PredikatBadge } from "@/components/app/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { acceptedParticipants, certificateOf, issueCertificate } from "@/lib/domain";
import { mentorName } from "@/lib/employees";
import { formatDate } from "@/lib/format";
import { getDB, updateDB, useDB } from "@/lib/store";
import type { Applicant, Certificate, Evaluation } from "@/lib/types";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/_hrd/sertifikat")({
  head: () => ({
    meta: [
      { title: "Dokumen & Sertifikat — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Penerbitan e-sertifikat magang dengan QR-Code verifikasi keaslian." },
      { property: "og:title", content: "Dokumen & Sertifikat — e-Prakerin" },
      { property: "og:description", content: "Penerbitan e-sertifikat magang dengan QR-Code verifikasi keaslian." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SertifikatPage,
});

type CertData = { applicant: Applicant; evaluation: Evaluation; certificate: Certificate };

function SertifikatPage() {
  const db = useDB();
  const user = useCurrentUser();
  const [preview, setPreview] = useState<CertData | null>(null);
  const byId = new Map(db.applicants.map((a) => [a.id, a]));
  const evaluated = db.evaluations
    .map((e) => ({ e, a: byId.get(e.applicantId) }))
    .filter((x): x is { e: Evaluation; a: Applicant } => !!x.a)
    .sort((x, y) => y.e.evaluatedAt.localeCompare(x.e.evaluatedAt));
  const waitingEval = acceptedParticipants(db).length - evaluated.length;

  const open = (a: Applicant, e: Evaluation) => {
    let cert = certificateOf(db, a.id);
    if (!cert) {
      updateDB((d) => issueCertificate(d, a.id, user.id));
      cert = certificateOf(getDB(), a.id)!;
      toast.success("E-Sertifikat diterbitkan", { description: `${a.name} · ${cert.number}` });
    }
    setPreview({ applicant: a, evaluation: e, certificate: cert });
  };

  return (
    <>
      <PageHeader title="Dokumen & Sertifikat" description="Peserta yang telah dinilai mentor siap diterbitkan e-sertifikatnya." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Sertifikat Terbit" value={db.certificates.length} icon={Award} tone="primary" hint="Terverifikasi QR-Code" />
        <StatCard label="Siap Diterbitkan" value={evaluated.length - evaluated.filter((x) => certificateOf(db, x.a.id)).length} icon={Stamp} tone="gold" hint="Sudah dinilai mentor" delay={60} />
        <StatCard label="Menunggu Penilaian" value={waitingEval} icon={Hourglass} tone="info" hint="Belum dievaluasi mentor" delay={120} />
      </div>

      <div className="surface animate-rise overflow-hidden">
        <div className="p-5">
          <h2 className="font-bold">Daftar Peserta Telah Dinilai</h2>
          <p className="text-xs text-muted-foreground">Kelengkapan dokumen dan status e-sertifikat</p>
        </div>
        {evaluated.length === 0 ? (
          <EmptyState title="Belum ada peserta yang dinilai" description="Data akan muncul setelah mentor menyimpan evaluasi akhir." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3">Peserta</th>
                  <th className="px-3 py-3">Unit / Mentor</th>
                  <th className="px-3 py-3">Dokumen</th>
                  <th className="px-3 py-3">Nilai</th>
                  <th className="px-3 py-3">Sertifikat</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {evaluated.map(({ a, e }) => {
                  const cert = certificateOf(db, a.id);
                  return (
                    <tr key={a.id} className="border-t hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar name={a.name} />
                          <div>
                            <p className="font-semibold">{a.name}</p>
                            <p className="text-xs text-muted-foreground">{a.institution}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold">{a.unit}</p>
                        <p className="text-xs text-muted-foreground">{mentorName(e.mentorId)}</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          {(["KTM", "Transkrip", "Surat"] as const).map((d) => (
                            <span key={d} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              <FileText className="size-3" /> {d}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-extrabold text-success tabular-nums">{e.average.toFixed(1)}</p>
                        <PredikatBadge predikat={e.predikat} />
                      </td>
                      <td className="px-3 py-3">
                        {cert ? (
                          <div>
                            <Badge variant="success"><FileCheck2 className="size-3" /> Terbit</Badge>
                            <p className="mt-1 font-mono text-[11px] text-muted-foreground">{cert.number}</p>
                            <p className="text-[11px] text-muted-foreground">{formatDate(cert.issuedAt)}</p>
                          </div>
                        ) : (
                          <Badge variant="gold">Belum Terbit</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button size="sm" variant={cert ? "outline" : "default"} onClick={() => open(a, e)}>
                          {cert ? <><Eye /> Preview E-Sertifikat</> : <><Stamp /> Terbitkan & Preview E-Sertifikat</>}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <CertificateDialog data={preview} onClose={() => setPreview(null)} />
    </>
  );
}
