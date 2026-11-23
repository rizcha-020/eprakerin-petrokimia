import { MENTORS } from "./employees";
import { monthShort, romanMonth } from "./format";
import type {
  Applicant,
  ApplicantStatus,
  Certificate,
  DB,
  Evaluation,
  EvaluationScores,
  LogbookStatus,
  Predikat,
  Program,
  Unit,
  UploadedDoc,
} from "./types";

export const DAY = 86_400_000;
/** Area pabrik PT Petrokimia Gresik (titik pusat geofence presensi). */
export const PG_GEOFENCE = { lat: -7.1535, lng: 112.6451, radiusM: 500 };

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/* ---------------- Penilaian ---------------- */

export function averageScore(s: EvaluationScores) {
  const avg = (s.teknis + s.disiplin + s.kerjasama + s.k3) / 4;
  return Math.round(avg * 100) / 100;
}

/** Predikat: >= 85 Sangat Baik, >= 70 Baik, selain itu Cukup. */
export function predikatFor(avg: number): Predikat {
  if (avg >= 85) return "Sangat Baik";
  if (avg >= 70) return "Baik";
  return "Cukup";
}

export function clampScore(n: number) {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/* ---------------- Peserta & periode ---------------- */

export function internshipProgress(a: Applicant, now = new Date()) {
  if (!a.startDate || !a.endDate) return 0;
  const start = new Date(a.startDate).getTime();
  const end = new Date(a.endDate).getTime();
  if (now.getTime() <= start) return 0;
  if (now.getTime() >= end) return 100;
  return Math.round(((now.getTime() - start) / (end - start)) * 100);
}

export function isRunning(a: Applicant, now = new Date()) {
  if (a.status !== "Diterima" || !a.startDate || !a.endDate) return false;
  const t = now.getTime();
  return t >= new Date(a.startDate).getTime() && t <= new Date(a.endDate).getTime();
}

export function participantPhase(a: Applicant, now = new Date()) {
  const p = internshipProgress(a, now);
  if (p === 0) return "Belum Mulai" as const;
  if (p === 100) return "Selesai" as const;
  return "Berjalan" as const;
}

export function acceptedParticipants(db: DB) {
  return db.applicants.filter((a) => a.status === "Diterima");
}

/** Mentor hanya boleh melihat peserta yang ditugaskan ke ID-nya. */
export function mentorParticipants(db: DB, mentorId: string) {
  return db.applicants.filter((a) => a.status === "Diterima" && a.mentorId === mentorId);
}

export function mentorLogbooks(db: DB, mentorId: string) {
  const ids = new Set(mentorParticipants(db, mentorId).map((a) => a.id));
  return db.logbooks.filter((l) => ids.has(l.applicantId));
}

export function evaluationOf(db: DB, applicantId: string) {
  return db.evaluations.find((e) => e.applicantId === applicantId);
}

export function certificateOf(db: DB, applicantId: string) {
  return db.certificates.find((c) => c.applicantId === applicantId);
}

/* ---------------- Statistik ---------------- */

export function statusCounts(applicants: Applicant[]) {
  const base: Record<ApplicantStatus, number> = {
    Menunggu: 0,
    "Dalam Review": 0,
    Diterima: 0,
    Ditolak: 0,
  };
  for (const a of applicants) base[a.status]++;
  return base;
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export function monthlyRegistrations(applicants: Applicant[], now = new Date(), months = 6) {
  const out: { key: string; label: string; count: number; accepted: number; isCurrent: boolean }[] =
    [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: monthKey(d),
      label: `${monthShort(d.getMonth())} ${String(d.getFullYear()).slice(2)}`,
      count: 0,
      accepted: 0,
      isCurrent: i === 0,
    });
  }
  for (const a of applicants) {
    const slot = out.find((o) => o.key === monthKey(new Date(a.appliedAt)));
    if (slot) {
      slot.count++;
      if (a.status === "Diterima") slot.accepted++;
    }
  }
  return out;
}

export function hrdStats(db: DB, now = new Date()) {
  const counts = statusCounts(db.applicants);
  const months = monthlyRegistrations(db.applicants, now, 2);
  const [prev, curr] = [months[0]!.count, months[1]!.count];
  const trendPct = prev === 0 ? (curr > 0 ? 100 : 0) : Math.round(((curr - prev) / prev) * 100);
  const accepted = acceptedParticipants(db);
  const certified = new Set(db.certificates.map((c) => c.applicantId));
  return {
    total: db.applicants.length,
    thisMonth: curr,
    trendPct,
    waiting: counts.Menunggu + counts["Dalam Review"],
    newWaiting: counts.Menunggu,
    inReview: counts["Dalam Review"],
    active: counts.Diterima,
    running: accepted.filter((a) => isRunning(a, now)).length,
    certificates: db.certificates.length,
    pendingCertificates: db.evaluations.filter((e) => !certified.has(e.applicantId)).length,
    counts,
    noSafety: accepted.filter((a) => a.safetyInduction !== "Lulus").length,
    pendingLogbooks: db.logbooks.filter((l) => l.status === "Menunggu").length,
  };
}

