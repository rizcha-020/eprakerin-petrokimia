import { describe, expect, it } from "vitest";

import {
  addApplicant,
  decideApplicant,
  hrdStats,
  issueCertificate,
  mentorParticipants,
  mentorStats,
  predikatFor,
  reviewLogbook,
  saveEvaluation,
  validateDecision,
  certificateSlug,
  participantChecklist,
  participantJourney,
} from "@/lib/domain";
import { authPassword, employeeEmail } from "@/lib/employees";
import { createSeed } from "@/lib/seed";

const NOW = new Date("2026-11-11T10:00:00");
const doc = { fileName: "a.pdf", sizeKb: 10 };

describe("Login dengan ID Karyawan", () => {
  it("memetakan ID Karyawan ke email login internal (tidak peka huruf besar)", () => {
    expect(employeeEmail(" hrd001 ")).toBe(employeeEmail("HRD001"));
  });
  it("password demo 123 memenuhi panjang minimal akun", () => {
    expect(authPassword("123").length).toBeGreaterThanOrEqual(6);
    expect(authPassword("123")).not.toBe(authPassword("1234"));
  });
});

describe("Seed data", () => {
  it("berisi 15 pendaftar dan 10 logbook", () => {
    const db = createSeed(NOW);
    expect(db.applicants).toHaveLength(15);
    expect(db.logbooks).toHaveLength(10);
  });
});

describe("Predikat evaluasi", () => {
  it("85 = Sangat Baik", () => expect(predikatFor(85)).toBe("Sangat Baik"));
  it("84.99 = Baik", () => expect(predikatFor(84.99)).toBe("Baik"));
  it("70 = Baik", () => expect(predikatFor(70)).toBe("Baik"));
  it("69.99 = Cukup", () => expect(predikatFor(69.99)).toBe("Cukup"));
});

describe("Statistik dinamis", () => {
  it("pendaftaran baru menambah Total Pendaftar dan Menunggu Verifikasi", () => {
    const db = createSeed(NOW);
    const before = hrdStats(db, NOW);
    const next = addApplicant(
      db,
      {
        name: "Uji Coba",
        nim: "123456",
        institution: "Universitas Airlangga",
        major: "Kimia",
        program: "Magang Mandiri Mahasiswa",
        email: "a@b.id",
        phone: "081234567890",
        docs: { ktm: doc, transkrip: doc, surat: doc },
      },
      NOW,
    );
    const after = hrdStats(next, NOW);
    expect(after.total).toBe(before.total + 1);
    expect(after.waiting).toBe(before.waiting + 1);
  });
});

describe("Keputusan seleksi", () => {
  it("Diterima tanpa unit kerja ditolak", () => {
    expect(validateDecision({ status: "Diterima", mentorId: "MTR001", startDate: "2026-11-20" })).not.toBeNull();
  });
  it("Diterima tanpa mentor ditolak", () => {
    expect(validateDecision({ status: "Diterima", unit: "Laboratorium", startDate: "2026-11-20" })).not.toBeNull();
  });
  it("Diterima dengan unit & mentor masuk ke daftar bimbingan mentor tersebut", () => {
    const db = createSeed(NOW);
    const next = decideApplicant(db, "APL-012", { status: "Diterima", unit: "Laboratorium", mentorId: "MTR002", startDate: "2026-11-20" }, NOW);
    expect(mentorParticipants(next, "MTR002").some((a) => a.id === "APL-012")).toBe(true);
    expect(hrdStats(next, NOW).active).toBe(hrdStats(db, NOW).active + 1);
  });
});

