import { Building2, FileText, GraduationCap, Mail, Phone, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { DAY, decideApplicant, validateDecision, mentorQuota } from "@/lib/domain";
import { MENTORS, mentorName } from "@/lib/employees";
import { formatDate, toISODate } from "@/lib/format";
import { updateDB, useDB } from "@/lib/store";
import { APPLICANT_STATUSES, UNITS, type ApplicantStatus, type Unit } from "@/lib/types";
import { cn } from "@/lib/utils";

import { InitialsAvatar } from "./initials-avatar";
import { StatusBadge } from "./status-badge";

const STATUS_STYLE: Record<ApplicantStatus, string> = {
  Menunggu: "data-[on=true]:border-gold data-[on=true]:bg-gold-soft data-[on=true]:text-warning",
  "Dalam Review": "data-[on=true]:border-info data-[on=true]:bg-info-soft data-[on=true]:text-info",
  Diterima: "data-[on=true]:border-success data-[on=true]:bg-success-soft data-[on=true]:text-success",
  Ditolak: "data-[on=true]:border-danger data-[on=true]:bg-danger-soft data-[on=true]:text-danger",
};

export function ApplicantDetailSheet({ applicantId, onClose }: { applicantId: string | null; onClose: () => void }) {
  const db = useDB();
  const a = db.applicants.find((x) => x.id === applicantId);

  const [status, setStatus] = useState<ApplicantStatus>("Menunggu");
  const [unit, setUnit] = useState<Unit | "">("");
  const [mentorId, setMentorId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [duration, setDuration] = useState("3");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!a) return;
    setStatus(a.status);
    setUnit(a.unit ?? "");
    setMentorId(a.mentorId ?? "");
    setStartDate(a.startDate ? toISODate(new Date(a.startDate)) : toISODate(new Date(Date.now() + 7 * DAY)));
    setNote(a.statusNote ?? "");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicantId]);

  const pickUnit = (u: Unit) => {
    setUnit(u);
    const match = MENTORS.find((m) => m.unit === u);
    if (match && !mentorId && !mentorQuota(db,match.id,a?.id).full) setMentorId(match.id);
  };

  const save = () => {
    if (!a) return;
    const decision = {
      status,
      unit: unit || undefined,
      mentorId: mentorId || undefined,
      startDate: startDate || undefined,
      durationMonths: Number(duration),
      note: note.trim().slice(0, 500) || undefined,
    };
    const err = validateDecision(decision);
    if (err) {
      setError(err);
      return;
    }
    try { updateDB((db) => decideApplicant(db, a.id, decision)); } catch (e) { setError((e as Error).message); return; }
    toast.success(`Status ${a.name} diperbarui`, {
      description: status === "Diterima" ? `Ditempatkan di ${unit} · Mentor ${mentorName(mentorId)}` : status,
    });
    onClose();
  };

  return (
    <Sheet open={!!a} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-xl">
        {a && (
          <>
            <SheetHeader className="border-b bg-gradient-welcome p-6 text-brand-foreground">
              <div className="flex items-center gap-4">
                <InitialsAvatar name={a.name} className="size-14 text-base" />
                <div className="min-w-0">
                  <SheetTitle className="truncate text-xl font-extrabold text-brand-foreground">{a.name}</SheetTitle>
                  <SheetDescription className="text-brand-foreground/75">
                    {a.nim} · Daftar {formatDate(a.appliedAt)}
                  </SheetDescription>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusBadge status={a.status} />
                    <span className="glass-chip rounded-full px-2.5 py-0.5 text-xs font-semibold">{a.program}</span>
                  </div>
                </div>
              </div>
            </SheetHeader>

            <div className="space-y-6 p-6">
              <section className="grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Building2, label: "Asal Instansi", value: a.institution },
                  { icon: GraduationCap, label: "Jurusan", value: a.major },
                  { icon: Mail, label: "Email", value: a.email },
                  { icon: Phone, label: "No. HP", value: a.phone },
                ].map((i) => (
                  <div key={i.label} className="flex gap-3 rounded-xl border bg-background p-3">
                    <i.icon className="mt-0.5 size-4 shrink-0 text-success" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase">{i.label}</p>
                      <p className="truncate text-sm font-semibold">{i.value}</p>
                    </div>
                  </div>
                ))}
              </section>

              {a.program === "Penelitian / Skripsi" && <section><h3 className="text-sm font-bold">Judul Topik Penelitian</h3><p className="mt-2 text-sm">{a.researchTopic || "Belum diisi"}</p></section>}
              <section>
                <h3 className="mb-3 text-sm font-bold">Berkas Pelamar</h3>
                <div className="space-y-2">
                  {(
                    [
                      ["Kartu Tanda Mahasiswa/Pelajar", a.docs.ktm],
                      ["Transkrip Nilai", a.docs.transkrip],
                      ["Surat Pengantar", a.docs.surat],
                    ] as const
                  ).map(([label, doc]) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:shadow-card">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-danger-soft text-danger">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{label}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {doc ? `${doc.fileName} · ${doc.sizeKb} KB` : "Belum diunggah"}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold",
                          doc ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
                        )}
                      >
                        {doc ? "Lengkap" : "Kosong"}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border bg-background p-4">
                <h3 className="text-sm font-bold">Keputusan Seleksi</h3>
                <p className="mb-3 text-xs text-muted-foreground">Perubahan langsung memperbarui seluruh statistik.</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {APPLICANT_STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      data-on={status === s}
                      onClick={() => {
                        setStatus(s);
                        setError(null);
                      }}
                      className={cn(
                        "rounded-lg border bg-card px-2 py-2 text-xs font-bold text-muted-foreground transition hover:border-primary/40",
                        STATUS_STYLE[s],
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {status === "Diterima" && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Unit Kerja Penempatan *</Label>
                      <Select value={unit} onValueChange={(v) => pickUnit(v as Unit)}>
                        <SelectTrigger className="w-full bg-card">
                          <SelectValue placeholder="Pilih unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {UNITS.map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Mentor Lapangan *</Label>
                      <Select value={mentorId} onValueChange={setMentorId}>
                        <SelectTrigger className="w-full bg-card">
                          <SelectValue placeholder="Pilih mentor" />
                        </SelectTrigger>
                        <SelectContent>
                          {MENTORS.map((m) => (
                            <SelectItem key={m.id} value={m.id} disabled={mentorQuota(db,m.id,a.id).full}>
                              {unit || m.unit} - {m.name} ({mentorQuota(db,m.id,a.id).used}/5 Peserta){mentorQuota(db,m.id,a.id).full ? " · Penuh" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="start">Tanggal Mulai *</Label>
                      <Input id="start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-card" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Durasi Magang</Label>
                      <Select value={duration} onValueChange={setDuration}>
                        <SelectTrigger className="w-full bg-card">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["1", "2", "3", "4", "6"].map((m) => (
                            <SelectItem key={m} value={m}>
                              {m} bulan
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <p className="flex items-center gap-2 rounded-lg bg-gold-soft px-3 py-2 text-xs text-gold-foreground sm:col-span-2">
                      <ShieldCheck className="size-4 shrink-0" /> Peserta wajib lulus Safety Induction K3 sebelum mulai bertugas.
                    </p>
                  </div>
                )}

                <div className="mt-4 space-y-1.5">
                  <Label htmlFor="note">Catatan HRD (opsional)</Label>
                  <Textarea
                    id="note"
                    value={note}
                    maxLength={500}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="cth. Berkas lengkap, lanjut wawancara unit."
                    className="bg-card"
                  />
                </div>

                {error && (
                  <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm font-medium text-danger">{error}</p>
                )}

                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="outline" onClick={onClose}>
                    Batal
                  </Button>
                  <Button onClick={save}>Simpan Keputusan</Button>
                </div>
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
