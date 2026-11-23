import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Eye, EyeOff, IdCard, Lock, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import pabrik from "@/assets/pabrik-2.jpeg.asset.json";
import aerial from "@/assets/petrokimia-gresik-aerial.mp4.asset.json";
import { BrandLogo } from "@/components/app/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSessionEmployee, homeFor, signIn } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Masuk — e-Prakerin PT Petrokimia Gresik" },
      {
        name: "description",
        content: "Portal internal Admin HRD dan Mentor Lapangan untuk mengelola program magang PT Petrokimia Gresik.",
      },
      { property: "og:title", content: "Masuk — e-Prakerin PT Petrokimia Gresik" },
      {
        property: "og:description",
        content: "Portal internal Admin HRD dan Mentor Lapangan untuk mengelola program magang PT Petrokimia Gresik.",
      },
      { property: "og:image", content: pabrik.url },
      { name: "twitter:image", content: pabrik.url },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void getSessionEmployee().then((existing) => {
      if (existing) navigate({ to: homeFor(existing), replace: true });
    });
  }, [navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!id.trim() || !password) {
      setError("ID Karyawan dan password wajib diisi.");
      return;
    }
    setLoading(true);
    const emp = await signIn(id, password).catch(() => null);
    setLoading(false);
    if (!emp) {
      setError("ID Karyawan atau password tidak sesuai.");
      return;
    }
    toast.success(`Selamat datang, ${emp.name}`, { description: `${emp.roleLabel} · ${emp.unit}` });
    navigate({ to: homeFor(emp), replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-deep">
      <video
        src={aerial.url}
        poster={pabrik.url}
        autoPlay
        loop
        muted
        playsInline
        aria-hidden="true"
        className="absolute inset-0 size-full object-cover brightness-75 contrast-105"
      />
      <div className="absolute inset-0 bg-gradient-login" />
      <div className="vignette absolute inset-0" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-6 sm:px-8 lg:py-8">
        <header className="flex items-center justify-between">
          <BrandLogo className="shadow-elevated" />
          <span className="glass-chip hidden rounded-full px-4 py-1.5 text-xs font-semibold text-brand-foreground sm:inline-flex">
            Sistem Internal Perusahaan
          </span>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <section className="animate-rise text-brand-foreground">
            <span className="glass-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
              <Sparkles className="size-3.5 text-gold" /> e-Prakerin · Program Magang Terintegrasi
            </span>
            <h1 className="mt-6 text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              PT Petrokimia
              <br />
              <span className="text-gold">Gresik</span>
            </h1>
            <p className="mt-3 text-lg font-semibold text-brand-foreground/90">
              Pupuk Indonesia Holding Company
            </p>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-brand-foreground/75">
              Magang Mandiri tanpa uang saku untuk siswa SMK dan mahasiswa aktif: PKL SMK, Kerja Praktik (KP), Magang Mandiri Mahasiswa, dan Penelitian / Skripsi.
            </p>
          </section>

          <section className="animate-rise" style={{ animationDelay: "120ms" }}>
            <div className="glass-login mx-auto w-full max-w-md rounded-2xl p-7 backdrop-blur-md sm:p-9">
              <div className="mb-7">
                <div className="mb-4 inline-flex size-12 items-center justify-center rounded-xl bg-primary-soft text-success">
                  <BadgeCheck className="size-6" />
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight">Masuk ke e-Prakerin</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Gunakan ID Karyawan dan password akun internal Anda.
                </p>
              </div>

              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="emp-id">ID Karyawan</Label>
                  <div className="relative">
                    <IdCard className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="emp-id"
                      value={id}
                      onChange={(e) => setId(e.target.value.toUpperCase())}
                      placeholder="cth. HRD001"
                      autoComplete="username"
                      maxLength={20}
                      className="h-11 pl-10 font-semibold tracking-wide"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emp-pass">Password</Label>
                  <div className="relative">
                    <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="emp-pass"
                      type={show ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      autoComplete="current-password"
                      maxLength={64}
                      className="h-11 pr-10 pl-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShow((v) => !v)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
                    {error}
                  </p>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={loading}>
                  {loading ? "Memverifikasi..." : "Masuk"}
                  {!loading && <ArrowRight />}
                </Button>
              </form>

            </div>
          </section>
        </div>

        <footer className="text-center text-xs text-brand-foreground/60 lg:text-left">
          © {new Date().getFullYear()} PT Petrokimia Gresik · Departemen Learning &amp; Development
        </footer>
      </div>
    </div>
  );
}
