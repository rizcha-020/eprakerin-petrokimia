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
  Attendance, LeaveRequest, Role,
  Predikat,
  Program,
  Unit,
  UploadedDoc,
} from "./types";

export const DAY = 86_400_000;
/** Area pabrik PT Petrokimia Gresik (titik pusat geofence presensi). */
export const PG_GEOFENCE = { lat: -7.1535, lng: 112.6451, radiusM: 200 };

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
  if (a.lifecycle === "Selesai (Alumni)" || a.status !== "Diterima" || !a.startDate || !a.endDate) return false;
  const t = now.getTime();
  return t >= new Date(a.startDate).getTime() && t <= new Date(a.endDate).getTime();
}

export function participantPhase(a: Applicant, now = new Date()) {
  if (a.lifecycle === "Selesai (Alumni)") return "Selesai (Alumni)" as const;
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
  const [prev, curr] = [months[0]?.count ?? 0, months[1]?.count ?? 0];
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
    active: accepted.filter((a) => a.lifecycle !== "Selesai (Alumni)").length,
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
  researchTopic?: string | undefined;
}

export function addApplicant(db: DB, input: NewApplicantInput, now = new Date()): DB {
  if (input.program === "Penelitian / Skripsi" && !input.researchTopic?.trim()) throw new Error("Judul Topik Penelitian wajib diisi.");
  const a: Applicant = {
    id: uid("APL"),
    ...input,
    appliedAt: now.toISOString(),
    status: "Menunggu",
    safetyInduction: "Belum",
    lifecycle: "Aktif",
    safetyScore: 0,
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
  if (d.status === "Diterima" && mentorQuota(db, d.mentorId ?? "", id).full) throw new Error("Kuota mentor penuh (5/5 Peserta)");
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
      const start = new Date(d.startDate ?? "");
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
            safetyScore: passed ? 100 : 0,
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
  const average = collaborativeScore(db, applicantId, clean, now).final;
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
  const reasons = certificateBlockers(db, applicantId, now);
  if (reasons.length) throw new Error(reasons.join(" · "));
  const cert: Certificate = {
    applicantId,
    number: certificateNumber(db.certificates.length + 1, now),
    issuedAt: now.toISOString(),
    issuedBy,
  };
  return { ...db, applicants: db.applicants.map(a => a.id === applicantId ? { ...a, lifecycle: "Selesai (Alumni)", updatedAt: now.toISOString() } : a), certificates: [...db.certificates, cert] };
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
      state: !placed ? "upcoming" : (phase === "Selesai" || phase === "Selesai (Alumni)") ? "done" : phase === "Berjalan" ? "active" : "upcoming",
    },
    {
      label: "Penilaian & Sertifikat",
      date: cert?.issuedAt ?? ev?.evaluatedAt ?? a.endDate,
      state: cert ? "done" : placed && (ev || (phase === "Selesai" || phase === "Selesai (Alumni)")) ? "active" : "upcoming",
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

/* Workday calendar: Monday–Friday, period start through current WIB day. */
export function wibDate(now = new Date()) { return new Date(now.getTime() + 7 * 3600000).toISOString().slice(0,10); }
export function workdays(a: Applicant, now = new Date()) {
  if (!a.startDate || !a.endDate) return [];
  const end = [wibDate(new Date(a.endDate)), wibDate(now)].sort()[0] ?? "";
  const result: string[] = [];
  for (let d = new Date(`${wibDate(new Date(a.startDate))}T00:00:00Z`); d.toISOString().slice(0,10) <= end; d = new Date(d.getTime() + DAY)) {
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) result.push(d.toISOString().slice(0,10));
  }
  return result;
}
export function validLeave(db: DB, id: string, date: string) {
  return db.leaves.some(l => l.applicantId === id && l.startDate <= date && l.endDate >= date && l.mentorStatus === "Disetujui" && l.hrdStatus === "Disetujui");
}
export function attendanceSummary(db: DB, id: string, now = new Date()) {
  const a = db.applicants.find(p => p.id === id);
  const days = a ? workdays(a, now) : [];
  const records = days.flatMap(day => { const r = db.attendance.find(x => x.applicantId === id && x.date === day && isInsideGeofence(x.distanceM)); return r ? [r] : []; });
  const excused = days.filter(d => !records.some(r => r.date === d) && validLeave(db,id,d)).length;
  const late = records.filter(r => timeMinutes(r.checkIn) > 435).length;
  const percentage = days.length ? Math.round((records.length + excused) / days.length * 10000) / 100 : 0;
  const punctuality = records.length ? Math.round((records.length-late)/records.length*10000)/100 : 0;
  return { total: days.length, present: records.length, excused, alpha: days.length-records.length-excused, late, percentage, punctuality, safety: a?.safetyScore ?? (a?.safetyInduction === "Lulus" ? 100 : 0) };
}
export function timeMinutes(time: string) { const [h,m] = time.split(":").map(Number); return (h ?? 0)*60+(m ?? 0); }
export function attendanceTiming(record: Attendance, allowedEarly = false) {
  const lateMinutes = Math.max(0,timeMinutes(record.checkIn)-435);
  return { lateMinutes, status: lateMinutes ? "Terlambat" : "Hadir Tepat Waktu", early: !!record.checkOut && timeMinutes(record.checkOut)<960 && !allowedEarly };
}
export function checkIn(db: DB, input: Omit<Attendance,"id" | "distanceM">): DB {
  const distanceM = distanceMeters(input.lat,input.lng);
  // Use unrounded distance at boundary to prevent 200.4m being accepted.
  const c = PG_GEOFENCE; const rad = Math.PI/180;
  const raw = 6371000*2*Math.asin(Math.sqrt(Math.sin((input.lat-c.lat)*rad/2)**2+Math.cos(c.lat*rad)*Math.cos(input.lat*rad)*Math.sin((input.lng-c.lng)*rad/2)**2));
  if (!Number.isFinite(raw) || Math.abs(input.lat)>90 || Math.abs(input.lng)>180 || raw>200) throw new Error("Di Luar Radius Area Pabrik");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.checkIn) || timeMinutes(input.checkIn)<420 || timeMinutes(input.checkIn)>960) throw new Error("Check-in hanya 07.00 - 16.00 WIB");
  if (db.attendance.some(r => r.applicantId===input.applicantId && r.date===input.date)) throw new Error("Sudah check-in hari ini");
  if (input.checkOut && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.checkOut) || timeMinutes(input.checkOut)<timeMinutes(input.checkIn))) throw new Error("Jam pulang tidak valid");
  return { ...db, attendance: [...db.attendance,{...input,id:uid("ATT"),distanceM}] };
}
export function collaborativeScore(db: DB, id: string, scores: EvaluationScores, now = new Date()) {
  const summary = attendanceSummary(db,id,now);
  const mentor = averageScore(scores);
  const discipline = Math.round((summary.percentage*.5+summary.punctuality*.3+summary.safety*.2)*100)/100;
  const mentorContribution = Math.round(mentor*.7*100)/100;
  const hrdContribution = Math.round(discipline*.3*100)/100;
  return { ...summary, mentor, discipline, mentorContribution, hrdContribution, final: Math.round((mentor*.7+discipline*.3)*100)/100 };
}
export function certificateBlockers(db: DB, id: string, now = new Date()) {
  const reasons: string[] = [];
  if (!evaluationOf(db,id)) reasons.push("Peserta belum dinilai oleh mentor.");
  if (attendanceSummary(db,id,now).percentage < 80) reasons.push("Kehadiran kurang dari 80%");
  if (db.logbooks.some(l => l.applicantId===id && (l.status==="Menunggu" || l.status==="Revisi"))) reasons.push("Masih ada logbook Menunggu/Revisi");
  return reasons;
}
export function mentorQuota(db: DB, mentorId: string, excludeId?: string) {
  const used = db.applicants.filter(a => a.id!==excludeId && a.status==="Diterima" && a.lifecycle!=="Selesai (Alumni)" && a.mentorId===mentorId).length;
  return { used, capacity: 5, full: used>=5 };
}
export function earlyWarnings(db: DB, mentorId?: string, now = new Date()) {
  return db.applicants.filter(a => a.status==="Diterima" && a.lifecycle!=="Selesai (Alumni)" && (!mentorId || a.mentorId===mentorId)).flatMap(a => {
    const alpha = attendanceSummary(db,a.id,now).alpha;
    const last = db.logbooks.filter(l => l.applicantId===a.id).map(l => l.date).sort().at(-1) ?? (a.startDate ? wibDate(new Date(a.startDate)) : wibDate(now));
    const overdue = Math.floor((new Date(`${wibDate(now)}T00:00:00Z`).getTime()-new Date(`${last}T00:00:00Z`).getTime())/DAY);
    const reasons = [...(alpha>=3 ? [`Alpha ${alpha} kali`] : []), ...(overdue>5 ? [`Logbook tertunggak ${overdue} hari`] : [])];
    return reasons.length ? [{ applicantId:a.id, name:a.name, reasons }] : [];
  });
}
export function leaveStatus(l: LeaveRequest) {
  if (l.mentorStatus==="Ditolak" || l.hrdStatus==="Ditolak") return "Ditolak";
  if (l.mentorStatus==="Disetujui" && l.hrdStatus==="Disetujui") return "Disetujui HRD - Sah";
  return "Menunggu Verifikasi";
}
export function addLeave(db: DB, input: Pick<LeaveRequest,"applicantId" | "kind" | "startDate" | "endDate" | "reason" | "attachment">, now = new Date()): DB {
  if (!input.reason.trim() || !input.startDate || !input.endDate || input.endDate<input.startDate) throw new Error("Periksa periode dan alasan izin");
  if (input.kind!=="Izin" && !input.attachment) throw new Error("Bukti surat wajib dilampirkan");
  return { ...db, leaves:[{...input,id:uid("IZN"),mentorStatus:"Menunggu",hrdStatus:"Menunggu",submittedAt:now.toISOString()},...db.leaves] };
}
export function reviewLeave(db: DB, id: string, role: Role, employeeId: string, approve: boolean, note = "", now = new Date()): DB {
  const l = db.leaves.find(x=>x.id===id); if (!l) throw new Error("Pengajuan tidak ditemukan");
  if (role==="mentor" && (!mentorParticipants(db,employeeId).some(a=>a.id===l.applicantId) || l.mentorStatus!=="Menunggu")) throw new Error("Bukan pengajuan bimbingan Anda atau sudah ditinjau");
  if (role==="hrd" && (l.mentorStatus!=="Disetujui" || l.hrdStatus!=="Menunggu")) throw new Error("Menunggu persetujuan mentor");
  return {...db, leaves:db.leaves.map(x=>x.id!==id?x:role==="mentor"?{...x,mentorStatus:approve?"Disetujui":"Ditolak",mentorNote:note,mentorReviewedAt:now.toISOString()}:{...x,hrdStatus:approve?"Disetujui":"Ditolak",hrdNote:note,hrdReviewedAt:now.toISOString()})};
}
