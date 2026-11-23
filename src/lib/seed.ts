import { averageScore, certificateNumber, DAY, distanceMeters, PG_GEOFENCE, predikatFor, workdays, collaborativeScore } from "./domain";
import { toISODate } from "./format";
import type {
  Applicant,
  ApplicantStatus,
  Attendance,
  DB,
  Evaluation,
  Logbook,
  Program,
  Unit,
} from "./types";

interface Row {
  id: string;
  name: string;
  nim: string;
  institution: string;
  major: string;
  program: Program;
  status: ApplicantStatus;
  appliedDaysAgo: number;
  unit?: Unit;
  mentorId?: string;
  startOffset?: number; // days relative to today (negative = past)
  durationDays?: number;
  safety?: "Lulus" | "Belum";
}

const ROWS: Row[] = [
  { id: "APL-001", name: "Nadia Putri Rahmawati", nim: "187221034", institution: "Universitas Airlangga", major: "S1 Kimia", program: "Magang Mandiri Mahasiswa", status: "Diterima", appliedDaysAgo: 148, unit: "Laboratorium", mentorId: "MTR002", startOffset: -135, durationDays: 165 },
  { id: "APL-002", name: "Aditya Pratama", nim: "5008211045", institution: "Institut Teknologi Sepuluh Nopember", major: "S1 Teknik Kimia", program: "Kerja Praktik (KP)", status: "Diterima", appliedDaysAgo: 140, unit: "Produksi II", mentorId: "MTR001", startOffset: -128, durationDays: 133 },
  { id: "APL-003", name: "Rizky Ramadhan", nim: "5007211102", institution: "Institut Teknologi Sepuluh Nopember", major: "S1 Teknik Mesin", program: "Magang Mandiri Mahasiswa", status: "Diterima", appliedDaysAgo: 128, unit: "Teknik & Pemeliharaan", mentorId: "MTR001", startOffset: -118, durationDays: 103 },
  { id: "APL-004", name: "Salsabila Aulia", nim: "0071234567", institution: "SMK Negeri 1 Gresik", major: "Kimia Industri", program: "PKL SMK", status: "Diterima", appliedDaysAgo: 115, unit: "K3 & Lingkungan", mentorId: "MTR002", startOffset: -100, durationDays: 180 },
  { id: "APL-005", name: "Reza Firmansyah", nim: "20051214033", institution: "Universitas Negeri Surabaya", major: "S1 Ilmu Komunikasi", program: "Magang Mandiri Mahasiswa", status: "Ditolak", appliedDaysAgo: 95 },
  { id: "APL-006", name: "Dimas Saputra", nim: "21050524012", institution: "Universitas Negeri Surabaya", major: "S1 Ilmu Komunikasi", program: "Penelitian / Skripsi", status: "Diterima", appliedDaysAgo: 70, unit: "Komunikasi", mentorId: "MTR002", startOffset: -55, durationDays: 120 },
  { id: "APL-007", name: "Intan Permata Sari", nim: "205060700111023", institution: "Universitas Brawijaya", major: "S1 Teknik Industri", program: "Kerja Praktik (KP)", status: "Diterima", appliedDaysAgo: 60, unit: "Administrasi & Keuangan", mentorId: "MTR001", startOffset: -45, durationDays: 150 },
  { id: "APL-008", name: "Laila Maharani", nim: "2031110056", institution: "Politeknik Negeri Malang", major: "D3 Administrasi Bisnis", program: "Penelitian / Skripsi", status: "Ditolak", appliedDaysAgo: 40 },
  { id: "APL-009", name: "Fajar Hidayat", nim: "2141220087", institution: "Politeknik Negeri Malang", major: "D3 Teknik Kimia", program: "Kerja Praktik (KP)", status: "Diterima", appliedDaysAgo: 25, unit: "Produksi II", mentorId: "MTR001", startOffset: 5, durationDays: 90, safety: "Belum" },
  { id: "APL-010", name: "Bagus Wicaksono", nim: "2141160034", institution: "Politeknik Negeri Malang", major: "D3 Teknik Mesin", program: "Kerja Praktik (KP)", status: "Dalam Review", appliedDaysAgo: 18 },
  { id: "APL-011", name: "Putri Ayu Lestari", nim: "21040674055", institution: "Universitas Negeri Surabaya", major: "S1 Manajemen", program: "Penelitian / Skripsi", status: "Dalam Review", appliedDaysAgo: 12 },
  { id: "APL-012", name: "Muhammad Rafi Alfarizi", nim: "215060400111045", institution: "Universitas Brawijaya", major: "S1 Teknik Kimia", program: "Magang Mandiri Mahasiswa", status: "Menunggu", appliedDaysAgo: 6 },
  { id: "APL-013", name: "Anisa Nur Fadhilah", nim: "041911333021", institution: "Universitas Airlangga", major: "S1 Akuntansi", program: "Penelitian / Skripsi", status: "Menunggu", appliedDaysAgo: 3 },
  { id: "APL-014", name: "Yoga Prasetyo", nim: "0069876543", institution: "SMK Negeri 1 Gresik", major: "Teknik Pemesinan", program: "PKL SMK", status: "Menunggu", appliedDaysAgo: 2 },
  { id: "APL-015", name: "Dewi Kartika Sari", nim: "5009211120", institution: "Institut Teknologi Sepuluh Nopember", major: "S1 Teknik Lingkungan", program: "Kerja Praktik (KP)", status: "Menunggu", appliedDaysAgo: 1 },
];

