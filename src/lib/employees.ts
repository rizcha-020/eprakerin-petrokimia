import type { Employee } from "./types";

/** Internal accounts directory (names/units for display). Sign-in itself goes through Lovable Cloud auth. */
export const EMPLOYEES: Employee[] = [
  {
    id: "HRD001",
    name: "Budi Santoso",
    role: "hrd",
    roleLabel: "Admin HRD",
    unit: "Learning & Development",
  },
  {
    id: "MTR001",
    name: "Ir. Ahmad Fauzi",
    role: "mentor",
    roleLabel: "Mentor Lapangan",
    unit: "Produksi II",
  },
  {
    id: "MTR002",
    name: "Siti Aminah, S.T.",
    role: "mentor",
    roleLabel: "Mentor Lapangan",
    unit: "K3 & Lingkungan",
  },
];

export const MENTORS = EMPLOYEES.filter((e) => e.role === "mentor");

export function findEmployee(id: string | undefined | null) {
  if (!id) return undefined;
  return EMPLOYEES.find((e) => e.id === id.trim().toUpperCase());
}

export function mentorName(id: string | undefined) {
  return findEmployee(id)?.name ?? "—";
}

/** ID Karyawan -> internal sign-in email used by Cloud auth. */
export function employeeEmail(id: string) {
  return `${id.trim().toLowerCase()}@karyawan.eprakerin.id`;
}

/** Cloud auth needs >= 6 characters, so the typed password is wrapped deterministically. */
export function authPassword(password: string) {
  return `ePrakerin::${password}`;
}
