# Spec Selesai — Perbaikan UX Onboarding 4 Langkah, Jadwal Multi-Sesi & Presensi Otomatis

- **Title / Type:** Done Spec (`docs/specs/done/onboarding-schedule-ux.md`)
- **Project / Scope:** `ruang-pintar-v5` — `TeacherOnboardingModal`, `ScheduleSessionBuilder`, `/jadwal-saya`, dan `/presensi-kelas`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Langkah 1 Onboarding: Tempat Mengajar Utama):** Langkah 1 menempatkan `Nama Tempat Mengajar` dan `Jenjang` di posisi teratas sebagai fokus utama, sementara pilihan Avatar dijadikan baris ikon ringkas yang tidak mendominasi modal.
- **AC-02 (Langkah 3 Onboarding Lebih Bersih — Kelas Pertama):** Langkah 3 berfokus pada `Nama Kelas Pertama`, `Tingkat Kelas`, dan pilihan bersih `Durasi 1 JP` (`35m`, `40m`, `45m`, atau kustom).
- **AC-03 (Langkah 4 Onboarding & Komponen Jadwal Multi-Sesi Bergaya Gambar 3):**
  - Komponen reusable `ScheduleSessionBuilder` digunakan di **Langkah 4 Onboarding (`4. Jadwal Pertama`)** maupun **`/jadwal-saya`**.
  - Mendukung satu atau banyak baris sesi (`Jam Ke`, `Hari`, `Jam Mulai`, `Jam Selesai` 24 jam WIB otomatis dihitung dari durasi kelas, tombol hapus baris, preview kartu `Daftar sesi`, dan tombol `+ Tambah jam mengajar`), serta validasi bentrok antar sesi.
  - Menyelesaikan onboarding menyimpan profil, kelas pertama, dan jadwal mengajar pertama sekaligus (`jp_per_minggu` dihitung otomatis dari sesi bila tersedia), sehingga Dashboard langsung menampilkan lini masa jadwal.
- **AC-04 (`/presensi-kelas` Otomatis Mengikuti Jadwal):**
  - Saat kelas dan tanggal dipilih, `resolveSuggestedSessionTiming` menentukan hari (`HariBelajar`) dari tanggal dan mencocokkan jadwal kelas tersebut.
  - Form presensi menampilkan ringkasan waktu otomatis (tidak memaksa isi manual `Jam Mulai` & `Jam Selesai`), sambil menyediakan tombol opsional `Ubah waktu` jika guru perlu jam pengganti.
