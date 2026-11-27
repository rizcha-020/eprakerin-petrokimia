import { Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "@tanstack/react-router";
import { certificateSlug } from "@/lib/domain";

import { LOGO_SRC } from "@/components/app/brand-logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { findEmployee } from "@/lib/employees";
import { formatDateLong } from "@/lib/format";
import type { Applicant, Certificate, Evaluation } from "@/lib/types";

export function verificationCode(cert: Certificate, a: Applicant) {
  let h = 2166136261;
  for (const c of `${cert.number}|${a.nim}|${cert.issuedAt}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const hex = (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
  return `PG-${hex.slice(0, 4)}-${hex.slice(4)}`;
}

export function CertificateView({ applicant: a, evaluation: e, certificate: c }: { applicant: Applicant; evaluation: Evaluation; certificate: Certificate }) {
  const mentor = findEmployee(e.mentorId);
  const issuer = findEmployee(c.issuedBy);
  const code = verificationCode(c, a);
  const slug = certificateSlug(c.number);
  const qr = `${typeof window === "undefined" ? "" : window.location.origin}/verifikasi/${encodeURIComponent(slug)}`;

  return (
    <div className="print-area cert-border relative aspect-[1.414] w-full overflow-hidden rounded-lg bg-certificate p-[5%] text-foreground">
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-gold/10" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 size-80 rounded-full bg-primary/10" />
      <div className="relative flex h-full flex-col">
        <div className="flex items-start justify-between">
          <img src={LOGO_SRC} alt="Logo PT Petrokimia Gresik" className="h-[clamp(28px,6vw,52px)] w-auto object-contain" />
          <div className="text-right text-[clamp(8px,1.2vw,11px)] text-muted-foreground">
            <p>Nomor Sertifikat</p>
            <p className="font-mono font-bold text-foreground">{c.number}</p>
          </div>
        </div>

        <div className="mt-[3%] text-center">
          <p className="text-[clamp(8px,1.2vw,12px)] font-bold tracking-[0.4em] text-brand uppercase">Sertifikat Magang</p>
          <p className="font-display text-[clamp(10px,1.6vw,15px)] text-muted-foreground italic">Certificate of Internship</p>
          <p className="mt-[2.5%] text-[clamp(8px,1.2vw,12px)] text-muted-foreground">Diberikan dengan bangga kepada</p>
          <p className="font-display mt-1 text-[clamp(18px,4vw,40px)] leading-tight font-bold text-brand">{a.name}</p>
          <div className="mx-auto mt-1 h-0.5 w-1/3 bg-gradient-gold" />
          <p className="mt-1.5 text-[clamp(8px,1.2vw,12px)] text-muted-foreground">
            {a.nim} · {a.major} · {a.institution}
          </p>
          <p className="mx-auto mt-[2%] max-w-[80%] text-[clamp(8px,1.3vw,13px)] leading-relaxed">
            atas keberhasilannya menyelesaikan Program <b>{a.program}</b> di Unit <b>{a.unit}</b> PT Petrokimia Gresik
            pada periode {formatDateLong(a.startDate)} – {formatDateLong(a.endDate)} dengan predikat
          </p>
          <p className="mt-[1.5%] inline-block rounded-full bg-brand px-5 py-1 text-[clamp(9px,1.5vw,15px)] font-extrabold tracking-wide text-brand-foreground">
            {e.predikat.toUpperCase()} · NILAI {e.average.toFixed(2)}
          </p>
        </div>

        <div className="mt-auto grid grid-cols-3 items-end gap-4 text-center text-[clamp(7px,1.1vw,11px)]">
          <div className="flex flex-col items-start text-left">
            <Link to="/verifikasi/$nomor" params={{ nomor: slug }} target="_blank" aria-label={`Verifikasi sertifikat ${c.number}`} className="rounded-md border bg-card p-1 text-brand">
              <QRCodeSVG value={qr} size={88} level="M" fgColor="currentColor" className="h-auto w-16 sm:w-22" />
            </Link>
            <p className="mt-1 font-semibold">Pindai untuk verifikasi</p>
            <p className="font-mono text-muted-foreground">{code}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Mentor Lapangan</p>
            <p className="font-display mt-[18%] text-[clamp(10px,1.6vw,16px)] text-brand italic">{mentor?.name}</p>
            <div className="mx-auto mt-0.5 h-px w-4/5 bg-foreground/40" />
            <p className="mt-0.5 font-semibold">{mentor?.name}</p>
            <p className="text-muted-foreground">Unit {mentor?.unit}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Gresik, {formatDateLong(c.issuedAt)}</p>
            <p className="font-display mt-[18%] text-[clamp(10px,1.6vw,16px)] text-brand italic">{issuer?.name}</p>
            <div className="mx-auto mt-0.5 h-px w-4/5 bg-foreground/40" />
            <p className="mt-0.5 font-semibold">{issuer?.name}</p>
            <p className="text-muted-foreground">{issuer?.unit}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CertificateDialog({
  data,
  onClose,
}: {
  data: { applicant: Applicant; evaluation: Evaluation; certificate: Certificate } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!data} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[95vh] overflow-y-auto rounded-2xl shadow-elevated sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">Preview E-Sertifikat</DialogTitle>
          <DialogDescription>
            E-Sertifikat magang PT Petrokimia Gresik.
          </DialogDescription>
        </DialogHeader>
        {data && <CertificateView {...data} />}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
          <Button variant="brand" onClick={() => window.print()}>
            <Printer /> Cetak / Simpan PDF
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
