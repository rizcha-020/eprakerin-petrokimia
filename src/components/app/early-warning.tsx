import { AlertTriangle } from "lucide-react";
import { earlyWarnings } from "@/lib/domain";
import { useDB } from "@/lib/store";

export function EarlyWarning({ mentorId }: { mentorId?: string }) {
  const warnings = earlyWarnings(useDB(), mentorId);
  return <section className="border-y py-4">
    <h2 className="flex items-center gap-2 font-bold"><AlertTriangle className="size-4 text-danger" />Perlu Perhatian</h2>
    {warnings.length ? <ul className="mt-3 grid gap-2 sm:grid-cols-2">{warnings.map(w => <li key={w.applicantId} className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger"><strong>{w.name}</strong><p>{w.reasons.join(" · ")}</p></li>)}</ul> : <p className="mt-2 text-sm text-success">Tidak ada peringatan Alpha atau tunggakan logbook.</p>}
  </section>;
}