describe("Akses mentor", () => {
  it("MTR001 hanya melihat peserta yang ditugaskan kepadanya", () => {
    const db = createSeed(NOW);
    const mine = mentorParticipants(db, "MTR001");
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((a) => a.mentorId === "MTR001")).toBe(true);
  });
  it("mentor tidak bisa menilai peserta mentor lain", () => {
    const db = createSeed(NOW);
    expect(() => saveEvaluation(db, "APL-001", "MTR001", { teknis: 90, disiplin: 90, kerjasama: 90, k3: 90 }, "")).toThrow();
  });
  it("menyetujui logbook mengurangi Logbook Menunggu", () => {
    const db = createSeed(NOW);
    const pending = db.logbooks.find((l) => l.status === "Menunggu" && l.applicantId === "APL-002")!;
    const next = reviewLogbook(db, pending.id, "Disetujui", "", NOW);
    expect(mentorStats(next, "MTR001", NOW).pendingLogbooks).toBe(mentorStats(db, "MTR001", NOW).pendingLogbooks - 1);
  });
  it("minta revisi tanpa catatan ditolak", () => {
    const db = createSeed(NOW);
    const pending = db.logbooks.find((l) => l.status === "Menunggu")!;
    expect(() => reviewLogbook(db, pending.id, "Revisi", "  ", NOW)).toThrow();
  });
});

describe("Sertifikat", () => {
  it("evaluasi mentor membuat peserta siap terbit, lalu terbit menambah Sertifikat Terbit", () => {
    const db = createSeed(NOW);
    const evaluated = saveEvaluation(db, "APL-007", "MTR001", { teknis: 80, disiplin: 90, kerjasama: 85, k3: 85 }, "", NOW);
    expect(evaluated.evaluations.find((e) => e.applicantId === "APL-007")?.average).toBe(87.59);
    const cleared = { ...evaluated, logbooks: evaluated.logbooks.map(l => l.applicantId === "APL-007" ? { ...l, status: "Disetujui" as const } : l) };
    const issued = issueCertificate(cleared, "APL-007", "HRD001", NOW);
    expect(hrdStats(issued, NOW).certificates).toBe(hrdStats(db, NOW).certificates + 1);
  });
  it("peserta belum dinilai tidak bisa diterbitkan sertifikat", () => {
    const db = createSeed(NOW);
    expect(() => issueCertificate(db, "APL-007", "HRD001", NOW)).toThrow();
  });
});

describe("Detail peserta", () => {
  const base = createSeed(NOW);
  const accepted = base.applicants.find((a) => a.status === "Diterima" && a.safetyInduction === "Lulus")!;
  const waiting = base.applicants.find((a) => a.status === "Menunggu")!;

  it("checklist: akses area kerja 'Menunggu HRD' bila lulus K3 tetapi belum mulai", () => {
    const future = { ...accepted, startDate: "2027-01-01T00:00:00.000Z" };
    const item = participantChecklist(future, NOW).find((i) => i.label === "Persetujuan akses area kerja")!;
    expect(item.status).toBe("Menunggu HRD");
  });
  it("checklist: pendaftar baru belum terverifikasi dan belum ikut safety induction", () => {
    const list = participantChecklist(waiting, NOW);
    expect(list.find((i) => i.label === "Surat pernyataan")!.state).toBe("pending");
    expect(list.find((i) => i.label === "Safety induction online")!.status).toBe("Belum mengikuti");
  });
  it("stepper: pendaftar menunggu berada di tahap Verifikasi HRD", () => {
    const steps = participantJourney(base, waiting, NOW);
    expect(steps[1]!.state).toBe("active");
    expect(steps.slice(2).every((s) => s.state === "upcoming")).toBe(true);
  });
  it("stepper: sertifikat terbit menandai tahap terakhir Selesai", () => {
    const cert = base.certificates[0]!;
    const a = base.applicants.find((x) => x.id === cert.applicantId)!;
    expect(participantJourney(base, a, NOW)[5]!.state).toBe("done");
  });
  it("stepper: pendaftar ditolak menandai Verifikasi HRD sebagai ditolak", () => {
    expect(participantJourney(base, { ...waiting, status: "Ditolak" }, NOW)[1]!.state).toBe("rejected");
  });
});

describe("Verifikasi sertifikat", () => {
  it("mengubah nomor sertifikat menjadi slug URL", () => {
    expect(certificateSlug("001/PG-LnD/MAG/XI/2026")).toBe("001-PG-LnD-MAG-XI-2026");
  });
});
