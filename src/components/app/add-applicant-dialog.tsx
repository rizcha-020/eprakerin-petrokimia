import { CheckCircle2, FileUp, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addApplicant } from "@/lib/domain";
import { updateDB } from "@/lib/store";
import { INSTITUTIONS, PROGRAMS, type Program, type UploadedDoc } from "@/lib/types";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100),
  nim: z
    .string()
    .trim()
    .min(5, "NIM/NISN minimal 5 karakter")
    .max(20)
    .regex(/^[A-Za-z0-9-]+$/, "NIM hanya boleh huruf, angka, dan tanda -"),
  institution: z.string().trim().min(3, "Instansi wajib diisi").max(120),
  major: z.string().trim().min(2, "Jurusan wajib diisi").max(100),
  program: z.enum(PROGRAMS, { message: "Pilih program magang" }),
  researchTopic: z.string().trim().max(250),
  email: z.string().trim().email("Format email tidak valid").max(255),
  phone: z
    .string()
    .trim()
    .regex(/^(\+62|0)8[0-9]{7,12}$/, "Nomor HP tidak valid (cth. 081234567890)"),
});

type DocKey = "ktm" | "transkrip" | "surat";
const DOCS: { key: DocKey; label: string; hint: string }[] = [
  { key: "ktm", label: "Kartu Tanda Mahasiswa/Pelajar", hint: "KTM / Kartu Pelajar" },
  { key: "transkrip", label: "Transkrip Nilai", hint: "Transkrip / Rapor terakhir" },
  { key: "surat", label: "Surat Pengantar", hint: "Dari kampus / sekolah" },
];

function FileDrop({
  label,
  hint,
  value,
  onChange,
  error,
}: {
  label: string;
  hint: string;
  value: UploadedDoc | null;
  onChange: (d: UploadedDoc | null) => void;
  error?: boolean;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas maksimal 5 MB");
      return;
    }
    onChange(null);
    setProgress(0);
    timer.current && clearInterval(timer.current);
    timer.current = setInterval(() => {
      setProgress((p) => {
        const next = (p ?? 0) + 20;
        if (next >= 100) {
          timer.current && clearInterval(timer.current);
          onChange({ fileName: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) });
          return null;
        }
        return next;
      });
    }, 120);
  };

  return (
    <label
      className={cn(
        "group flex cursor-pointer flex-col gap-2 rounded-xl border-2 border-dashed p-3 transition hover:border-primary/60 hover:bg-primary-soft/40",
        value ? "border-primary/40 bg-primary-soft/40" : error ? "border-danger/50" : "border-border",
      )}
    >
      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="sr-only"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "flex size-8 items-center justify-center rounded-lg",
            value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {value ? <CheckCircle2 className="size-4" /> : <FileUp className="size-4" />}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold">{label}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {value ? `${value.fileName} · ${value.sizeKb} KB` : hint}
          </p>
        </div>
      </div>
      {progress !== null && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-gradient-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
    </label>
  );
}

const EMPTY = { name: "", nim: "", institution: "", major: "", program: "" as Program | "", email: "", phone: "", researchTopic: "" };

export function AddApplicantDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [docs, setDocs] = useState<Record<DocKey, UploadedDoc | null>>({ ktm: null, transkrip: null, surat: null });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const reset = () => {
    setForm(EMPTY);
    setDocs({ ktm: null, transkrip: null, surat: null });
    setErrors({});
  };

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    const errs: Record<string, string> = {};
    if (!parsed.success) for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
    for (const d of DOCS) if (!docs[d.key]) errs[d.key] = "Wajib diunggah";
    if (form.program === "Penelitian / Skripsi" && !form.researchTopic.trim()) errs["researchTopic"] = "Judul Topik Penelitian wajib diisi";
    setErrors(errs);
    if (!parsed.success || Object.keys(errs).length) {
      toast.error("Periksa kembali isian formulir");
      return;
    }
    if (!docs.ktm || !docs.transkrip || !docs.surat) return;
    const completeDocs = { ktm: docs.ktm, transkrip: docs.transkrip, surat: docs.surat };
    updateDB((db) =>
      addApplicant(db, {
        ...parsed.data,
        docs: completeDocs,
      }),
    );
    toast.success("Pendaftaran baru masuk", { description: `${parsed.data.name} · status Menunggu` });
    reset();
    onOpenChange(false);
  };

  const field = (k: keyof typeof EMPTY, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`f-${k}`}>{label}</Label>
      <Input id={`f-${k}`} value={form[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="text-xs font-medium text-danger">{errors[k]}</p>}
    </div>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl shadow-elevated sm:max-w-2xl">
        <DialogHeader>
          <div className="mb-1 flex size-11 items-center justify-center rounded-xl bg-primary-soft text-success">
            <UploadCloud className="size-5" />
          </div>
          <DialogTitle className="text-xl font-extrabold">Tambah Pendaftaran</DialogTitle>
          <DialogDescription>
            Magang Mandiri tanpa uang saku untuk siswa SMK dan mahasiswa aktif.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "Nama Lengkap", { placeholder: "cth. Rina Wulandari", maxLength: 100 })}
            {field("nim", "NIM / NISN", { placeholder: "cth. 5008211099", maxLength: 20 })}
            <div className="space-y-1.5">
              <Label htmlFor="f-institution">Asal Instansi</Label>
              <Input
                id="f-institution"
                list="institution-list"
                value={form.institution}
                onChange={set("institution")}
                placeholder="Pilih / ketik instansi"
                maxLength={120}
                aria-invalid={!!errors["institution"]}
              />
              <datalist id="institution-list">
                {INSTITUTIONS.map((i) => (
                  <option key={i} value={i} />
                ))}
              </datalist>
              {errors["institution"] && <p className="text-xs font-medium text-danger">{errors["institution"]}</p>}
            </div>
            {field("major", "Jurusan / Prodi", { placeholder: "cth. S1 Teknik Kimia", maxLength: 100 })}
            <div className="space-y-1.5">
              <Label>Jenis Program</Label>
              <Select value={form.program} onValueChange={(v) => setForm((f) => ({ ...f, program: v as Program }))}>
                <SelectTrigger className="h-10 w-full" aria-invalid={!!errors["program"]}>
                  <SelectValue placeholder="Pilih program" />
                </SelectTrigger>
                <SelectContent>
                  {PROGRAMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors["program"] && <p className="text-xs font-medium text-danger">{errors["program"]}</p>}
            </div>
            {form.program === "Penelitian / Skripsi" && field("researchTopic", "Judul Topik Penelitian", { maxLength: 250 })}
            {field("email", "Email", { type: "email", placeholder: "nama@student.ac.id", maxLength: 255 })}
            {field("phone", "No. HP / WhatsApp", { placeholder: "081234567890", maxLength: 16 })}
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Berkas Persyaratan</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {DOCS.map((d) => (
                <FileDrop
                  key={d.key}
                  label={d.label}
                  hint={d.hint}
                  value={docs[d.key]}
                  error={!!errors[d.key]}
                  onChange={(v) => setDocs((s) => ({ ...s, [d.key]: v }))}
                />
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">PDF/JPG/PNG, maks. 5 MB per berkas (simulasi unggah).</p>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit">Kirim Pendaftaran</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
