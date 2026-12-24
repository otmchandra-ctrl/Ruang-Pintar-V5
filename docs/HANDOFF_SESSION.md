# Memori Percakapan & Handoff Proyek — Ruang Pintar V5

> **Tujuan Dokumen Ini:** Menyimpan seluruh keputusan produk, preferensi UI/UX pemilik proyek, status fitur yang sudah berjalan, daftar migrasi database, serta rencana tahap selanjutnya agar bila repositori ini dibuka di laptop atau komputer lain oleh asisten AI atau developer, konteks proyek langsung utuh tanpa mengulang dari awal.
>
> **Keamanan:** Dokumen ini **tidak** dan **dilarang** menyimpan kata sandi, API key, secret OAuth, atau isi `.env.local`.

---

## 1. Identitas & Lingkungan Proyek

- **Nama Proyek:** `ruang-pintar-v5` (Platform Digital Sekolah & Kokpit Guru: Ruang Pintar)
- **Repositori Git:** `https://github.com/otmchandra-ctrl/Ruang-Pintar-V5.git` (branch produksi: `main`, branch pengembangan aktif: `explore_web_app`)
- **Stack Utama:** Next.js `16.5.0` (App Router + Turbopack), React `19.3.1`, TypeScript, Tailwind CSS `4`, Supabase Auth & PostgreSQL (dengan RLS), Vercel Production.
- **ID & URL Layanan Publik (non-rahasia):**
  - Vercel URL Utama: `https://ruang-pintarv5.vercel.app`
  - Vercel Alias Branch: `https://ruang-pintarv5-git-main-chandra-f87a.vercel.app`
  - Referensi Desain Lama (V4): `https://ruang-pintar.otmchandra.workers.dev`
  - Supabase Project Ref: `owupuhtjbigbixtgltiz`
- **Status Terakhir Sesi Ini (`2026-12-24`):**
  - **Status Online & Sinkronisasi:** Pembaruan **Fase 3E (Penyederhanaan Super Admin + Grafik Trafik Aktif)**, **Kokpit Guru V4**, **Tipografi Playfair Display + Times New Roman + JetBrains Mono**, **Akun & Portal Siswa (`/portal-siswa`)**, **Perombakan Landing Page Bersih ala Animate UI**, serta **Penyederhanaan `/daftar` & Onboarding Guru 2 Langkah (Impor Siswa WA/Excel)** telah disiapkan untuk tayang di `https://ruang-pintarv5.vercel.app`.
  - **Catatan Migrasi Supabase (`owupuhtjbigbixtgltiz`):** Migrasi `0001`–`0012` telah diterapkan; pastikan migrasi `0013`, `0014`, dan `0015_student_accounts_and_portal.sql` dijalankan di Supabase SQL Editor agar fitur grafik trafik Super Admin dan Portal Siswa bekerja penuh di produksi.
  - **Bukti Verifikasi Lokal Terakhir:** Unit Test **`109/109` lulus** (`50` suite termasuk `src/lib/auth/*.test.ts`, `src/lib/teacher/*.test.ts`, `src/lib/admin/*.test.ts`, `src/lib/student/*.test.ts`), `npx tsc --noEmit` **PASS**, `npm run lint` **PASS** (0 error/warning), dan `npm run build` **PASS** (`34/34` halaman statis + seluruh rute dinamis).

---

## 2. Preferensi & Gaya Kerja Pemilik Proyek (Wajib Diikuti)

1. **Bahasa & Gaya Komunikasi:**
   - Gunakan **Bahasa Indonesia** yang sederhana, jelas, dan mudah dipahami tanpa istilah teknis berlebihan.
   - Bila mengusulkan perubahan/desain baru, gunakan wawancara singkat bertahap dengan rekomendasi utama dan alasan yang jelas.
2. **Standar Tipografi & Waktu:**
   - Heading: `Playfair Display`, isi teks/UI: `Times New Roman`, angka/skor/kode/tabel/jam: `JetBrains Mono` (kelas `.num` dengan `tabular-nums`), di-host lokal via `next/font/local` (`src/app/fonts/`).
   - **Format Jam Wajib 24 Jam WIB:** Dilarang memakai format `AM/PM`. Semua input waktu harus memakai komponen `TimePicker24H` (`src/components/ui/time-picker-24h.tsx`).
