import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Clock, NotebookPen, RotateCcw, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { LogbookBadge } from "@/components/app/status-badge";
import { Input } from "@/components/ui/input";
import { mentorName } from "@/lib/employees";
import { formatDate } from "@/lib/format";
import { useDB } from "@/lib/store";
import type { LogbookStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/_hrd/logbook")({
  head: () => ({
    meta: [
      { title: "Logbook Harian — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Rekap aktivitas harian seluruh peserta magang beserta status review mentor." },
      { property: "og:title", content: "Logbook Harian — e-Prakerin" },
      { property: "og:description", content: "Rekap aktivitas harian seluruh peserta magang beserta status review mentor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LogbookPage,
});

type Tab = "Semua" | LogbookStatus;

function LogbookPage() {
  const db = useDB();
  const [tab, setTab] = useState<Tab>("Semua");
  const [query, setQuery] = useState("");
  const byId = useMemo(() => new Map(db.applicants.map((a) => [a.id, a])), [db.applicants]);
  const count = (s: LogbookStatus) => db.logbooks.filter((l) => l.status === s).length;
  const totalHours = db.logbooks.filter((l) => l.status === "Disetujui").reduce((s, l) => s + l.hours, 0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...db.logbooks]
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .filter((l) => tab === "Semua" || l.status === tab)
      .filter((l) => !q || l.title.toLowerCase().includes(q) || byId.get(l.applicantId)?.name.toLowerCase().includes(q));
  }, [db.logbooks, tab, query, byId]);

  return (
    <>
      <PageHeader title="Logbook Harian" description="Pantau aktivitas harian peserta dan status persetujuan dari mentor lapangan." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Logbook" value={db.logbooks.length} icon={NotebookPen} tone="brand" hint="Seluruh entri" />
        <StatCard label="Menunggu Review" value={count("Menunggu")} icon={Clock} tone="gold" hint="Belum diperiksa mentor" delay={60} />
        <StatCard label="Disetujui" value={count("Disetujui")} icon={CheckCircle2} tone="primary" hint={`${totalHours} jam kerja tervalidasi`} delay={120} />
        <StatCard label="Perlu Revisi" value={count("Revisi")} icon={RotateCcw} tone="danger" hint="Dikembalikan ke peserta" delay={180} />
      </div>
      <div className="surface animate-rise overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {(["Semua", "Menunggu", "Disetujui", "Revisi"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                  tab === t ? "bg-card text-success shadow-card" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t === "Revisi" ? "Perlu Revisi" : t}
              </button>
            ))}
          </div>
          <div className="relative sm:w-72">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari peserta / aktivitas" className="h-10 bg-background pl-9" maxLength={100} />
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Tidak ada logbook" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-3 py-3">Peserta</th>
                  <th className="px-3 py-3">Aktivitas</th>
                  <th className="px-3 py-3">Jam</th>
                  <th className="px-3 py-3">Mentor</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => {
                  const a = byId.get(l.applicantId);
                  return (
                    <tr key={l.id} className="border-t align-top hover:bg-muted/40">
                      <td className="px-5 py-3 whitespace-nowrap text-muted-foreground">{formatDate(l.date)}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar name={a?.name ?? "?"} className="size-8" />
                          <div>
                            <p className="font-semibold whitespace-nowrap">{a?.name}</p>
                            <p className="text-xs text-muted-foreground">{a?.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-md px-3 py-3">
                        <p className="font-semibold">{l.title}</p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">{l.description}</p>
                        {l.mentorNote && <p className="mt-1 text-xs text-success italic">“{l.mentorNote}”</p>}
                      </td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{l.hours} j</td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{mentorName(a?.mentorId)}</td>
                      <td className="px-5 py-3">
                        <LogbookBadge status={l.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
