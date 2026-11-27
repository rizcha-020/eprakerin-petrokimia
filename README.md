# Eprakerin Petrokimia

Buatkan aplikasi web internal perusahaan bernama "e-Prakerin PT Petrokimia Gresik" khusus untuk POV Internal Perusahaan (Admin HRD dan Mentor Lapangan).

Gunakan 4 gambar mockup terlampir HANYA sebagai referensi struktur tata letak dan alur menu, namun tingkatkan kualitas desain UI/UX-nya menjadi tampilan Enterprise SaaS / BUMN modern yang elegan, interaktif, dan tidak flat:
- Gunakan palet warna korporat modern: Hijau Tua (#0D5C36) untuk sidebar dengan aksen aktif halus, Hijau Emerald (#10B981) untuk tombol aksi, Kuning Emas (#F59E0B) untuk aksen brand PG, dan latar belakang kanvas abu-abu lembut (#F4F7F6).
- Berikan efek elevation (soft shadow, rounded corners 12px, subtle border, dan hover transition) pada setiap kartu statistik, tabel, dan modal.
- Gunakan grafik interaktif (Recharts) dengan animasi halus dan tooltip detail saat diarahkan kursor, serta gunakan font modern seperti Plus Jakarta Sans atau Inter.
- Sediakan placeholder logo resmi di pojok kiri atas halaman login dan sidebar kiri agar mudah diganti dengan file logo asli PT Petrokimia Gresik.

=== ATURAN UTAMA: DATABASE DINAMIS (BUKAN ANGKA ILUSI) ===
Seluruh angka statistik di kartu dashboard, grafik, dan tabel WAJIB dihitung secara dinamis (real-time) dari data yang ada di database/state aplikasi, BUKAN teks angka mati (hardcoded). Jika data ditambah atau statusnya diubah oleh HRD/Mentor, seluruh angka statistik harus langsung berubah otomatis.

=== 1. HALAMAN LOGIN KORPORAT & SISTEM RBAC ID KARYAWAN ===
- Desain Halaman Login (Seperti Referensi BUMN Modern): Jangan gunakan background polosan. Gunakan tampilan Split-Screen atau Full-Screen Hero dengan latar belakang foto/visual fasilitas industri pabrik modern atau aktivitas peneliti/karyawan di laboratorium yang diberi efek overlay gradasi Hijau Tua transparan (#0D5C36/85) dan efek blur halus (backdrop-blur).
- Di atas background visual tersebut, tampilkan identitas korporat "PT Petrokimia Gresik - Pupuk Indonesia Holding Company" beserta tagline program magang, sementara form login berada di dalam kartu putih bersih bergaya modern (Glassmorphism/Elevated Card) yang kontras dan mudah dibaca.
- Login menggunakan input "ID Karyawan" (bukan email) dan "Password".
- Buat 3 akun karyawan siap pakai untuk pengujian:
  1. ID: "HRD001" | Password: "123" | Nama: "Budi Santoso" | Role: "Admin HRD" | Unit: "Learning & Development"
  2. ID: "MTR001" | Password: "123" | Nama: "Ir. Ahmad Fauzi" | Role: "Mentor Lapangan" | Unit: "Produksi II"
  3. ID: "MTR002" | Password: "123" | Nama: "Siti Aminah, S.T." | Role: "Mentor Lapangan" | Unit: "K3 & Lingkungan"
- Tampilkan tombol cepat "Isi Otomatis Akun Demo (HRD / Mentor)" di bawah form login agar mudah diuji.

=== 2. SEED DATA (DATA DUMMY AWAL) ===
Isi database awal secara otomatis dengan 15 data pendaftar magang mahasiswa/siswa Indonesia (dari UNAIR, ITS, UNESA, UB, Polinema, SMKN 1 Gresik) dengan variasi program ("Magenta", "MBKM", "Vokasi D1", "SMK Link & Match", "Reguler") dan variasi status ("Menunggu", "Dalam Review", "Diterima", "Ditolak").
- Untuk peserta yang berstatus "Diterima", alokasikan mereka ke unit kerja ("Produksi II", "Teknik & Pemeliharaan", "K3 & Lingkungan", "Administrasi & Keuangan", "Komunikasi", "Laboratorium") dan tugaskan ke Mentor MTR001 atau MTR002.
- Sertakan juga 10 data logbook harian untuk peserta aktif tersebut dengan status "Menunggu" dan "Disetujui".

=== 3. FITUR & HALAMAN ROLE: ADMIN HRD ===
Jika login sebagai Admin HRD, tampilkan sidebar: Dashboard, Pendaftaran, Peserta Magang, Presensi GPS, Logbook Harian, Penilaian, dan Dokumen & Sertifikat.
1. Dashboard:
   - 4 Kartu Statistik Dinamis: Total Pendaftar, Menunggu Verifikasi, Peserta Aktif (Diterima), dan Sertifikat Terbit (lengkap dengan ikon dalam lingkaran lembut dan indikator tren).
   - Grafik batang interaktif "Aktivitas Pendaftaran" dan progress bar "Status Seleksi" (Diterima, Menunggu, Ditolak) yang dihitung dari database.
   - Tabel "Pendaftaran Terbaru" dengan avatar inisial nama dan badge status pill modern.
2. Pendaftaran (Data Masuk):
   - Tombol hijau "+ Tambah Pendaftaran" di pojok kanan atas sebagai form simulasi pendaftar baru masuk (mengisi Nama, NIM, Instansi, Program, serta simulasi upload KTM, Transkrip, Surat Pengantar). Saat disubmit, data masuk dengan status "Menunggu".
   - Tombol "Export Excel (.csv)" di sebelah tombol tambah untuk mengunduh data pendaftar sesuai filter aktif ke dalam file spreadsheet rapi.
   - Fitur Search (Nama/NIM/Instansi) dan Filter Tab Status (Semua, Menunggu, Dalam Review, Diterima, Ditolak).
   - Klik "Lihat" membuka modal/drawer detail berkas pelamar. Di dalamnya HRD bisa mengubah status menjadi "Diterima" (wajib memilih Unit Kerja & Mentor penempatan), "Dalam Review", atau "Ditolak".
3. Peserta Magang:
   - Menampilkan tabel peserta berstatus "Diterima" lengkap dengan Unit Kerja, Nama Mentor, Status Safety Induction K3 (Wajib Lulus sebelum mulai), Progress Bar durasi magang, serta tombol "Export Excel (.csv)" untuk mengunduh rekap peserta aktif.
4. Dokumen & Sertifikat:
   - Menampilkan daftar peserta yang sudah dinilai oleh Mentor, dengan tombol "Terbitkan & Preview E-Sertifikat" lengkap dengan tampilan dokumen sertifikat formal dan simulasi QR-Code verifikasi keaslian.

=== 4. FITUR & HALAMAN ROLE: MENTOR LAPANGAN ===
Jika login sebagai Mentor (MTR001 / MTR002), ubah sidebar menjadi: Dashboard Mentor, Peserta Bimbingan, Review Logbook, Evaluasi Peserta, dan Dokumen Peserta.
- Mentor HANYA bisa melihat data peserta yang ditugaskan ke ID Mentor-nya saja.
1. Dashboard Mentor:
   - 4 Kartu Statistik Dinamis: Peserta Bimbingan, Logbook Menunggu, Evaluasi Selesai, dan Magang Berjalan.
   - Panel "Aktivitas Terbaru" di kiri dan "Perlu Perhatian" di kanan.
2. Review Logbook:
   - Daftar aktivitas logbook peserta bimbingan yang berstatus "Menunggu". Mentor bisa klik "Setujui" atau "Minta Revisi" beserta catatan.
3. Evaluasi Peserta:
   - Form penilaian akhir peserta bimbingan dengan komponen: Kompetensi Teknis, Disiplin & Kehadiran, Kerjasama Tim, dan Kepatuhan K3 (skala 0-100). Otomatis menghitung nilai rata-rata dan predikat (Sangat Baik / Baik / Cukup). Saat disimpan, status evaluasi peserta berubah menjadi selesai dan terbaca di menu Sertifikat Admin HRD.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://eprakerin-petrokimia.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/149ed0f5-c1ca-4671-bc36-9f261d945981).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