3. **Standar Umpan Balik UI:**
   - Setiap aksi simpan, ubah, hapus, salin, atau unduh wajib memberi notifikasi toast mengambang bergaya Toastr/SweetAlert2 via `WorkspaceToastProvider` (`src/components/ui/workspace-toast.tsx`) di `AcademicShell` (`src/components/shell/academic-shell.tsx`).
4. **Standar Responsif & Mobile-First:**
   - Nyaman dipakai dari layar ponsel (`360–414px`): hindari tabel horizontal 6+ kolom yang memaksa *scroll* samping, hindari popup modal kecil dengan *double scroll*, dan gunakan kontrol 1-ketuk ramah ibu jari.
5. **Alur Rilis & Verifikasi (Harus Sampai Online):**
   - Pemilik proyek menghendaki setiap perubahan yang sudah lolos verifikasi dapat segera tayang **online** (dengan tetap mematuhi izin *deploy* di `AGENTS.md` bila ada perubahan baru sebelum push).
   - Setiap perubahan perilaku menggunakan siklus TDD `RED → GREEN`.
   - Selalu verifikasi lengkap sebelum commit/push: `node --test`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
   - Pastikan branch kerja digabung ke `main`, di-push ke `origin main`, dan status deployment Vercel terkonfirmasi **`READY`**.

---

## 3. Kronologi Keputusan & Fitur yang Sudah Selesai Dibangun

### A. Autentikasi, Trial 30 Hari & Onboarding Guru 4 Langkah
- **Rute Auth:** `/masuk`, `/daftar`, `/lupa-sandi`, `/atur-ulang-sandi`, `/lengkapi-profil`, `/auth/callback` (plus redirect kompatibilitas dari `/login`, `/register`, `/forgot-password`).
- **Keputusan Penting:**
  - Pesan error Supabase diterjemahkan ke Bahasa Indonesia (`formatAuthErrorMessage`).
  - Guru baru mode `TRIAL` mendapat masa uji coba 30 hari; sekolah yang sudah berlangganan memakai mode `JOIN`.
  - Di **Persiapan Ruang Mengajar** (`src/components/dashboard/teacher-onboarding-modal.tsx`):
    - **Langkah 1 (`1. Sekolah`):** Input **Nama Tempat Mengajar & Jenjang** adalah fokus utama di bagian atas; pilihan **Avatar Astronot** ditempatkan sekunder/ringkas di bawahnya.
    - **Langkah 2 (`2. Mapel`):** Pilihan preset & tulis bebas mata pelajaran.
    - **Langkah 3 (`3. Kelas`):** Tata letak lega (`Nama Kelas Pertama`, `Tingkat Kelas`, dan pilihan bersih `Durasi 1 JP`: `35m / 40m / 45m` atau kustom).
    - **Langkah 4 (`4. Jadwal`):** Menggunakan `ScheduleSessionBuilder` (`Jam Ke`, `Sampai`, `Hari`, `Jam mulai`–`Jam selesai` 24 jam WIB otomatis terhitung, `Daftar sesi`, dan `+ Tambah jam mengajar`), sehingga selesai onboarding Dashboard langsung terisi kelas dan lini masa jadwal.

### B. Menu Terpadu `Kelas Saya & Siswa` (Mengadaptasi Praktik Terbaik V4)
- **Penggabungan Sidebar:** Menu `Data Siswa` terpisah dihapus dari sidebar guru (`src/components/shell/navigation.ts`); seluruh pengelolaan siswa disatukan ke **`Kelas Saya`** (`/kelas-saya`), sementara `/data-siswa` dialihkan aman ke `/kelas-saya`.
- **Halaman `/kelas-saya` (`ClassesManager.tsx`):**
  - Tampilan **Grid Kartu Rombel** yang lapang (nama kelas, tingkat, mapel, jadwal mengajar, jumlah materi & pertemuan, tumpukan inisial siswa + jumlah murid, beban JP, dan tombol **`Masuk Kelas ↗`**).
  - Form **"Buat Kelas Baru"** dibuka sebagai **modal** lewat tombol **`+ Buat Kelas Baru`** (bukan form permanen yang menyempitkan layar atau memunculkan form siswa secara mendadak).
