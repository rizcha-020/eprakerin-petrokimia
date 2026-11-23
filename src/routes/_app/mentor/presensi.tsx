import { createFileRoute } from "@tanstack/react-router";
import { AttendanceWorkspace } from "@/components/app/attendance-workspace";
export const Route = createFileRoute("/_app/mentor/presensi")({
  head: () => ({ meta: [
    { title: "Presensi & Izin Mentor — e-Prakerin PT Petrokimia Gresik" },
    { name: "description", content: "Presensi dan persetujuan izin tahap pertama peserta bimbingan Magang Mandiri." },
    { property: "og:title", content: "Presensi & Izin Mentor — e-Prakerin PT Petrokimia Gresik" },
    { property: "og:description", content: "Rekap kehadiran dan perizinan peserta bimbingan." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: AttendanceWorkspace,
});
