import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Check, Clock, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { InitialsAvatar } from "@/components/app/initials-avatar";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { LogbookBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { mentorLogbooks, mentorParticipants, reviewLogbook } from "@/lib/domain";
import { formatDate, relativeTime } from "@/lib/format";
import { updateDB, useDB } from "@/lib/store";
import type { Logbook } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/lib/use-current-user";

export const Route = createFileRoute("/_app/mentor/logbook")({
  head: () => ({
    meta: [
      { title: "Review Logbook — e-Prakerin PT Petrokimia Gresik" },
      { name: "description", content: "Setujui atau minta revisi logbook harian peserta bimbingan." },
      { property: "og:title", content: "Review Logbook — e-Prakerin" },
      { property: "og:description", content: "Setujui atau minta revisi logbook harian peserta bimbingan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReviewLogbookPage,
});

function LogCard({ log, name, unit }: { log: Logbook; name: string; unit?: string | undefined }) {
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const act = (status: "Disetujui" | "Revisi") => {
    try {
      updateDB((db) => reviewLogbook(db, log.id, status, note.slice(0, 500)));
      toast.success(status === "Disetujui" ? `Logbook ${name} disetujui` : `Revisi diminta untuk ${name}`);
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <div className="surface animate-rise p-5">
      <div className="flex flex-wrap items-start gap-3">
        <InitialsAvatar name={name} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{name}</p>
          <p className="text-xs text-muted-foreground">Unit {unit} · dikirim {relativeTime(log.submittedAt)}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />{formatDate(log.date)}</span>
          <span className="flex items-center gap-1"><Clock className="size-3.5" />{log.hours} jam</span>
          <LogbookBadge status={log.status} />
        </div>
      </div>
      <div className="mt-4 rounded-xl bg-muted/60 p-4">
        <p className="font-semibold">{log.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{log.description}</p>
      </div>
      {log.status === "Menunggu" ? (
        <div className="mt-4 space-y-3">
          <Textarea
            value={note}
            maxLength={500}
            onChange={(e) => {
              setNote(e.target.value);
              setErr(null);
            }}
            placeholder="Catatan mentor (wajib jika meminta revisi)"
            className="min-h-16 bg-background"
          />
          {err && <p className="text-xs font-semibold text-danger">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="danger" onClick={() => act("Revisi")}>
              <RotateCcw /> Minta Revisi
            </Button>
            <Button onClick={() => act("Disetujui")}>
              <Check /> Setujui
            </Button>
          </div>
        </div>
      ) : (
        log.mentorNote && (
          <p className="mt-3 border-l-2 border-primary pl-3 text-sm text-success italic">“{log.mentorNote}”</p>
        )
      )}
    </div>
  );
}

function ReviewLogbookPage() {
  const db = useDB();
  const user = useCurrentUser();
  const [tab, setTab] = useState<"pending" | "history">("pending");
  const byId = new Map(mentorParticipants(db, user.id).map((a) => [a.id, a]));
  const logs = mentorLogbooks(db, user.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const pending = logs.filter((l) => l.status === "Menunggu");
  const history = logs.filter((l) => l.status !== "Menunggu");
  const list = tab === "pending" ? pending : history;

  return (
    <>
      <PageHeader
        title="Review Logbook"
        description="Periksa aktivitas harian peserta bimbingan Anda, lalu setujui atau minta revisi."
        actions={
          <div className="flex gap-1 rounded-xl border bg-card p-1 shadow-card">
            {([
              ["pending", `Menunggu (${pending.length})`],
              ["history", `Riwayat (${history.length})`],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                  tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />
      {list.length === 0 ? (
        <div className="surface">
          <EmptyState
            title={tab === "pending" ? "Semua logbook sudah direview 🎉" : "Belum ada riwayat review"}
            description="Logbook baru dari peserta bimbingan akan muncul di sini."
          />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {list.map((l) => (
            <LogCard key={l.id} log={l} name={byId.get(l.applicantId)?.name ?? ""} unit={byId.get(l.applicantId)?.unit} />
          ))}
        </div>
      )}
    </>
  );
}