- **Ruang Kelas `/kelas-saya/[id]` (`ClassHubDetail.tsx`) — 4 Tab:**
  1. **`Ringkasan`:** Kartu *Penilaian & Materi Kelas*, *Tingkat Kehadiran KBM* (`H/S/I/A/T` + progress bar + tombol `Isi Jurnal`), *Siswa Perlu Perhatian Khusus* (ketidakhadiran/terlambat ≥ 3×), *Jadwal Mengajar Kelas Ini*, serta panel cepat *Daftar Siswa* dengan filter `Semua | L | P`.
  2. **`Siswa`:** Rasio `X L • Y P`, form tambah siswa ber-toast dengan toggle `Laki-laki / Perempuan`, filter `Semua | L | P | Absen`, dan tabel rinci (`Hadir`, `Izin`, `Sakit`, `Alpa`, `Terlambat`, `Nilai Akhir`).
  3. **`Presensi & Jurnal`:** Terkunci khusus untuk kelas tersebut.
  4. **`Pengaturan`:** **Kode Gabung Kelas** (`classes.join_code`, tombol `Salin Kode` dan `Acak Kode Baru`), form edit konfigurasi kelas (nama, mapel, tingkat, tahun ajaran, JP/minggu, durasi menit/JP), dan hapus kelas dua langkah.

### C. `Jadwal Mengajar` & Lini Masa Dashboard
- **Halaman `/jadwal-saya` (`ScheduleManager.tsx`):** Memakai `ScheduleSessionBuilder` multi-sesi (bisa menambah beberapa hari sekaligus untuk 1 kelas) dengan deteksi bentrok waktu otomatis.
- **Lini Masa Dashboard (`TeachingTimelineRail`):** Menghitung status `BERLANGSUNG`, `AKAN_DATANG`, dan `SELESAI` berdasar zona waktu `Asia/Jakarta` (WIB).

### D. Fase 1 & Mobile-First `Presensi & Jurnal KBM` (`/presensi-kelas`)
- **Otomatis Ikut Jadwal (`resolveSuggestedSessionTiming`):** Saat memilih kelas dan tanggal, jam mulai dan jam selesai otomatis mengikuti jadwal kelas di hari tersebut (bisa diubah opsional lewat tombol kecil `Ubah` bila ada jam pengganti).
- **Antarmuka Mobile-First 3 Tab (`AttendanceWorkspace.tsx`):**
  1. **`Catat Presensi`:** Halaman penuh bebas *double-scroll* dan bebas modal sempit; default seluruh siswa `HADIR`; 1 baris tipis per siswa dengan tombol sentuh 1-ketuk **`H | T | S | I | A`** sejajar; pencarian nama/NISN; ringkasan angka live; catatan refleksi lipat opsional; tombol **`Semua Hadir`** & **`Rekap WA`** (`buildAttendanceWhatsAppRecap`); serta bar simpan **sticky** di bagian bawah layar HP.
  2. **`Riwayat`:** Kartu responsif ramah ponsel dengan cari materi/tanggal, filter kelas, tombol `WA`, `Edit`, dan `Hapus`.
  3. **`Rekap Rombel`:** Kartu persentase kehadiran per kelas (`-` bila belum ada catatan, mencegah bug `0/0 = 100%`) dan rincian `H/T/S/I/A`.
- **Dashboard `Rekap Presensi`:** Grafik donat membaca sesi & catatan kehadiran hari ini secara nyata dari database dengan label utuh (`Siswa Hadir`, `Terlambat`, `Sakit/Izin`, `Jurnal Diisi`).

### E. Fase 2: `Materi Pembelajaran` (`/materi`) & `Buku Nilai & Leger` (`/penilaian`)
- **Materi Ajar (`/materi` — `MaterialsWorkspace.tsx`):** CRUD modul ajar, slide, LKPD, video, dan tautan eksternal tervalidasi (`http:` / `https:`), filter kelas & status (`Terpublikasi` / `Draft`), pencarian, dan toggle cepat status publikasi.
- **Buku Nilai & Leger (`/penilaian` — `GradesWorkspace.tsx`):**
  - Tab **`Input Nilai`:** Kelola kolom penilaian (`Formatif`, `Sumatif`, `Tugas`, `Proyek`) dengan Bobot & KKM, serta simpan nilai siswa `0–100` dalam satu batch.
  - Tab **`Leger Kelas`:** Hitung **Nilai Akhir Tertimbang**, **Predikat** Kurikulum Merdeka, status **Tuntas / Belum Tuntas**, dan unduh **Ekspor Leger (`.CSV`)** aman dari *CSV formula injection*.
