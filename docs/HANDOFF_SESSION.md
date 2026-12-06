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
- **Status Terakhir Sebelum Handoff (`2026-12-07`):**
  - Commit terbaru di `main`: `44453b6` (`feat(attendance): mobile-first 3-tab Presensi & Jurnal with 1-tap H/T/S/I/A, WA recap, and sticky mobile save bar`)
  - Deployment Vercel `dpl_Gpe4ywuC1hJbDHnK1i5GS9C7wV6o`: **`READY`**
  - Unit Test: **`57/57` lulus** (`29` suite) via `node --test src/lib/auth/*.test.ts src/lib/teacher/*.test.ts`

---

## 2. Preferensi & Gaya Kerja Pemilik Proyek (Wajib Diikuti)

1. **Bahasa & Gaya Komunikasi:**
   - Gunakan **Bahasa Indonesia** yang sederhana, jelas, dan mudah dipahami tanpa istilah teknis berlebihan.
   - Bila mengusulkan perubahan/desain baru, gunakan wawancara singkat bertahap dengan rekomendasi utama dan alasan yang jelas.
2. **Standar Tipografi & Waktu:**
   - Heading: `Space Grotesk`, angka/skor/kode/tabel/jam: `Space Mono`, isi teks: `Plus Jakarta Sans`.
   - **Format Jam Wajib 24 Jam WIB:** Dilarang memakai format `AM/PM`. Semua input waktu harus memakai komponen `TimePicker24H` (`src/components/ui/time-picker-24h.tsx`).
3. **Standar Umpan Balik UI:**
   - Setiap aksi simpan, ubah, hapus, salin, atau unduh wajib memberi notifikasi toast mengambang bergaya Toastr/SweetAlert2 via `WorkspaceToastProvider` (`src/components/ui/workspace-toast.tsx`) di `AcademicShell` (`src/components/shell/academic-shell.tsx`).
4. **Standar Responsif & Mobile-First:**
   - Nyaman dipakai dari layar ponsel (`360–414px`): hindari tabel horizontal 6+ kolom yang memaksa *scroll* samping, hindari popup modal kecil dengan *double scroll*, dan gunakan kontrol 1-ketuk ramah ibu jari.
5. **Alur Rilis & Verifikasi:**
   - Setiap perubahan perilaku menggunakan siklus TDD `RED → GREEN`.
   - Selalu verifikasi lengkap sebelum commit/push: `node --test`, `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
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

---

## 4. Daftar Migrasi Database Supabase (Sudah Diterapkan)

Semua file ada di `supabase/migrations/` dan sudah aktif dengan PostgreSQL RLS pada proyek `owupuhtjbigbixtgltiz`:

1. `0001_auth_profiles_schools.sql` — `schools`, `profiles`, helper RLS & trigger profil
2. `0002_schools_created_by_idx.sql` — Indeks `created_by` pada `schools`
3. `0003_classes_and_students.sql` — `classes`, `students` + RLS per guru
4. `0004_profile_avatar_and_onboarding.sql` — `avatar_id` dan `onboarding_completed_at` pada `profiles`
5. `0005_classes_jp_and_duration.sql` — `jp_per_minggu` dan `menit_per_jp` pada `classes`
6. `0006_teaching_schedules.sql` — `teaching_schedules` + RLS
7. `0007_attendance_and_journals.sql` — `teaching_sessions` dan `attendance_records` + RLS
8. `0008_materials_and_grades.sql` — `learning_materials`, `assessments`, `grade_entries` + RLS
9. `0009_class_join_code.sql` — Kolom unik `join_code` pada `classes`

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

---

## 6. Rencana Fase Selanjutnya (Belum Dikerjakan)

Modul yang saat ini masih berupa placeholder dan siap dibangun pada **Fase 3+**:
1. **Pembelajaran & Tugas (`/sesi-pembelajaran`):** Penugasan terstruktur per kelas, tenggat pengumpulan, dan integrasi penilaian.
2. **CBT & Bank Soal (`/cbt-ujian`):** Pembuatan paket ujian/kuis, bank soal, durasi ujian, dan skor otomatis ke Buku Nilai.
3. **Kalender Akademik (`/kalender-akademik`):** Agenda sekolah, libur akademik, dan jadwal evaluasi semester.
4. **Pesan & Pengumuman (`/pengumuman`):** Komunikasi pengajar dan pembaruan untuk peran **Wali Murid** (`/dashboard` `GuardianDashboard`).
5. **Portal Gabung Siswa via `join_code`:** Alur bagi murid untuk bergabung ke kelas memakai kode `XDKV1-...` yang sudah disiapkan di Tab Pengaturan kelas.

---

## 7. Panduan Cepat Saat Membuka di Laptop / Komputer Baru

1. Jalankan `git pull origin main` untuk memastikan semua file dan memori ini terbaru.
2. Pasang variabel lingkungan lokal `.env.local` (Supabase URL + Publishable/Anon Key) sesuai `docs/DEPLOY.md` (jangan pernah commit `.env.local`).
3. Jalankan `npm install` lalu verifikasi cepat dengan:
   - `node --test src/lib/auth/*.test.ts src/lib/teacher/*.test.ts`
   - `npm run dev`
