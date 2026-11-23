import type { Json, Tables, TablesInsert } from "@/integrations/supabase/types";

import type {
  Applicant,
  ApplicantDocs,
  ApplicantStatus,
  Attendance,
  Certificate,
  DB,
  Evaluation,
  Logbook,
  LeaveRequest,
  LogbookStatus,
  Predikat,
  Program,
  Unit,
} from "./types";

/**
 * Pure mappers between the app model (camelCase) and database rows (snake_case).
 * Kept free of any client import so tests and scripts can use them.
 */
const opt = <T>(v: T | null | undefined) => (v ?? undefined) as T | undefined;

export function applicantToRow(a: Applicant): TablesInsert<"applicants"> {
  return {
    id: a.id,
    name: a.name,
    nim: a.nim,
    institution: a.institution,
    major: a.major,
    program: a.program,
    email: a.email,
    phone: a.phone,
    applied_at: a.appliedAt,
    status: a.status,
    docs: a.docs as unknown as Json,
    unit: a.unit ?? null,
    mentor_id: a.mentorId ?? null,
    start_date: a.startDate ?? null,
    end_date: a.endDate ?? null,
    safety_induction: a.safetyInduction,
    safety_date: a.safetyDate ?? null,
    status_note: a.statusNote ?? null,
    updated_at: a.updatedAt,
    research_topic: a.researchTopic ?? null,
    safety_score: a.safetyScore ?? (a.safetyInduction === "Lulus" ? 100 : 0),
    lifecycle: a.lifecycle ?? "Aktif",
  };
}

export function applicantFromRow(r: Tables<"applicants">): Applicant {
  return {
    id: r.id,
    name: r.name,
    nim: r.nim,
    institution: r.institution,
    major: r.major,
    program: r.program as Program,
    email: r.email,
    phone: r.phone,
    appliedAt: r.applied_at,
    status: r.status as ApplicantStatus,
    docs: { ktm: null, transkrip: null, surat: null, ...(r.docs as unknown as Partial<ApplicantDocs>) },
    unit: opt(r.unit) as Unit | undefined,
    mentorId: opt(r.mentor_id),
    startDate: opt(r.start_date),
    endDate: opt(r.end_date),
    safetyInduction: r.safety_induction === "Lulus" ? "Lulus" : "Belum",
    safetyDate: opt(r.safety_date),
    statusNote: opt(r.status_note),
    updatedAt: r.updated_at,
    researchTopic: opt(r.research_topic),
    safetyScore: r.safety_score,
    lifecycle: r.lifecycle === "Selesai (Alumni)" ? "Selesai (Alumni)" : "Aktif",
  };
}

export function logbookToRow(l: Logbook): TablesInsert<"logbooks"> {
  return {
    id: l.id,
    applicant_id: l.applicantId,
    date: l.date,
    title: l.title,
    description: l.description,
    hours: l.hours,
    status: l.status,
    mentor_note: l.mentorNote ?? null,
    submitted_at: l.submittedAt,
    reviewed_at: l.reviewedAt ?? null,
  };
}

export function logbookFromRow(r: Tables<"logbooks">): Logbook {
  return {
    id: r.id,
    applicantId: r.applicant_id,
    date: r.date,
    title: r.title,
    description: r.description,
    hours: Number(r.hours),
    status: r.status as LogbookStatus,
    mentorNote: opt(r.mentor_note),
    submittedAt: r.submitted_at,
    reviewedAt: opt(r.reviewed_at),
  };
}

export function attendanceToRow(a: Attendance): TablesInsert<"attendance"> {
  return {
    id: a.id,
    applicant_id: a.applicantId,
    date: a.date,
    check_in: a.checkIn,
    check_out: a.checkOut ?? null,
    lat: a.lat,
    lng: a.lng,
    distance_m: a.distanceM,
  };
}

export function attendanceFromRow(r: Tables<"attendance">): Attendance {
  return {
    id: r.id,
    applicantId: r.applicant_id,
    date: r.date,
    checkIn: r.check_in,
    checkOut: opt(r.check_out),
    lat: r.lat,
    lng: r.lng,
    distanceM: r.distance_m,
  };
}

export function evaluationToRow(e: Evaluation): TablesInsert<"evaluations"> {
  return {
    applicant_id: e.applicantId,
    mentor_id: e.mentorId,
    teknis: e.teknis,
    disiplin: e.disiplin,
    kerjasama: e.kerjasama,
    k3: e.k3,
    average: e.average,
    predikat: e.predikat,
    notes: e.notes,
    evaluated_at: e.evaluatedAt,
  };
}

export function evaluationFromRow(r: Tables<"evaluations">): Evaluation {
  return {
    applicantId: r.applicant_id,
    mentorId: r.mentor_id,
    teknis: r.teknis,
    disiplin: r.disiplin,
    kerjasama: r.kerjasama,
    k3: r.k3,
    average: Number(r.average),
    predikat: r.predikat as Predikat,
    notes: r.notes,
    evaluatedAt: r.evaluated_at,
  };
}

export function certificateToRow(c: Certificate): TablesInsert<"certificates"> {
  return { applicant_id: c.applicantId, number: c.number, issued_at: c.issuedAt, issued_by: c.issuedBy };
}

export function certificateFromRow(r: Tables<"certificates">): Certificate {
  return { applicantId: r.applicant_id, number: r.number, issuedAt: r.issued_at, issuedBy: r.issued_by };
}

/** Full snapshot payload (used by "Reset data demo"). */
export function dbToRows(db: DB) {
  return {
    applicants: db.applicants.map(applicantToRow),
    logbooks: db.logbooks.map(logbookToRow),
    attendance: db.attendance.map(attendanceToRow),
    evaluations: db.evaluations.map(evaluationToRow),
    certificates: db.certificates.map(certificateToRow),
    leave_requests: db.leaves.map(leaveToRow),
  };
}

export function leaveToRow(l: LeaveRequest): TablesInsert<"leave_requests"> {
  return { id:l.id, applicant_id:l.applicantId, kind:l.kind, start_date:l.startDate, end_date:l.endDate, reason:l.reason, attachment:l.attachment as unknown as Json ?? null, mentor_status:l.mentorStatus, hrd_status:l.hrdStatus, mentor_note:l.mentorNote ?? null, hrd_note:l.hrdNote ?? null, submitted_at:l.submittedAt, mentor_reviewed_at:l.mentorReviewedAt ?? null, hrd_reviewed_at:l.hrdReviewedAt ?? null };
}
export function leaveFromRow(r: Tables<"leave_requests">): LeaveRequest {
  return { id:r.id, applicantId:r.applicant_id, kind:r.kind as LeaveRequest["kind"], startDate:r.start_date, endDate:r.end_date, reason:r.reason, attachment:r.attachment ? r.attachment as unknown as LeaveRequest["attachment"] : undefined, mentorStatus:r.mentor_status as LeaveRequest["mentorStatus"], hrdStatus:r.hrd_status as LeaveRequest["hrdStatus"], mentorNote:opt(r.mentor_note), hrdNote:opt(r.hrd_note), submittedAt:r.submitted_at, mentorReviewedAt:opt(r.mentor_reviewed_at), hrdReviewedAt:opt(r.hrd_reviewed_at) };
}