- **Dashboard `Ketuntasan Penilaian`:** Grafik batang `PerformanceBarChart` dan KPI *Koreksi Tugas* tersambung ke data penilaian nyata.

### F. Fase 3A: `Pembelajaran & Tugas` (`/sesi-pembelajaran`), Impor Siswa Massal & Ekspor Presensi CSV *(Terverifikasi Lokal `68/68` Test & Build `PASS`; Menunggu Eksekusi Migrasi `0010` di Supabase & Deploy)*
- **Pembelajaran & Tugas (`/sesi-pembelajaran` — `AssignmentsWorkspace.tsx`):**
  - 3 Tab ramah ponsel (`Daftar Tugas`, `Periksa & Nilai`, `Rekap Kelas`), tenggat tanggal + jam 24 jam WIB (`TimePicker24H`), tautan eksternal tervalidasi (`http:` / `https:`), serta opsi **Hubungkan Otomatis ke Buku Nilai** (`assessments` + sinkron `grade_entries`).
  - Kontrol 1-ketuk status pengumpulan (`Kumpul | Telat | Revisi | Belum`), input nilai `0–100`, tombol `Tandai Semua Kumpul`, `Rekap WA` (`buildAssignmentWhatsAppRecap`), dan bar simpan *sticky* di HP.
- **Impor Siswa Massal (`ClassHubDetail.tsx` Tab `Siswa`):** Panel salin-tempel daftar siswa dari Excel/CSV (`parseBulkStudentsInput`) dengan pratinjau baris valid/duplikat/error dan simpan batch via `bulkInsertStudentsAction`.
- **Ekspor Presensi & Jurnal `.CSV` (`AttendanceWorkspace.tsx`):** Tombol `Ekspor CSV` (`buildAttendanceRecapCsv`) aman dari *CSV formula injection*.

### G. Audit UI/UX Live & Perbaikan Menyeluruh (`2026-12-07` — Belum Di-Deploy)
- Dilakukan audit browser langsung terhadap versi online (Halaman Depan, `/masuk`, `/daftar`, serta seluruh halaman guru terautentikasi di `1280×800` dan `390×844`), lalu seluruh temuan diperbaiki:
  - **Halaman Depan (`ModernLandingView.tsx`, `motion-elements.tsx`):** Tombol `"Masuk"` bertuliskan label jelas di navbar (`z-[70]`), ikon dekorasi judul digeser agar tidak menimpa `"Tapi"`, lencana `"Presensi Kilat 15 Detik"` dinaikkan agar tidak terpotong di `1280×800`, orbit Komunitas diubah menjadi grid 2×2 di HP agar tidak bertabrakan, scroll reveal dipercepat, pin peta fokus ke wilayah Indonesia, CTA trial konsisten ke `/daftar?paket=trial`, alignment tombol CTA & badge `"PILIHAN PALING POPULER"` di `#biaya` dirapikan, dan placeholder FAQ tidak terpotong di HP.
  - **Masuk & Daftar (`LoginForm.tsx`, `RegisterForm.tsx`, `RoleSchoolSelector.tsx`, `daftar/page.tsx`):** Jargon *"Supabase Auth"* diganti bahasa awam, casing *"Kata Sandi"* seragam, link daftar tidak orphan kata `"Mandiri)"`, tombol pilihan peran & `"Gabung Sekolah?"` serta input di `/daftar` dinaikkan ke target sentuh ramah HP (`min-h-[44px]`), dan link masuk ganda dikurangi.
  - **Shell, Dashboard & Ruang Kerja Guru:**
    - `sidebar.tsx`: Tinggi item & footer disesuaikan agar menu `Kalender Akademik` dan kartu `Masa Uji Coba` tidak terpotong di laptop `1280×800`.
    - `topbar.tsx`: Breadcrumb `/kelas-saya/[id]` menampilkan `Dashboard > Kelas Saya > Ruang Kelas`.
    - `teacher-kpi-grid.tsx` & `teaching-timeline-rail.tsx`: Subjudul 5 kartu KPI diringkas agar tidak terpotong `...`, kartu `Koreksi Tugas` mengarah ke `/sesi-pembelajaran`, dan subjudul `Jadwal Mengajar` turun rapi di bawah judul.
    - `ClassesManager.tsx` & `ClassHubDetail.tsx`: Nama mapel boleh 2 baris agar tidak terpotong, form tambah siswa memberi ruang penuh untuk tombol `Laki-laki / Perempuan` + `+ Tambah` tanpa tabrakan, dan judul Pengaturan `Kode Akses` tidak terjepit di HP.
    - `ScheduleSessionBuilder.tsx`, `AttendanceWorkspace.tsx`, `MaterialsWorkspace.tsx`, `GradesWorkspace.tsx`, `AssignmentsWorkspace.tsx`: Menghapus scroll ganda jadwal di HP, menata baris siswa presensi HP agar nama tampil penuh di atas dan 5 tombol `H/T/S/I/A` (`h-10`) lebar di bawahnya, 3-tab Presensi & Tugas rapi 1 baris di HP, tanda backtick `` `.CSV` `` di `/penilaian` dihapus, dan vertical alignment `<select>` dirapikan.

