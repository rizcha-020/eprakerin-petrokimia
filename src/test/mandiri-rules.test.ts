import { describe, expect, it } from "vitest";
import { addApplicant, addLeave, attendanceSummary, attendanceTiming, certificateBlockers, checkIn, collaborativeScore, decideApplicant, earlyWarnings, issueCertificate, leaveStatus, mentorQuota, PG_GEOFENCE, reviewLeave, wibDate } from "@/lib/domain";
import { createSeed } from "@/lib/seed";
import { PROGRAMS, type Attendance, type DB } from "@/lib/types";

const NOW = new Date("2026-11-13T09:00:00Z");
function fixture(): DB {
  const seed = createSeed(NOW); const a = seed.applicants.find(a=>a.id==="APL-002");
  if(!a) throw new Error("Missing fixture");
  return {version:1,applicants:[{...a,startDate:"2026-11-09T00:00:00Z",endDate:"2026-11-20T00:00:00Z",safetyScore:100}],attendance:[9,10,11,12,13].map(n=>({id:`a${n}`,applicantId:a.id,date:`2026-11-${n.toString().padStart(2,"0")}`,checkIn:"07:05",checkOut:"16:00",lat:PG_GEOFENCE.lat,lng:PG_GEOFENCE.lng,distanceM:0})),logbooks:[],leaves:[],certificates:[],evaluations:[{applicantId:a.id,mentorId:"MTR001",teknis:80,disiplin:80,kerjasama:80,k3:80,average:86,predikat:"Sangat Baik",notes:"",evaluatedAt:NOW.toISOString()}]};
}
const record: Attendance = {id:"t",applicantId:"APL-002",date:"2026-11-13",checkIn:"07:15",checkOut:"16:00",lat:PG_GEOFENCE.lat,lng:PG_GEOFENCE.lng,distanceM:0};
const leaveInput = {applicantId:"APL-002",kind:"Sakit" as const,startDate:"2026-11-13",endDate:"2026-11-13",reason:"Sakit",attachment:{fileName:"surat.pdf",demo:true}};
const oneLeave = () => addLeave(fixture(),leaveInput,NOW);
function leaveId(db:DB) { const id=db.leaves[0]?.id; if(!id) throw new Error("No leave"); return id; }
describe("Aturan Magang Mandiri",()=>{
  it("hanya empat jalur resmi",()=>expect(PROGRAMS).toEqual(["PKL SMK","Kerja Praktik (KP)","Magang Mandiri Mahasiswa","Penelitian / Skripsi"]));
  it("penelitian wajib topik",()=>{const a=fixture().applicants[0];if(!a)throw new Error();expect(()=>addApplicant(fixture(),{...a,program:"Penelitian / Skripsi",researchTopic:"",docs:{ktm:{fileName:"a",sizeKb:1},transkrip:{fileName:"b",sizeKb:1},surat:{fileName:"c",sizeKb:1}}})).toThrow("Judul Topik Penelitian");});
  it("geofence tepat 200m",()=>expect(PG_GEOFENCE.radiusM).toBe(200));
  it("GPS di luar radius ditolak tanpa menambah presensi",()=>{const db=fixture();db.attendance=[];expect(()=>checkIn(db,{...record,lat:PG_GEOFENCE.lat+.002})).toThrow("Di Luar Radius Area Pabrik");expect(db.attendance).toHaveLength(0);});
  it("GPS 200.4m juga ditolak sebelum pembulatan",()=>{const db=fixture();db.attendance=[];expect(()=>checkIn(db,{...record,lat:PG_GEOFENCE.lat+200.4/6371000*180/Math.PI})).toThrow("Di Luar Radius");});
  it("GPS di dalam radius diterima",()=>{const db=fixture();db.attendance=[];expect(checkIn(db,record).attendance).toHaveLength(1);});
  it("07.00 tepat waktu",()=>expect(attendanceTiming({...record,checkIn:"07:00"}).lateMinutes).toBe(0));
  it("07.15 tepat waktu",()=>expect(attendanceTiming(record).lateMinutes).toBe(0));
  it("07.16 terlambat satu menit",()=>expect(attendanceTiming({...record,checkIn:"07:16"}).lateMinutes).toBe(1));
  it("sebelum 07.00 ditolak",()=>{const db=fixture();db.attendance=[];expect(()=>checkIn(db,{...record,checkIn:"06:59"})).toThrow("07.00");});
  it("15.59 tanpa izin pulang cepat",()=>expect(attendanceTiming({...record,checkOut:"15:59"}).early).toBe(true));
  it("16.00 tidak pulang cepat",()=>expect(attendanceTiming(record).early).toBe(false));
  it("pulang cepat dengan izin sah dikecualikan",()=>expect(attendanceTiming({...record,checkOut:"15:00"},true).early).toBe(false));
  it("sakit wajib lampiran",()=>expect(()=>addLeave(fixture(),{...leaveInput,attachment:undefined},NOW)).toThrow("Bukti surat"));
  it("dispensasi wajib lampiran",()=>expect(()=>addLeave(fixture(),{...leaveInput,kind:"Dispensasi Akademik",attachment:undefined},NOW)).toThrow("Bukti surat"));
  it("HRD tidak bisa mendahului mentor",()=>{const db=oneLeave();expect(()=>reviewLeave(db,leaveId(db),"hrd","HRD001",true)).toThrow("Menunggu persetujuan mentor");});
  it("persetujuan mentor belum sah",()=>{const db=oneLeave();const next=reviewLeave(db,leaveId(db),"mentor","MTR001",true);expect(next.leaves[0] && leaveStatus(next.leaves[0])).toBe("Menunggu Verifikasi");});
  it("dua persetujuan menghasilkan izin sah",()=>{const db=oneLeave();const first=reviewLeave(db,leaveId(db),"mentor","MTR001",true);const final=reviewLeave(first,leaveId(db),"hrd","HRD001",true);expect(final.leaves[0] && leaveStatus(final.leaves[0])).toBe("Disetujui HRD - Sah");});
  it("mentor lain tidak bisa menyetujui",()=>{const db=oneLeave();expect(()=>reviewLeave(db,leaveId(db),"mentor","MTR002",true)).toThrow();});
  it("penolakan tidak menjadi izin sah",()=>{const db=oneLeave();const next=reviewLeave(db,leaveId(db),"mentor","MTR001",false);expect(next.leaves[0] && leaveStatus(next.leaves[0])).toBe("Ditolak");});
  it("nilai mentor 80 dan HRD 100 menghasilkan 86 (70/30)",()=>{const db=fixture();const e=db.evaluations[0];if(!e)throw new Error();expect(collaborativeScore(db,"APL-002",e,NOW).final).toBe(86);});
  it("HRD 50/30/20: hadir80 tepat75 K3=60 menghasilkan 74.5",()=>{const db=fixture();db.attendance=db.attendance.slice(0,4).map((r,i)=>i===0?{...r,checkIn:"07:16"}:r);db.applicants=db.applicants.map(a=>({...a,safetyScore:60}));const e=db.evaluations[0];if(!e)throw new Error();expect(collaborativeScore(db,"APL-002",e,NOW).discipline).toBe(74.5);});
  it("kuota 5/5 menolak alokasi keenam",()=>{const db=fixture();const a=db.applicants[0];if(!a)throw new Error();db.applicants=Array.from({length:5},(_,i)=>({...a,id:`p${i}`}));expect(mentorQuota(db,"MTR001").full).toBe(true);expect(()=>decideApplicant(db,"new",{status:"Diterima",unit:"Produksi II",mentorId:"MTR001",startDate:"2026-11-20"})).toThrow("Kuota mentor penuh");});
  it("Alpha 3 memicu peringatan",()=>{const db=fixture();db.attendance=db.attendance.slice(0,2);expect(attendanceSummary(db,"APL-002",NOW).alpha).toBe(3);expect(earlyWarnings(db,"MTR001",NOW)[0]?.reasons).toContain("Alpha 3 kali");});
  it("logbook lebih dari 5 hari memicu peringatan",()=>{const db=fixture();db.logbooks=[{id:"l",applicantId:"APL-002",date:"2026-11-07",title:"t",description:"d",hours:8,status:"Disetujui",submittedAt:NOW.toISOString()}];expect(earlyWarnings(db,"MTR001",NOW)[0]?.reasons).toContain("Logbook tertunggak 6 hari");});
  it("kehadiran <80% mengunci sertifikat",()=>{const db=fixture();db.attendance=db.attendance.slice(0,3);expect(()=>issueCertificate(db,"APL-002","HRD001",NOW)).toThrow("80%");});
  it("kehadiran tepat80% boleh terbit",()=>{const db=fixture();db.attendance=db.attendance.slice(0,4);expect(certificateBlockers(db,"APL-002",NOW)).toEqual([]);});
  for(const status of ["Menunggu","Revisi"] as const) it(`logbook ${status} mengunci sertifikat`,()=>{const db=fixture();db.logbooks=[{id:"l",applicantId:"APL-002",date:"2026-11-13",title:"t",description:"d",hours:8,status,submittedAt:NOW.toISOString()}];expect(()=>issueCertificate(db,"APL-002","HRD001",NOW)).toThrow("logbook");});
  it("penerbitan mengubah peserta menjadi Alumni",()=>expect(issueCertificate(fixture(),"APL-002","HRD001",NOW).applicants[0]?.lifecycle).toBe("Selesai (Alumni)"));
  it("tanggal mengikuti WIB bukan zona browser",()=>expect(wibDate(new Date("2026-11-12T18:00:00Z"))).toBe("2026-11-13"));
});
