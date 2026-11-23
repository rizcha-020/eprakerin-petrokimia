import { useState } from "react";
import { Check, Eye, Plus, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { acceptedParticipants, addLeave, attendanceSummary, attendanceTiming, checkIn, leaveStatus, mentorParticipants, PG_GEOFENCE, reviewLeave, validLeave, wibDate } from "@/lib/domain";
import { updateDB, useDB } from "@/lib/store";
import { useCurrentUser } from "@/lib/use-current-user";
import type { LeaveEvidence, LeaveKind, LeaveRequest } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { PageHeader } from "./page-header";

export function AttendanceWorkspace() {
  const db = useDB(); const user = useCurrentUser();
  const participants = user.role === "hrd" ? acceptedParticipants(db) : mentorParticipants(db, user.id);
  const ids = new Set(participants.map(a => a.id));
  const [date,setDate] = useState(wibDate());
  const [dialog,setDialog] = useState<"leave" | "gps" | null>(null);
  const [selected,setSelected] = useState(""); const [kind,setKind] = useState<LeaveKind>("Izin");
  const [start,setStart] = useState(wibDate()); const [end,setEnd] = useState(wibDate()); const [reason,setReason] = useState("");
  const [file,setFile] = useState<File | null>(null); const [busy,setBusy] = useState(false);
  const [lat,setLat] = useState(String(PG_GEOFENCE.lat)); const [lng,setLng] = useState(String(PG_GEOFENCE.lng)); const [time,setTime] = useState("07:05"); const [out,setOut] = useState("16:00");
  const [preview,setPreview] = useState<{leave: LeaveRequest; url?: string} | null>(null);
  const [review,setReview] = useState<LeaveRequest | null>(null); const [note,setNote] = useState("");
  const records = db.attendance.filter(r => ids.has(r.applicantId) && r.date === date);
  const leaves = db.leaves.filter(l => ids.has(l.applicantId));
  const open = (type: "gps" | "leave") => { setSelected(participants.find(a=>a.lifecycle!=="Selesai (Alumni)")?.id ?? ""); setReason(""); setFile(null); setDialog(type); };
  const save = async () => {
    if (!selected) { toast.error("Pilih peserta"); return; } setBusy(true);
    try {
      if (dialog === "gps") {
        await updateDB(d => checkIn(d,{applicantId:selected,date,checkIn:time,checkOut:out || undefined,lat:Number(lat),lng:Number(lng)}),true);
        toast.success("Check-in tersimpan");
      } else {
        if (!reason.trim() || end < start) throw new Error("Periksa alasan dan periode izin");
        if (kind !== "Izin" && !file) throw new Error("Bukti surat wajib dilampirkan");
        let attachment: LeaveEvidence | undefined;
        if (file) {
          if (file.size > 5*1024*1024 || !["application/pdf","image/png","image/jpeg"].includes(file.type)) throw new Error("Surat harus PDF/JPG/PNG maksimal 5 MB");
          const path = `${selected}/${crypto.randomUUID()}.${file.name.split(".").at(-1)}`;
          const {error} = await supabase.storage.from("leave-evidence").upload(path,file);
          if(error) throw error; attachment = {fileName:file.name,path};
        }
        await updateDB(d=>addLeave(d,{applicantId:selected,kind,startDate:start,endDate:end,reason,attachment}),true);
        toast.success("Pengajuan menunggu verifikasi mentor");
      }
      setDialog(null);
    } catch(e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const showEvidence = async (leave: LeaveRequest) => {
    if(leave.attachment?.path) {
      const {data,error} = await supabase.storage.from("leave-evidence").createSignedUrl(leave.attachment.path,300);
      if(error) { toast.error(error.message); return; } setPreview({leave,url:data.signedUrl});
    } else setPreview({leave});
  };
  const approve = async (yes: boolean) => {
    if(!review) return; setBusy(true);
    try { await updateDB(d=>reviewLeave(d,review.id,user.role,user.id,yes,note),true); toast.success(yes?"Persetujuan tersimpan":"Pengajuan ditolak"); setReview(null); }
    catch(e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return <>
    <PageHeader title="Presensi & Perizinan" description="Magang Mandiri · Tanpa uang saku · 07.00–16.00 WIB · Radius maksimal 200 meter" actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>open("leave")}><Plus />Pengajuan Izin</Button>{user.role==="hrd" && <Button onClick={()=>open("gps")}><MapPin />Simulasi GPS</Button>}</div>} />
    <Tabs defaultValue="attendance">
      <TabsList className="mb-4 flex h-auto flex-wrap justify-start"><TabsTrigger value="attendance">Presensi GPS</TabsTrigger><TabsTrigger value="recap">Rekap Kelulusan</TabsTrigger><TabsTrigger value="leave">Perizinan & Cuti <span className="ml-2">({leaves.length})</span></TabsTrigger></TabsList>
      <TabsContent value="attendance">
        <div className="mb-4 flex flex-wrap items-end gap-3"><div><Label htmlFor="attendance-date">Tanggal (WIB)</Label><Input id="attendance-date" type="date" value={date} onChange={e=>setDate(e.target.value)} /></div><p className="pb-2 text-sm text-muted-foreground">{records.length} check-in · {participants.filter(a=>a.lifecycle!=="Selesai (Alumni)").length} peserta aktif</p></div>
        <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-muted text-left"><tr>{["Peserta","Masuk / Pulang WIB","Jarak GPS","Status Waktu"].map(t=><th className="px-4 py-3" key={t}>{t}</th>)}</tr></thead><tbody>{records.map(r=>{const timing=attendanceTiming(r,validLeave(db,r.applicantId,r.date));return <tr key={r.id} className="border-t"><td className="px-4 py-3 font-semibold">{participants.find(a=>a.id===r.applicantId)?.name}</td><td className="px-4 py-3 tabular-nums">{r.checkIn} / {r.checkOut ?? "—"}</td><td className="px-4 py-3">{r.distanceM} m</td><td className="px-4 py-3"><Badge variant={timing.lateMinutes?"warning":"success"}>{timing.status}{timing.lateMinutes>0 && ` · ${timing.lateMinutes} menit`}</Badge>{timing.early && <Badge variant="danger" className="ml-2">Pulang Cepat</Badge>}</td></tr>})}</tbody></table>{!records.length && <p className="p-6 text-sm text-muted-foreground">Belum ada check-in pada tanggal ini.</p>}</div>
      </TabsContent>
      <TabsContent value="recap"><p className="mb-4 text-sm text-muted-foreground">Hari kerja Senin–Jumat sejak tanggal mulai hingga hari ini/akhir periode. Izin sah dihitung sebagai kehadiran; izin belum sah tidak dihitung.</p><div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-muted text-left"><tr>{["Peserta","Hari Kerja","Hadir","Izin Sah","Alpha","Terlambat","Kehadiran","Kelayakan"].map(t=><th key={t} className="px-4 py-3">{t}</th>)}</tr></thead><tbody>{participants.map(a=>{const s=attendanceSummary(db,a.id);return <tr key={a.id} className="border-t"><td className="px-4 py-3 font-semibold">{a.name}<p className="text-xs text-muted-foreground">{a.lifecycle ?? "Aktif"}</p></td>{[s.total,s.present,s.excused,s.alpha,s.late,`${s.percentage}%`].map((v,i)=><td key={i} className="px-4 py-3 tabular-nums">{v}</td>)}<td className="px-4 py-3"><Badge variant={s.percentage>=80?"success":"danger"}>{s.percentage>=80?"Memenuhi presensi":"Di bawah 80%"}</Badge></td></tr>})}</tbody></table></div></TabsContent>
      <TabsContent value="leave"><div className="space-y-0 divide-y border-y">{leaves.map(l=>{const status=leaveStatus(l);const canReview=user.role==="mentor"?l.mentorStatus==="Menunggu":l.mentorStatus==="Disetujui" && l.hrdStatus==="Menunggu";return <article key={l.id} className="grid gap-4 py-5 lg:grid-cols-[1fr_1fr_auto]"><div><h3 className="font-bold">{participants.find(a=>a.id===l.applicantId)?.name}</h3><p className="text-sm">{l.kind} · {formatDate(l.startDate)} – {formatDate(l.endDate)}</p><p className="mt-2 text-sm text-muted-foreground">{l.reason}</p>{l.attachment && <Button variant="ghost" size="sm" className="mt-2" onClick={()=>void showEvidence(l)}><Eye />{l.attachment.fileName}</Button>}</div><div className="space-y-2 text-sm"><Badge variant={status==="Ditolak"?"danger":status==="Disetujui HRD - Sah"?"success":"warning"}>{status}</Badge><p>1. Mentor: {l.mentorStatus==="Disetujui"?"Disetujui Mentor":l.mentorStatus}</p><p>2. HRD: {l.hrdStatus}</p>{l.mentorNote && <p className="text-muted-foreground">Mentor: {l.mentorNote}</p>}{l.hrdNote && <p className="text-muted-foreground">HRD: {l.hrdNote}</p>}</div><div>{canReview?<Button variant="outline" onClick={()=>{setReview(l);setNote("");}}>Tinjau Pengajuan</Button>:<p className="text-xs text-muted-foreground">{l.mentorStatus==="Menunggu"?"Menunggu mentor":""}</p>}</div></article>})}{!leaves.length && <p className="py-6 text-sm text-muted-foreground">Belum ada pengajuan.</p>}</div></TabsContent>
    </Tabs>
    <Dialog open={!!dialog} onOpenChange={v=>!v&&setDialog(null)}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{dialog==="gps"?"Simulasi Check-in GPS":"Pengajuan Perizinan & Cuti"}</DialogTitle></DialogHeader><div className="space-y-4"><Label>Peserta</Label><Select value={selected} onValueChange={setSelected}><SelectTrigger className="w-full"><SelectValue placeholder="Pilih peserta" /></SelectTrigger><SelectContent>{participants.filter(a=>a.lifecycle!=="Selesai (Alumni)").map(a=><SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
    {dialog==="gps"?<><p className="text-xs text-muted-foreground">{date} · WIB · Maksimal 200 m</p><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="gps-lat">Latitude</Label><Input id="gps-lat" value={lat} onChange={e=>setLat(e.target.value)} /></div><div><Label htmlFor="gps-lng">Longitude</Label><Input id="gps-lng" value={lng} onChange={e=>setLng(e.target.value)} /></div><div><Label htmlFor="gps-in">Check-in WIB</Label><Input id="gps-in" type="time" value={time} onChange={e=>setTime(e.target.value)} /></div><div><Label htmlFor="gps-out">Check-out WIB</Label><Input id="gps-out" type="time" value={out} onChange={e=>setOut(e.target.value)} /></div></div></>:<><Label>Jenis Perizinan</Label><Select value={kind} onValueChange={v=>setKind(v as LeaveKind)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["Izin","Sakit","Dispensasi Akademik"].map(k=><SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="leave-start">Mulai</Label><Input id="leave-start" type="date" value={start} onChange={e=>setStart(e.target.value)} /></div><div><Label htmlFor="leave-end">Selesai</Label><Input id="leave-end" type="date" value={end} onChange={e=>setEnd(e.target.value)} /></div></div><Label htmlFor="leave-reason">Alasan</Label><Textarea id="leave-reason" value={reason} onChange={e=>setReason(e.target.value)} /><Label htmlFor="leave-file">{kind==="Sakit"?"Surat Dokter *":kind==="Dispensasi Akademik"?"Surat Dispensasi Sekolah / Kampus *":"Lampiran (opsional)"}</Label><Input id="leave-file" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e=>setFile(e.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">PDF/JPG/PNG · Maksimal 5 MB</p></>}
    <Button className="w-full" disabled={busy} onClick={()=>void save()}>{busy?"Menyimpan…":dialog==="gps"?"Check-in":"Ajukan Izin"}</Button></div></DialogContent></Dialog>
    <Dialog open={!!review} onOpenChange={v=>!v&&setReview(null)}><DialogContent><DialogHeader><DialogTitle>Persetujuan {user.role==="mentor"?"Mentor Lapangan":"Final HRD"}</DialogTitle></DialogHeader><p className="text-sm">{review?.reason}</p><Label htmlFor="review-note">Catatan</Label><Textarea id="review-note" value={note} onChange={e=>setNote(e.target.value)} /><div className="flex gap-2"><Button variant="outline" disabled={busy} onClick={()=>void approve(false)}><X />Tolak</Button><Button disabled={busy} onClick={()=>void approve(true)}><Check />{user.role==="mentor"?"Disetujui Mentor":"Disetujui HRD - Sah"}</Button></div></DialogContent></Dialog>
    <Dialog open={!!preview} onOpenChange={v=>!v&&setPreview(null)}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Preview Bukti Surat</DialogTitle></DialogHeader>{preview?.url?<iframe title="Bukti surat" src={preview.url} className="h-[60vh] w-full rounded-lg border" />:<section className="space-y-5 border p-6 text-center"><Badge variant="warning">CONTOH DEMO — BUKAN SURAT ASLI</Badge><h3 className="text-xl font-bold">{preview?.leave.kind==="Sakit"?"Surat Keterangan Dokter":"Surat Dispensasi Sekolah / Kampus"}</h3><p>{participants.find(a=>a.id===preview?.leave.applicantId)?.name}</p><p>{preview?.leave.reason}</p><p>{formatDate(preview?.leave.startDate)} – {formatDate(preview?.leave.endDate)}</p><p className="text-xs text-muted-foreground">Dokumen ilustrasi pengajuan untuk data demo e-Prakerin.</p></section>}</DialogContent></Dialog>
  </>;
}
