import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AddApplicantDialog } from "@/components/app/add-applicant-dialog";
import { ApplicantDetailSheet } from "@/components/app/applicant-detail-sheet";
import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCSV } from "@/lib/csv";
import { statusCounts } from "@/lib/domain";
import { mentorName } from "@/lib/employees";
import { formatDate, toISODate } from "@/lib/format";
import { useDB } from "@/lib/store";
import { APPLICANT_STATUSES, PROGRAMS, type ApplicantStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/_hrd/pendaftaran")({
  validateSearch: (s: Record<string, unknown>): { tambah?: boolean } =>
    s["tambah"] === true || s["tambah"] === "true" ? { tambah: true } : {},
  head: () => ({
    meta: [
      { title: "Manajemen Pendaftaran — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Verifikasi berkas dan keputusan seleksi pendaftar magang." },
      { property: "og:title", content: "Manajemen Pendaftaran — e-Prakerin" },
      { property: "og:description", content: "Verifikasi berkas dan keputusan seleksi pendaftar magang." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PendaftaranPage,
});

const PAGE_SIZE = 8;
type Tab = "Semua" | ApplicantStatus;

function PendaftaranPage() {
  const db = useDB();
  const { tambah } = Route.useSearch();
  const navigate = useNavigate({ from: "/pendaftaran" });
  const [query, setQuery] = useState("");
  const [program, setProgram] = useState("all");
  const [tab, setTab] = useState<Tab>("Semua");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const open = addOpen || !!tambah;

  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...db.applicants]
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt))
      .filter((a) => program === "all" || a.program === program)
      .filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q) ||
          a.nim.toLowerCase().includes(q) ||
          a.institution.toLowerCase().includes(q),
      );
  }, [db.applicants, query, program]);

  const counts = statusCounts(base);
  const filtered = tab === "Semua" ? base : base.filter((a) => a.status === tab);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const exportCSV = () => {
    if (!filtered.length) {
      toast.error("Tidak ada data untuk diekspor");
      return;
    }
    downloadCSV(
      `pendaftar-magang_${tab.replace(/\s/g, "-").toLowerCase()}_${toISODate(new Date())}.csv`,
      ["No", "Nama", "NIM/NISN", "Asal Instansi", "Jurusan", "Program", "Email", "No HP", "Tanggal Daftar", "Status", "Unit Kerja", "Mentor", "Catatan HRD"],
      filtered.map((a, i) => [
        i + 1,
        a.name,
        a.nim,
        a.institution,
        a.major,
        a.program,
        a.email,
        a.phone,
        formatDate(a.appliedAt),
        a.status,
        a.unit ?? "",
        a.mentorId ? mentorName(a.mentorId) : "",
        a.statusNote ?? "",
      ]),
    );
    toast.success(`${filtered.length} data pendaftar diekspor`);
  };

  const tabs: { key: Tab; count: number }[] = [
    { key: "Semua", count: base.length },
    ...APPLICANT_STATUSES.map((s) => ({ key: s as Tab, count: counts[s] })),
  ];

  return (
    <>
      <PageHeader
        title="Manajemen Pendaftaran"
        description="Kelola pengajuan magang, verifikasi dokumen, dan status seleksi peserta."
        actions={
          <>
            <Button variant="outline" onClick={exportCSV}>
              <Download /> Export Excel (.csv)
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus /> Tambah Pendaftaran
            </Button>
          </>
        }
      />

      <div className="surface animate-rise overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, NIM, atau instansi..."
              className="h-10 bg-background pl-9"
              maxLength={100}
            />
          </div>
          <Select
            value={program}
            onValueChange={(v) => {
              setProgram(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 w-full bg-background sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Program</SelectItem>
              {PROGRAMS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b px-3 sm:px-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={cn(
                "relative flex shrink-0 items-center gap-2 px-3 py-3 text-sm font-semibold transition-colors",
                tab === t.key ? "text-success" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.key}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] tabular-nums",
                  tab === t.key ? "bg-primary-soft text-success" : "bg-muted",
                )}
              >
                {t.count}
              </span>
              {tab === t.key && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <EmptyState title="Tidak ada pengajuan" description="Coba ubah kata kunci pencarian atau filter status." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/70 text-left text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3">Nama / NIM</th>
                  <th className="px-3 py-3">Asal Instansi</th>
                  <th className="px-3 py-3">Program</th>
                  <th className="px-3 py-3">Tanggal Daftar</th>
                  <th className="px-3 py-3">Berkas</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const docs = [a.docs.ktm, a.docs.transkrip, a.docs.surat].filter(Boolean).length;
                  return (
                    <tr key={a.id} className="border-t transition-colors hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar name={a.name} />
                          <div>
                            <p className="font-semibold">{a.name}</p>
                            <p className="text-xs text-muted-foreground">{a.nim}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{a.institution}</td>
                      <td className="px-3 py-3">{a.program}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{formatDate(a.appliedAt)}</td>
                      <td className="px-3 py-3">
                        <span className={cn("text-xs font-bold", docs === 3 ? "text-success" : "text-danger")}>
                          {docs}/3 lengkap
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button variant="soft" size="sm" onClick={() => setSelected(a.id)}>
                          Lihat <ArrowRight />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
          <span>
            Menampilkan {rows.length} dari {filtered.length} pengajuan
          </span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Sebelumnya">
              <ChevronLeft />
            </Button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={cn(
                  "size-8 rounded-lg text-xs font-bold transition",
                  p === current ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted",
                )}
              >
                {p}
              </button>
            ))}
            <Button variant="ghost" size="icon" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Berikutnya">
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>

      <AddApplicantDialog
        open={open}
        onOpenChange={(v) => {
          setAddOpen(v);
          if (!v && tambah) navigate({ search: {}, replace: true });
        }}
      />
      <ApplicantDetailSheet applicantId={selected} onClose={() => setSelected(null)} />
    </>
  );
}
