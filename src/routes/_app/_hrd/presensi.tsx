import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, MapPin, MapPinOff, UserX } from "lucide-react";
import { useMemo, useState } from "react";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { acceptedParticipants, isInsideGeofence, isRunning, PG_GEOFENCE } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { useDB } from "@/lib/store";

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
  component: PresensiPage,
});

function PresensiPage() {
  const db = useDB();
  const dates = useMemo(() => [...new Set(db.attendance.map((a) => a.date))].sort().reverse(), [db.attendance]);
  const [date, setDate] = useState(dates[0] ?? "");
  const day = db.attendance.filter((a) => a.date === date);
  const running = acceptedParticipants(db).filter((a) => isRunning(a, new Date(`${date}T12:00:00`)));
  const absent = running.filter((a) => !day.some((d) => d.applicantId === a.id));
  const valid = day.filter((d) => isInsideGeofence(d.distanceM));
  const byId = new Map(db.applicants.map((a) => [a.id, a]));

  // Plot: 1 unit SVG = 10 m, geofence radius 500 m → r = 50
  const scale = 0.1;
  return (
    <>
      <PageHeader
        title="Presensi GPS"
        description={`Validasi kehadiran berdasarkan radius ${PG_GEOFENCE.radiusM} m dari titik pusat area pabrik.`}
        actions={
          <Select value={date} onValueChange={setDate}>
            <SelectTrigger className="h-10 w-56 bg-card">
              <SelectValue placeholder="Pilih tanggal" />
            </SelectTrigger>
            <SelectContent>
              {dates.map((d) => (
                <SelectItem key={d} value={d}>
                  {formatDate(d)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Hadir" value={day.length} icon={MapPin} tone="primary" hint={`dari ${running.length} peserta berjalan`} />
        <StatCard label="Lokasi Valid" value={valid.length} icon={CheckCircle2} tone="brand" hint="Di dalam geofence" delay={60} />
        <StatCard label="Di Luar Radius" value={day.length - valid.length} icon={MapPinOff} tone="danger" hint="Perlu klarifikasi" delay={120} />
        <StatCard label="Belum Presensi" value={absent.length} icon={UserX} tone="gold" hint={absent.map((a) => a.name.split(" ")[0]).join(", ") || "Semua sudah hadir"} delay={180} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface animate-rise p-5">
          <h2 className="font-bold">Peta Geofence</h2>
          <p className="text-xs text-muted-foreground">Sebaran titik check-in terhadap area pabrik</p>
          <svg viewBox="-80 -80 160 160" className="mt-4 w-full">
            <circle r="78" fill="var(--muted)" />
            <circle r={PG_GEOFENCE.radiusM * scale} fill="var(--primary-soft)" stroke="var(--primary)" strokeDasharray="3 2" strokeWidth="0.8" />
            <circle r={(PG_GEOFENCE.radiusM * scale) / 2} fill="none" stroke="var(--primary)" strokeOpacity="0.3" strokeWidth="0.5" />
            <line x1="-78" x2="78" y1="0" y2="0" stroke="var(--border)" strokeWidth="0.4" />
            <line y1="-78" y2="78" x1="0" x2="0" stroke="var(--border)" strokeWidth="0.4" />
            <circle r="3" fill="var(--brand)" />
            {day.map((d) => {
              const dx = (d.lng - PG_GEOFENCE.lng) * 111_320 * Math.cos((PG_GEOFENCE.lat * Math.PI) / 180) * scale;
              const dy = -(d.lat - PG_GEOFENCE.lat) * 111_320 * scale;
              const ok = isInsideGeofence(d.distanceM);
              return (
                <g key={d.id}>
                  <circle cx={dx} cy={dy} r="3.2" fill={ok ? "var(--primary)" : "var(--danger)"} stroke="var(--card)" strokeWidth="1">
                    <title>
                      {byId.get(d.applicantId)?.name} · {d.distanceM} m
                    </title>
                  </circle>
                </g>
              );
            })}
          </svg>
          <div className="mt-3 flex justify-center gap-4 text-xs">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" /> Valid</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-danger" /> Di luar radius</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand" /> Pusat</span>
          </div>
        </div>

        <div className="surface animate-rise overflow-hidden lg:col-span-2">
          <div className="p-5">
            <h2 className="font-bold">Log Presensi · {formatDate(date)}</h2>
            <p className="text-xs text-muted-foreground">Data check-in / check-out peserta</p>
          </div>
          {day.length === 0 ? (
            <EmptyState title="Belum ada presensi" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                    <th className="px-5 py-3">Peserta</th>
                    <th className="px-3 py-3">Masuk</th>
                    <th className="px-3 py-3">Pulang</th>
                    <th className="px-3 py-3">Koordinat</th>
                    <th className="px-3 py-3">Jarak</th>
                    <th className="px-5 py-3">Validasi</th>
                  </tr>
                </thead>
                <tbody>
                  {day.map((d) => {
                    const a = byId.get(d.applicantId);
                    const ok = isInsideGeofence(d.distanceM);
                    return (
                      <tr key={d.id} className="border-t hover:bg-muted/40">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <InitialsAvatar name={a?.name ?? "?"} className="size-8" />
                            <div>
                              <p className="font-semibold">{a?.name}</p>
                              <p className="text-xs text-muted-foreground">{a?.unit}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-semibold tabular-nums">{d.checkIn}</td>
                        <td className="px-3 py-3 tabular-nums text-muted-foreground">{d.checkOut ?? "—"}</td>
                        <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                          {d.lat.toFixed(4)}, {d.lng.toFixed(4)}
                        </td>
                        <td className="px-3 py-3 tabular-nums">{d.distanceM} m</td>
                        <td className="px-5 py-3">
                          <Badge variant={ok ? "success" : "danger"}>{ok ? "Valid" : "Di Luar Radius"}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
