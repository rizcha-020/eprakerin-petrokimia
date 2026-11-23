import { createFileRoute } from "@tanstack/react-router";
import { Eye, FileText } from "lucide-react";
import { useState } from "react";

import { CertificateDialog } from "@/components/app/certificate";
import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { PredikatBadge, SafetyBadge } from "@/components/app/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { certificateOf, evaluationOf, mentorParticipants } from "@/lib/domain";
import { useDB } from "@/lib/store";
import type { Applicant, Certificate, Evaluation } from "@/lib/types";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/mentor/dokumen")({
  head: () => ({
    meta: [
      { title: "Dokumen Peserta — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Berkas, status K3, nilai, dan e-sertifikat peserta bimbingan." },
      { property: "og:title", content: "Dokumen Peserta — e-Prakerin" },
      { property: "og:description", content: "Berkas, status K3, nilai, dan e-sertifikat peserta bimbingan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DokumenPage,
});

function DokumenPage() {
  const db = useDB();
  const user = useCurrentUser();
  const mine = mentorParticipants(db, user.id);
  const [preview, setPreview] = useState<{ applicant: Applicant; evaluation: Evaluation; certificate: Certificate } | null>(null);

  return (
    <>
      <PageHeader title="Dokumen Peserta" description="Berkas persyaratan, status K3, hasil evaluasi, dan e-sertifikat peserta bimbingan Anda." />
      <div className="surface animate-rise overflow-hidden">
        {mine.length === 0 ? (
          <EmptyState title="Belum ada peserta bimbingan" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3">Peserta</th>
                  <th className="px-3 py-3">Berkas</th>
                  <th className="px-3 py-3">Safety K3</th>
                  <th className="px-3 py-3">Logbook Disetujui</th>
                  <th className="px-3 py-3">Evaluasi</th>
                  <th className="px-5 py-3 text-right">E-Sertifikat</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((a) => {
                  const ev = evaluationOf(db, a.id);
                  const cert = certificateOf(db, a.id);
                  const approved = db.logbooks.filter((l) => l.applicantId === a.id && l.status === "Disetujui").length;
                  return (
                    <tr key={a.id} className="border-t hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar name={a.name} />
                          <div>
                            <p className="font-semibold">{a.name}</p>
                            <p className="text-xs text-muted-foreground">{a.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col gap-1">
                          {[a.docs.ktm, a.docs.transkrip, a.docs.surat].map((d, i) => (
                            <span key={i} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <FileText className="size-3.5 text-danger" /> {d?.fileName ?? "—"}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3"><SafetyBadge value={a.safetyInduction} /></td>
                      <td className="px-3 py-3 font-bold tabular-nums">{approved}</td>
                      <td className="px-3 py-3">
                        {ev ? (
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-success">{ev.average.toFixed(1)}</span>
                            <PredikatBadge predikat={ev.predikat} />
                          </div>
                        ) : (
                          <Badge variant="neutral">Belum</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {cert && ev ? (
                          <Button size="sm" variant="outline" onClick={() => setPreview({ applicant: a, evaluation: ev, certificate: cert })}>
                            <Eye /> Lihat Sertifikat
                          </Button>
                        ) : (
                          <Badge variant="gold">{ev ? "Menunggu HRD" : "Belum dinilai"}</Badge>
                        )}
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