### H. Fase 3B: `CBT Ujian Online & Bank Soal` (`/cbt-ujian` & `/ujian/[kode]`) *(Terverifikasi Lokal `79/79` Test & Build `PASS`; Menunggu Eksekusi Migrasi `0010` & `0011` di Supabase & Deploy)*
- **Kokpit Guru (`/cbt-ujian` — `CbtWorkspace.tsx`):**
  - **Tab `Bank Soal`:** CRUD butir soal Pilihan Ganda (4–5 opsi), Benar/Salah, dan Esai Singkat dengan bobot poin `1–100`, tingkat kesulitan, topik, pembahasan, dan filter mapel/tipe/kesulitan.
  - **Tab `Paket Ujian`:** Merakit paket ujian dari Bank Soal, pengaturan jadwal buka–tutup 24 jam WIB (`TimePicker24H`), durasi `5–300` menit, KKM `1–100`, kode ruang otomatis (`/ujian/CBT-XXXXXX`), token akses acak, opsi acak soal/opsi/tampilkan skor, tautan otomatis ke **Buku Nilai** (`assessments` kategori `SUMATIF`), pratinjau soal, salin link/token, dan bagikan undangan via **WhatsApp** (`buildCbtWhatsAppShare`).
  - **Tab `Hasil & Koreksi`:** Pemantauan progres siswa per kelas, counter pindah tab (`tab_switch_count`), durasi pengerjaan, koreksi manual butir esai (`gradeCbtEssayAndSyncAction`), reset sesi siswa untuk remedial/mengulang, sinkronisasi batch ke Buku Nilai, dan ekspor `.CSV` aman formula injection (`buildCbtResultsCsv`).
- **Portal Ujian Siswa Tanpa Login (`/ujian/[kode]` — `StudentExamPortal.tsx`):**
  - Terhubung via RPC PostgreSQL `SECURITY DEFINER` (`get_cbt_exam_portal_info`, `start_cbt_exam_session`, `submit_cbt_exam_attempt`) sehingga `kunci_jawaban` dan daftar siswa tidak pernah bocor ke publik.
  - Verifikasi identitas dengan **Nama Lengkap/NISN** + **Token Ujian**, timer hitung mundur nyata, pengacakan soal & opsi deterministik (`shuffleWithSeed`), simpan draf sementara di `sessionStorage`, deteksi pindah tab ringan (`visibilitychange`), kirim otomatis saat waktu habis, dan skor PG/Benar-Salah instan.
- **Integrasi Dashboard (`/dashboard`):** Kartu KPI **CBT Aktif** membaca jumlah paket ujian berstatus `AKTIF` secara nyata.

