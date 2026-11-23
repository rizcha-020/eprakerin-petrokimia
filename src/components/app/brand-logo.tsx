import logo from "@/assets/logo-petrokimia.png.asset.json";
import { cn } from "@/lib/utils";

/**
 * Logo resmi PT Petrokimia Gresik.
 * Untuk mengganti logo, cukup ganti aset `logo-petrokimia.png` (dan `public/favicon.png`
 * untuk versi emblem) — halaman login dan sidebar ikut berubah.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-xl bg-card px-3 py-2", className)}>
      <img src={logo.url} alt="Logo PT Petrokimia Gresik" className="h-10 w-auto" />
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
