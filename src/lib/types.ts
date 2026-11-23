export type Role = "hrd" | "mentor";

export interface Employee {
  id: string;
  name: string;
  role: Role;
  roleLabel: string;
  unit: string;
}

export const APPLICANT_STATUSES = ["Menunggu", "Dalam Review", "Diterima", "Ditolak"] as const;
export type ApplicantStatus = (typeof APPLICANT_STATUSES)[number];

export const PROGRAMS = ["PKL SMK", "Kerja Praktik (KP)", "Magang Mandiri Mahasiswa", "Penelitian / Skripsi"] as const;
export type Program = (typeof PROGRAMS)[number];

export const UNITS = [
  "Produksi II",
  "Teknik & Pemeliharaan",
  "K3 & Lingkungan",
  "Administrasi & Keuangan",
  "Komunikasi",
  "Laboratorium",
] as const;
export type Unit = (typeof UNITS)[number];

export const INSTITUTIONS = [
  "Universitas Airlangga",
  "Institut Teknologi Sepuluh Nopember",
  "Universitas Negeri Surabaya",
  "Universitas Brawijaya",
  "Politeknik Negeri Malang",
  "SMK Negeri 1 Gresik",
] as const;

export interface UploadedDoc {
  fileName: string;
  sizeKb: number;
}

export interface ApplicantDocs {
  ktm: UploadedDoc | null;
  transkrip: UploadedDoc | null;
  surat: UploadedDoc | null;
}

export interface Applicant {
  id: string;
  name: string;
  nim: string;
  institution: string;
  major: string;
  program: Program;
  email: string;
  phone: string;
  appliedAt: string;
  status: ApplicantStatus;
  docs: ApplicantDocs;
  unit?: Unit | undefined;
  mentorId?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  safetyInduction: "Lulus" | "Belum";
  safetyDate?: string | undefined;
  statusNote?: string | undefined;
  researchTopic?: string | undefined;
  safetyScore?: number | undefined;
  lifecycle?: "Aktif" | "Selesai (Alumni)" | undefined;
  updatedAt: string;
}

export type LogbookStatus = "Menunggu" | "Disetujui" | "Revisi";

export interface Logbook {
  id: string;
  applicantId: string;
  date: string;
  title: string;
  description: string;
  hours: number;
  status: LogbookStatus;
  mentorNote?: string | undefined;
  submittedAt: string;
  reviewedAt?: string | undefined;
}

export interface Attendance {
  id: string;
  applicantId: string;
  date: string; // yyyy-mm-dd
  checkIn: string; // HH:mm
  checkOut?: string | undefined;
  lat: number;
  lng: number;
  distanceM: number;
}

export type Predikat = "Sangat Baik" | "Baik" | "Cukup";

export interface EvaluationScores {
  teknis: number;
  disiplin: number;
  kerjasama: number;
  k3: number;
}

export interface Evaluation extends EvaluationScores {
  applicantId: string;
  mentorId: string;
  average: number;
  predikat: Predikat;
  notes: string;
  evaluatedAt: string;
}

export interface Certificate {
  applicantId: string;
  number: string;
  issuedAt: string;
  issuedBy: string;
}

export interface DB {
  version: 1;
  applicants: Applicant[];
  logbooks: Logbook[];
  attendance: Attendance[];
  evaluations: Evaluation[];
  certificates: Certificate[];
  leaves: LeaveRequest[];
}

export type LeaveKind = "Izin" | "Sakit" | "Dispensasi Akademik";
export interface LeaveEvidence { fileName: string; path?: string; demo?: boolean; }
export interface LeaveRequest {
  id: string; applicantId: string; kind: LeaveKind; startDate: string; endDate: string; reason: string;
  attachment?: LeaveEvidence | undefined;
  mentorStatus: "Menunggu" | "Disetujui" | "Ditolak";
  hrdStatus: "Menunggu" | "Disetujui" | "Ditolak";
  mentorNote?: string | undefined; hrdNote?: string | undefined;
  submittedAt: string; mentorReviewedAt?: string | undefined; hrdReviewedAt?: string | undefined;
}