### I. Fase 3C: `Dashboard Super Admin SaaS Tahap 1` (`/super-admin`) *(Terverifikasi Lokal `86/86` Test & Build `PASS`; Menunggu Eksekusi Migrasi `0010`–`0012` di Supabase & Deploy)*
- **Keamanan Pemilik Platform (`platform_admins`):**
  - Wewenang `Super Admin` disimpan terpisah di `public.platform_admins` (hanya `SELECT` oleh pemilik ID, tanpa `INSERT/UPDATE/DELETE` dari klien), sehingga tidak bisa dimanipulasi dari form registrasi atau API profil.
  - Terintegrasi ke `requireWorkspaceContext()`, `src/lib/supabase/proxy.ts`, serta tautan cepat **Super Admin SaaS** di Sidebar & Mobile Drawer khusus untuk pemilik platform.
- **Kokpit `/super-admin` (`SuperAdminWorkspace.tsx`) — 4 Tab:**
  - **Tab `Ringkasan SaaS`:** KPI Sekolah, Guru & Akun Pro/AI/Trial/Lisensi Sekolah, Total Siswa & Kelas, Aktivitas Harian, Estimasi Pendapatan/Bulan (`MRR`), Alokasi Dana Insentif Guru Sekolah (`Rp 3.000/siswa`), serta daftar guru yang masa trial-nya ≤ 5 hari atau baru habis.
  - **Tab `Manajemen Guru`:** Filter status paket, pencarian, perpanjangan trial (`+30 Hari`), aktivasi paket **Guru Pro (`Rp 15.000`)** atau **Guru Pintar AI (`Rp 35.000`)**, atur detail durasi/catatan, suspend/pulihkan, serta ekspor `.CSV` aman formula injection.
  - **Tab `Sekolah & Lisensi`:** Edit profil sekolah (nama, jenjang, NPSN, lokasi), gabungkan sekolah duplikat (`super_admin_merge_schools`), dan atur lisensi sekolah (`Gratis`, `Sekolah Hemat Rp 5.000/siswa`, `Sekolah Penuh + Insentif Guru Rp 15.000/siswa` dengan kalkulator otomatis dana insentif Rp 3.000/siswa).
  - **Tab `Log Aktivitas`:** Audit log kronologis setiap perubahan paket/data oleh Super Admin (`admin_audit_logs`).

---

## 4. Daftar Migrasi Database Supabase

File 1–12 seluruhnya sudah diterapkan pada proyek `owupuhtjbigbixtgltiz` (`2026-12-07 10:42 WIB`):

1. `0001_auth_profiles_schools.sql` — `schools`, `profiles`, helper RLS & trigger profil
2. `0002_schools_created_by_idx.sql` — Indeks `created_by` pada `schools`
3. `0003_classes_and_students.sql` — `classes`, `students` + RLS per guru
4. `0004_profile_avatar_and_onboarding.sql` — `avatar_id` dan `onboarding_completed_at` pada `profiles`
5. `0005_classes_jp_and_duration.sql` — `jp_per_minggu` dan `menit_per_jp` pada `classes`
6. `0006_teaching_schedules.sql` — `teaching_schedules` + RLS
7. `0007_attendance_and_journals.sql` — `teaching_sessions` dan `attendance_records` + RLS
8. `0008_materials_and_grades.sql` — `learning_materials`, `assessments`, `grade_entries` + RLS
9. `0009_class_join_code.sql` — Kolom unik `join_code` pada `classes`
10. `0010_assignments_and_submissions.sql` — `assignments` dan `assignment_submissions` + RLS per guru & tautan opsional ke `assessments`
11. `0011_cbt_bank_and_exams.sql` — `cbt_question_bank`, `cbt_exams`, `cbt_exam_questions`, `cbt_attempts` + RLS guru & 3 RPC `SECURITY DEFINER` portal ujian siswa
12. `0012_super_admin_saas.sql` — `platform_admins`, `school_subscriptions`, `teacher_subscriptions`, `admin_audit_logs`, plus `get_super_admin_overview` & `super_admin_merge_schools` (akun pemilik terdaftar di `platform_admins`)
13. `0013_super_admin_analytics_and_controls.sql` — *(Belum dijalankan di Supabase `owupuhtjbigbixtgltiz`)* Perluasan `get_super_admin_overview` (`activity_days` Sen–Sab, `attendance_summary`, `total_cbt_exams`, `total_cbt_attempts`, `total_sessions`, daftar `guardians`, `is_school_owner`, pengecualian `platform_admins` dari daftar guru) & izin pembuatan/kelola sekolah Super Admin (`schools.created_by` nullable + RLS `INSERT`/`UPDATE` Super Admin)
14. `0014_user_daily_activity_traffic.sql` — Trafik pengguna aktif harian untuk dashboard Super Admin
15. `0015_student_accounts_and_portal.sql` — *(Siap dijalankan di Supabase SQL Editor)* Tabel `student_credentials` + `student_sessions`, RPC kelola/reset password siswa oleh guru, serta RPC login & dashboard portal siswa (`/portal-siswa`)

