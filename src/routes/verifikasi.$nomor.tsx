import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ShieldCheck, ShieldX } from "lucide-react";
import { BrandLogo } from "@/components/app/brand-logo";
import { verifyCertificate } from "@/lib/certificates.functions";
import { formatDateLong } from "@/lib/format";

const verificationQuery = (nomor: string) => queryOptions({ queryKey: ["certificate-verification", nomor], queryFn: () => verifyCertificate({ data: nomor }) });
export const Route = createFileRoute("/verifikasi/$nomor")({
  loader: ({ params, context }) => context.queryClient.ensureQueryData(verificationQuery(params.nomor)),
  head: () => ({ meta: [
    { title: "Verifikasi E-Sertifikat — PT Petrokimia Gresik" },
    { name: "description", content: "Verifikasi keaslian E-Sertifikat magang yang diterbitkan PT Petrokimia Gresik." },
    { property: "og:title", content: "Verifikasi E-Sertifikat — PT Petrokimia Gresik" },
    { property: "og:description", content: "Pemeriksaan resmi keaslian sertifikat magang PT Petrokimia Gresik." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: VerificationPage,
  errorComponent: () => <main className="flex min-h-screen items-center justify-center bg-background p-6"><div className="text-center"><ShieldX className="mx-auto mb-4 size-12 text-gold-foreground" /><h1 className="text-xl font-bold">Verifikasi belum tersedia</h1><p className="mt-3 text-muted-foreground">Silakan coba kembali beberapa saat lagi.</p></div></main>,
});

function VerificationPage() {
  const { nomor } = Route.useParams();
  const { data: certificate } = useSuspenseQuery(verificationQuery(nomor));
  return <main className="min-h-screen bg-background">
    <header className="border-b bg-card"><div className="mx-auto max-w-4xl px-6 py-5"><BrandLogo /></div></header>
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <p className="mb-3 text-sm font-bold text-brand">PT PETROKIMIA GRESIK</p>
      <h1 className="text-2xl leading-snug font-extrabold sm:text-3xl">Verifikasi Keaslian E-Sertifikat PT Petrokimia Gresik</h1>
      {certificate ? <>
        <div className="mt-7 flex items-center gap-3 border-y border-success/20 bg-primary-soft px-4 py-5 text-success"><ShieldCheck className="size-8 shrink-0" /><div><p className="font-extrabold">TERVERIFIKASI ASLI</p><p className="mt-1 break-all text-sm">{certificate.number}</p></div></div>
        <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {[["Nama Peserta", certificate.name], ["NIM", certificate.nim], ["Instansi", certificate.institution], ["Unit Kerja", certificate.unit], ["Program", certificate.program], ["Nilai Akhir", `${certificate.average} / 100 · ${certificate.predikat}`], ["Periode Magang", `${formatDateLong(certificate.start_date)} – ${formatDateLong(certificate.end_date)}`], ["Tanggal Terbit", formatDateLong(certificate.issued_at)]].map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-2 font-semibold">{value ?? "—"}</dd></div>)}
        </dl>
      </> : <div className="mt-8 border-y border-danger/20 bg-danger-soft px-5 py-8"><ShieldX className="mb-3 size-10 text-danger" /><h2 className="text-lg font-bold text-danger">Sertifikat tidak ditemukan</h2><p className="mt-2 break-all text-sm text-muted-foreground">Nomor {nomor} tidak tercatat sebagai sertifikat yang telah diterbitkan.</p></div>}
      <footer className="mt-12 border-t pt-5 text-xs text-muted-foreground">Departemen Learning &amp; Development · PT Petrokimia Gresik</footer>
    </div>
  </main>;
}