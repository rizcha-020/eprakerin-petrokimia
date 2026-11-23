import { createFileRoute } from "@tanstack/react-router";
import { AttendanceWorkspace } from "@/components/app/attendance-workspace";

export const Route = createFileRoute("/_app/_hrd/presensi")({
  head: () => ({
    meta: [
      { title: "Presensi GPS — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Monitoring presensi peserta magang berbasis lokasi GPS dan geofence area pabrik." },
      { property: "og:title", content: "Presensi GPS — e-Prakerin" },
      { property: "og:description", content: "Monitoring presensi peserta magang berbasis lokasi GPS dan geofence area pabrik." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AttendanceWorkspace,
});