const LOGS: [string, number, string, string, number, "Menunggu" | "Disetujui"][] = [
  ["APL-002", 3, "Monitoring parameter operasi unit amoniak", "Mencatat tekanan & temperatur reaktor sintesis tiap 2 jam bersama operator shift pagi, lalu membandingkan dengan batas desain.", 8, "Disetujui"],
  ["APL-002", 1, "Studi P&ID unit urea Pabrik II", "Mempelajari diagram P&ID unit urea dan membuat ringkasan aliran proses utama untuk presentasi mingguan.", 7, "Menunggu"],
  ["APL-007", 2, "Rekap biaya pemeliharaan triwulan III", "Merekap realisasi biaya pemeliharaan per departemen dan menyusun grafik varians terhadap anggaran.", 8, "Disetujui"],
  ["APL-007", 0, "Verifikasi dokumen pengadaan barang", "Membantu verifikasi kelengkapan dokumen PO dan BAST vendor di sistem SAP bersama staf keuangan.", 7, "Menunggu"],
  ["APL-001", 2, "Analisis kadar N pada sampel NPK", "Melakukan analisis kadar nitrogen metode Kjeldahl pada 6 sampel produk NPK Phonska.", 8, "Disetujui"],
  ["APL-001", 1, "Kalibrasi alat spektrofotometer", "Mendampingi analis melakukan kalibrasi spektrofotometer UV-Vis dan mendokumentasikan hasilnya.", 6, "Menunggu"],
  ["APL-004", 3, "Inspeksi APD area Pabrik II", "Mengikuti safety patrol, mencatat temuan pemakaian APD dan unsafe condition di area kerja.", 8, "Disetujui"],
  ["APL-004", 0, "Penyusunan JSA pekerjaan di ketinggian", "Menyusun draft Job Safety Analysis untuk pekerjaan perbaikan pipa di ketinggian 6 meter.", 7, "Menunggu"],
  ["APL-006", 1, "Liputan kegiatan CSR Desa Binaan", "Meliput kegiatan penyuluhan pertanian di desa binaan dan menulis draft berita untuk portal internal.", 8, "Menunggu"],
  ["APL-006", 0, "Desain konten media sosial K3", "Membuat 3 desain carousel kampanye budaya K3 untuk akun media sosial perusahaan.", 6, "Menunggu"],
];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function createSeed(now = new Date()): DB {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0);
  const ago = (days: number, hour = 9) => {
    const d = new Date(today.getTime() - days * DAY);
    d.setHours(hour, (days * 7) % 60);
    return d;
  };

  const applicants: Applicant[] = ROWS.map((r, i) => {
    const appliedAt = ago(r.appliedDaysAgo, 8 + (i % 8)).toISOString();
    const accepted = r.status === "Diterima";
    const start = accepted ? new Date(today.getTime() + (r.startOffset ?? 0) * DAY) : undefined;
    const end = start ? new Date(start.getTime() + (r.durationDays ?? 90) * DAY) : undefined;
    const slug = (r.name.split(" ")[0] ?? "peserta").toLowerCase();
    return {
      id: r.id,
      name: r.name,
      nim: r.nim,
      institution: r.institution,
      major: r.major,
      program: r.program,
      email: `${slug}.${r.nim.slice(-4)}@student.ac.id`,
      phone: `08${(1234567890 + i * 7919).toString().slice(0, 10)}`,
      appliedAt,
      status: r.status,
      docs: {
        ktm: { fileName: `KTM_${slug}.pdf`, sizeKb: 320 + i * 11 },
        transkrip: { fileName: `Transkrip_${slug}.pdf`, sizeKb: 540 + i * 17 },
        surat: { fileName: `Surat_Pengantar_${slug}.pdf`, sizeKb: 210 + i * 9 },
      },
      unit: accepted ? r.unit : undefined,
      mentorId: accepted ? r.mentorId : undefined,
      startDate: start?.toISOString(),
      endDate: end?.toISOString(),
      safetyInduction: accepted ? (r.safety ?? "Lulus") : "Belum",
      safetyDate:
        accepted && (r.safety ?? "Lulus") === "Lulus" && start
          ? new Date(start.getTime() - 2 * DAY).toISOString()
          : undefined,
      updatedAt: appliedAt,
      lifecycle: r.id === "APL-003" ? "Selesai (Alumni)" : "Aktif",
      safetyScore: accepted && r.safety !== "Belum" ? 100 : 0,
      researchTopic: r.program === "Penelitian / Skripsi" ? "Analisis efisiensi proses dan pengembangan layanan PT Petrokimia Gresik" : undefined,
    };
  });

  const logbooks: Logbook[] = LOGS.map(([applicantId, daysAgo, title, description, hours, status], i) => {
    const submitted = ago(daysAgo, 16);
    submitted.setMinutes(10 + i * 4);
    return {
      id: `LOG-${String(i + 1).padStart(3, "0")}`,
      applicantId,
      date: toISODate(ago(daysAgo)),
      title,
      description,
      hours,
      status,
      mentorNote: status === "Disetujui" ? "Bagus, pertahankan ketelitian pencatatan." : undefined,
      submittedAt: submitted.toISOString(),
      reviewedAt: status === "Disetujui" ? ago(Math.max(daysAgo - 1, 0), 18).toISOString() : undefined,
    };
  });

  const rnd = seededRandom(42);
  const attendance: Attendance[] = [];
  let n = 0;
  for (const a of applicants.filter(a => a.status === "Diterima")) {
    const days = workdays(a,now);
    for (const [index,date] of days.entries()) {
      if (a.id === "APL-006" && index % 4 === 0) continue;
      const lat = PG_GEOFENCE.lat + (rnd()-.5)*.001;
      const lng = PG_GEOFENCE.lng + (rnd()-.5)*.001;
      attendance.push({id:`ATT-${String(++n).padStart(4,"0")}`,applicantId:a.id,date,checkIn:index%5===0?"07:25":"07:05",checkOut:index%7===0?"15:45":"16:00",lat,lng,distanceM:distanceMeters(lat,lng)});
    }
  }

  const mkEval = (
    applicantId: string,
    mentorId: string,
    s: [number, number, number, number],
    notes: string,
    daysAgo: number,
  ): Evaluation => {
    const scores = { teknis: s[0], disiplin: s[1], kerjasama: s[2], k3: s[3] };
    const average = averageScore(scores);
    return {
      applicantId,
      mentorId,
      ...scores,
      average,
      predikat: predikatFor(average),
      notes,
      evaluatedAt: ago(daysAgo, 15).toISOString(),
    };
  };

  const evaluations: Evaluation[] = [
    mkEval("APL-003", "MTR001", [88, 90, 86, 92], "Inisiatif tinggi dalam inspeksi rotating equipment.", 14),
    mkEval("APL-002", "MTR001", [82, 85, 80, 88], "Pemahaman proses baik, perlu ditingkatkan dalam presentasi.", 1),
  ];

  const issued = ago(12, 10);
  const db: DB = {
    version: 1,
    applicants,
    logbooks,
    attendance,
    evaluations,
    leaves: [
      { id:"IZN-001", applicantId:"APL-002", kind:"Sakit", startDate:toISODate(ago(2)), endDate:toISODate(ago(1)), reason:"Istirahat sesuai anjuran dokter", attachment:{fileName:"Surat_Dokter_Demo.pdf",demo:true}, mentorStatus:"Menunggu",hrdStatus:"Menunggu",submittedAt:ago(3).toISOString() },
      { id:"IZN-002", applicantId:"APL-007", kind:"Dispensasi Akademik", startDate:toISODate(ago(1)), endDate:toISODate(ago(1)), reason:"Seminar wajib kampus", attachment:{fileName:"Surat_Dispensasi_Kampus_Demo.pdf",demo:true}, mentorStatus:"Menunggu",hrdStatus:"Menunggu",submittedAt:ago(2).toISOString() },
      { id:"IZN-003", applicantId:"APL-004", kind:"Dispensasi Akademik", startDate:toISODate(ago(0)), endDate:toISODate(ago(0)), reason:"Ujian kompetensi sekolah", attachment:{fileName:"Surat_Dispensasi_SMK_Demo.pdf",demo:true}, mentorStatus:"Menunggu",hrdStatus:"Menunggu",submittedAt:ago(1).toISOString() },
      { id:"IZN-004", applicantId:"APL-006", kind:"Izin", startDate:toISODate(ago(4)), endDate:toISODate(ago(4)), reason:"Keperluan keluarga", mentorStatus:"Menunggu",hrdStatus:"Menunggu",submittedAt:ago(5).toISOString() },
    ],
    certificates: [
      { applicantId: "APL-003", number: certificateNumber(1, issued), issuedAt: issued.toISOString(), issuedBy: "HRD001" },
    ],
  };
  db.evaluations = db.evaluations.map(e => { const average = collaborativeScore(db,e.applicantId,e,now).final; return {...e,average,predikat:predikatFor(average)}; });
  return db;
}