export function mentorStats(db: DB, mentorId: string, now = new Date()) {
  const mine = mentorParticipants(db, mentorId);
  const logs = mentorLogbooks(db, mentorId);
  const evaluated = mine.filter((a) => evaluationOf(db, a.id));
  return {
    participants: mine.length,
    pendingLogbooks: logs.filter((l) => l.status === "Menunggu").length,
    evaluated: evaluated.length,
    running: mine.filter((a) => isRunning(a, now)).length,
    notEvaluated: mine.length - evaluated.length,
    noSafety: mine.filter((a) => a.safetyInduction !== "Lulus").length,
    endingSoonNotEvaluated: mine.filter(
      (a) =>
        !evaluationOf(db, a.id) &&
        a.endDate &&
        new Date(a.endDate).getTime() - now.getTime() < 21 * DAY,
    ).length,
  };
}

/* ---------------- Presensi ---------------- */

export function distanceMeters(lat: number, lng: number, c = PG_GEOFENCE) {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(lat - c.lat);
  const dLng = toRad(lng - c.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(c.lat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export const isInsideGeofence = (distanceM: number) => distanceM <= PG_GEOFENCE.radiusM;

/* ---------------- Reducers (pure: DB -> DB) ---------------- */

export interface NewApplicantInput {
  name: string;
  nim: string;
  institution: string;
  major: string;
  program: Program;
  email: string;
  phone: string;
  docs: { ktm: UploadedDoc; transkrip: UploadedDoc; surat: UploadedDoc };
}

export function addApplicant(db: DB, input: NewApplicantInput, now = new Date()): DB {
  const a: Applicant = {
    id: uid("APL"),
    ...input,
    appliedAt: now.toISOString(),
    status: "Menunggu",
    safetyInduction: "Belum",
    updatedAt: now.toISOString(),
  };
  return { ...db, applicants: [a, ...db.applicants] };
}

export interface DecisionInput {
  status: ApplicantStatus;
  unit?: Unit | undefined;
  mentorId?: string | undefined;
  startDate?: string | undefined;
  durationMonths?: number | undefined;
  note?: string | undefined;
}

/** Status "Diterima" wajib memiliki unit kerja dan mentor penempatan. */
export function validateDecision(d: DecisionInput): string | null {
  if (d.status !== "Diterima") return null;
  if (!d.unit) return "Pilih unit kerja penempatan terlebih dahulu.";
  if (!d.mentorId || !MENTORS.some((e) => e.id === d.mentorId))
    return "Pilih mentor lapangan terlebih dahulu.";
  if (!d.startDate) return "Tentukan tanggal mulai magang.";
  return null;
}

export function decideApplicant(db: DB, id: string, d: DecisionInput, now = new Date()): DB {
  const err = validateDecision(d);
  if (err) throw new Error(err);
  return {
    ...db,
    applicants: db.applicants.map((a) => {
      if (a.id !== id) return a;
      if (d.status !== "Diterima") {
        return {
          ...a,
          status: d.status,
          unit: undefined,
          mentorId: undefined,
          startDate: undefined,
          endDate: undefined,
          statusNote: d.note,
          updatedAt: now.toISOString(),
        };
      }
      const start = new Date(d.startDate!);
      const end = new Date(start);
      end.setMonth(end.getMonth() + (d.durationMonths ?? 3));
      return {
        ...a,
        status: "Diterima",
        unit: d.unit,
        mentorId: d.mentorId,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        statusNote: d.note,
        updatedAt: now.toISOString(),
      };
    }),
  };
}

export function setSafetyInduction(db: DB, id: string, passed: boolean, now = new Date()): DB {
  return {
    ...db,
    applicants: db.applicants.map((a) =>
      a.id === id
        ? {
            ...a,
            safetyInduction: passed ? "Lulus" : "Belum",
            safetyDate: passed ? now.toISOString() : undefined,
          }
        : a,
    ),
  };
}

export function reviewLogbook(
  db: DB,
  id: string,
  status: Exclude<LogbookStatus, "Menunggu">,
  note: string,
  now = new Date(),
): DB {
  if (status === "Revisi" && !note.trim()) throw new Error("Catatan revisi wajib diisi.");
  return {
    ...db,
    logbooks: db.logbooks.map((l) =>
      l.id === id
        ? { ...l, status, mentorNote: note.trim() || undefined, reviewedAt: now.toISOString() }
        : l,
    ),
  };
}

export function saveEvaluation(
  db: DB,
  applicantId: string,
  mentorId: string,
  scores: EvaluationScores,
  notes: string,
  now = new Date(),
): DB {
  const target = db.applicants.find((a) => a.id === applicantId);
  if (!target || target.status !== "Diterima" || target.mentorId !== mentorId)
    throw new Error("Peserta ini bukan bimbingan Anda.");
  const clean: EvaluationScores = {
    teknis: clampScore(scores.teknis),
    disiplin: clampScore(scores.disiplin),
    kerjasama: clampScore(scores.kerjasama),
    k3: clampScore(scores.k3),
  };
  const average = averageScore(clean);
  const ev: Evaluation = {
    applicantId,
    mentorId,
    ...clean,
    average,
    predikat: predikatFor(average),
    notes,
    evaluatedAt: now.toISOString(),
  };
  return {
    ...db,
    evaluations: [...db.evaluations.filter((e) => e.applicantId !== applicantId), ev],
  };
}

export function certificateNumber(seq: number, date: Date) {
  return `${String(seq).padStart(3, "0")}/PG-LnD/MAG/${romanMonth(date.getMonth())}/${date.getFullYear()}`;
}

export function issueCertificate(
  db: DB,
  applicantId: string,
  issuedBy: string,
  now = new Date(),
): DB {
  if (certificateOf(db, applicantId)) return db;
  if (!evaluationOf(db, applicantId)) throw new Error("Peserta belum dinilai oleh mentor.");
  const cert: Certificate = {
    applicantId,
    number: certificateNumber(db.certificates.length + 1, now),
    issuedAt: now.toISOString(),
    issuedBy,
  };
  return { ...db, certificates: [...db.certificates, cert] };
}

/* ---------------- Detail peserta ---------------- */

export type CheckState = "done" | "pending" | "todo";
export interface ChecklistItem {
  label: string;
  status: string;
  state: CheckState;
}

/** Checklist K3 & dokumen peserta, diturunkan dari status pendaftaran dan safety induction. */
export function participantChecklist(a: Applicant, now = new Date()): ChecklistItem[] {
  const accepted = a.status === "Diterima";
  const lulus = a.safetyInduction === "Lulus";
  const started = !!a.startDate && now.getTime() >= new Date(a.startDate).getTime();
  const doc = (label: string, present: boolean): ChecklistItem =>
    !present
      ? { label, status: "Belum diunggah", state: "todo" }
      : accepted
        ? { label, status: "Terverifikasi", state: "done" }
        : { label, status: "Menunggu verifikasi", state: "pending" };
  return [
    doc("Surat pengantar institusi", !!a.docs.surat),
    doc("Identitas peserta", !!a.docs.ktm),
    accepted
      ? { label: "Surat pernyataan", status: "Terverifikasi", state: "done" }
      : { label: "Surat pernyataan", status: "Menunggu verifikasi", state: "pending" },
    lulus
      ? { label: "Safety induction online", status: "Selesai", state: "done" }
      : { label: "Safety induction online", status: "Belum mengikuti", state: "todo" },
    lulus
      ? { label: "Tes pemahaman K3", status: "Lulus", state: "done" }
      : { label: "Tes pemahaman K3", status: "Belum tes", state: "todo" },
    lulus && started
      ? { label: "Persetujuan akses area kerja", status: "Disetujui", state: "done" }
      : lulus
        ? { label: "Persetujuan akses area kerja", status: "Menunggu HRD", state: "pending" }
        : { label: "Persetujuan akses area kerja", status: "Belum memenuhi syarat", state: "todo" },
  ];
}

export type StepState = "done" | "active" | "upcoming" | "rejected";
export interface JourneyStep {
  label: string;
  date?: string | undefined;
  state: StepState;
}

/** Riwayat proses magang 6 tahap; status tiap tahap mengikuti data peserta. */
export function participantJourney(db: DB, a: Applicant, now = new Date()): JourneyStep[] {
  const accepted = a.status === "Diterima";
  const lulus = a.safetyInduction === "Lulus";
  const phase = participantPhase(a, now);
  const ev = evaluationOf(db, a.id);
  const cert = certificateOf(db, a.id);
  const placed = accepted && lulus;
  const placedAt = [a.updatedAt, a.safetyDate].filter(Boolean).sort().at(-1);
  return [
    { label: "Pendaftaran", date: a.appliedAt, state: "done" },
    {
      label: "Verifikasi HRD",
      date: accepted || a.status === "Ditolak" ? a.updatedAt : undefined,
      state: accepted ? "done" : a.status === "Ditolak" ? "rejected" : "active",
    },
    {
      label: "Safety Induction",
      date: a.safetyDate,
      state: lulus ? "done" : accepted ? "active" : "upcoming",
    },
    { label: "Penempatan Unit", date: placed ? placedAt : undefined, state: placed ? "done" : "upcoming" },
    {
      label: "Magang Berjalan",
      date: a.startDate,
      state: !placed ? "upcoming" : phase === "Selesai" ? "done" : phase === "Berjalan" ? "active" : "upcoming",
    },
    {
      label: "Penilaian & Sertifikat",
      date: cert?.issuedAt ?? ev?.evaluatedAt ?? a.endDate,
      state: cert ? "done" : placed && (ev || phase === "Selesai") ? "active" : "upcoming",
    },
  ];
}

/** Minggu ke-berapa peserta menjalani magang (minimal 1). */
export function internshipWeek(a: Applicant, now = new Date()) {
  if (!a.startDate) return 0;
  const diff = now.getTime() - new Date(a.startDate).getTime();
  return diff < 0 ? 0 : Math.floor(diff / (7 * DAY)) + 1;
}

/** Slug URL verifikasi untuk nomor sertifikat ("001/PG-LnD/..." -> "001-PG-LnD-..."). */
export function certificateSlug(number: string) {
  return number.replaceAll("/", "-");
}