*(Catatan Security Advisor: seluruh tabel bebas error/warning RLS; tersisa satu peringatan tingkat auth proyek `auth_leaked_password_protection` yang diaktifkan dari dashboard Supabase bila diperlukan).*

---

## 5. Daftar Spec Selesai (`docs/specs/done/`)

- `auth-supabase-google.md`
- `registration-onboarding-polish.md`
- `teacher-dashboard-cockpit.md`
- `class-jp-edit-and-gender.md`
- `teacher-schedule-timeline.md`
- `attendance-and-class-hub.md`
- `onboarding-schedule-ux.md`
- `phase2-materials-and-grades.md`
- `unified-class-and-students-hub.md`
- `mobile-first-attendance-ux.md`
- `phase3-assignments-and-productivity.md`
- `phase3b-cbt-and-question-bank.md`
- `phase3c-super-admin-saas.md`
- `phase3d-super-admin-v4-adaptation.md`
- `student-accounts-and-portal.md`
- `onboarding-and-register-simplification.md`

---

## 6. Rencana Fase Selanjutnya (Belum Dikerjakan)

Prioritas terdekat berdasarkan audit langsung:
0. **Fase 3E — Penyederhanaan Dashboard Super Admin (`/super-admin`):** Lihat [phase3e-super-admin-ux-simplification.md](specs/active/phase3e-super-admin-ux-simplification.md) — mengganti jargon teknis ke bahasa sehari-hari, meringkas 6 KPI menjadi 4 kartu inti, menampilkan daftar sekolah & catatan aktivitas langsung di layar depan (ala 2 kolom V4), menambah tindak lanjut sekolah nonaktif/kadaluarsa + panduan singkat 3 langkah, serta opsi *Mode Dukungan Sekolah*.

Modul pembelajaran yang masih berupa placeholder dan siap dibangun setelahnya:
1. **Pesan & Pengumuman (`/pengumuman`):** Komunikasi pengajar dan pembaruan untuk peran **Wali Murid** (`/dashboard` `GuardianDashboard`).
2. **Perluasan Portal Siswa (`/portal-siswa` — Materi, Tugas & Leger Nilai):** Fondasi akun siswa, reset kata sandi oleh guru, login tanpa Gmail, persentase kehadiran, jadwal, dan pintasan CBT sudah tersedia; tahap lanjutan menambahkan akses materi, daftar tugas, dan nilai rapor siswa.
3. **Kalender Akademik (`/kalender-akademik`):** Agenda sekolah, libur akademik, dan jadwal evaluasi semester *(ditunda setelah modul prioritas lain)*.

*(Langkah berikutnya: (1) Jalankan `supabase/migrations/0013_super_admin_analytics_and_controls.sql` di Supabase SQL Editor proyek `owupuhtjbigbixtgltiz`; (2) Eksekusi Fase 3E penyederhanaan UX `/super-admin` agar mudah dipahami langsung saat dibuka).*

---

## 7. Panduan Cepat Saat Membuka di Laptop / Komputer Baru

1. Jalankan `git pull origin main` untuk memastikan semua file dan memori ini terbaru.
2. Pasang variabel lingkungan lokal `.env.local` (Supabase URL + Publishable/Anon Key) sesuai `docs/DEPLOY.md` (jangan pernah commit `.env.local`).
3. Jalankan `npm install` lalu verifikasi cepat dengan:
   - `node --test src/lib/auth/*.test.ts src/lib/teacher/*.test.ts`
   - `npm run dev`
