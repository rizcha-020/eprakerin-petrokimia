import { cn } from "@/lib/utils";

/**
 * Logo resmi PT Petrokimia Gresik.
 *
 * File fisiknya ada di `public/logo-petrokimia.png` (bukan pointer CDN), sehingga ikut
 * ter-deploy ke hosting mana pun — Vercel, Netlify, dsb. Untuk emblem persegi di ukuran
 * kecil (sidebar terlipat, tab browser) dipakai `public/favicon.png` yang diturunkan
 * dari logo yang sama.
 */
export const LOGO_SRC = "/logo-petrokimia.png";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-xl bg-card px-3 py-2", className)}>
      <img src={LOGO_SRC} alt="Logo PT Petrokimia Gresik" className="h-10 w-auto object-contain" />
    </div>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex size-9 items-center justify-center rounded-xl bg-card p-1", className)}>
      <img src="/favicon.png" alt="PG" className="size-full object-contain" />
    </div>
  );
}
