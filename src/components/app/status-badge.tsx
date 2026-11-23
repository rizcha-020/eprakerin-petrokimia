import { Badge } from "@/components/ui/badge";
import type { ApplicantStatus, LogbookStatus, Predikat } from "@/lib/types";

const APPLICANT: Record<ApplicantStatus, "warning" | "info" | "success" | "danger"> = {
  Menunggu: "warning",
  "Dalam Review": "info",
  Diterima: "success",
  Ditolak: "danger",
};

export function StatusBadge({ status }: { status: ApplicantStatus }) {
  return (
    <Badge variant={APPLICANT[status]}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </Badge>
  );
}

const LOG: Record<LogbookStatus, "warning" | "success" | "danger"> = {
  Menunggu: "warning",
  Disetujui: "success",
  Revisi: "danger",
};

export function LogbookBadge({ status }: { status: LogbookStatus }) {
  return (
    <Badge variant={LOG[status]}>
      <span className="size-1.5 rounded-full bg-current" />
      {status === "Revisi" ? "Perlu Revisi" : status}
    </Badge>
  );
}

export function PredikatBadge({ predikat }: { predikat: Predikat }) {
  const v = predikat === "Sangat Baik" ? "success" : predikat === "Baik" ? "info" : "gold";
  return <Badge variant={v}>{predikat}</Badge>;
}

export function SafetyBadge({ value }: { value: "Lulus" | "Belum" }) {
  return value === "Lulus" ? (
    <Badge variant="success">✓ Lulus K3</Badge>
  ) : (
    <Badge variant="danger">Belum Induction</Badge>
  );
}
