# Spec Aktif — PWA Installable, Dashboard Mobile, Navigasi Bawah Lengkung, Tutorial Pemula & UX Presensi Cepat

- **Title / Type:** Done Spec (`docs/specs/done/pwa-and-mobile-teacher-ux.md`)
- **Project / Scope:** `ruang-pintar-v5` — PWA (`src/app/manifest.ts`, `public/sw.js`, `src/app/layout.tsx`), Shell Mobile (`MobileBottomNav`, `Topbar`, `AcademicShell`), Dashboard Guru Mobile (`TeacherDashboard`, `TeacherGuidedTour`), dan Presensi Cepat (`AttendanceWorkspace`, `saveAttendanceSessionAction`, `buildAttendanceWhatsAppRecap`)
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-25
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Tujuan & Batasan
- Menjadikan Ruang Pintar V5 dapat dipasang sebagai **Progressive Web App (PWA)** di Android dan iOS (`display: "standalone"`, `start_url: "/dashboard"`, ikon 192px & 512px & Apple Touch Icon 180px, Service Worker cache statis aman tanpa menyimpan data sensitif antar pengguna).
- Menghadirkan antarmuka mobile (`< 768px`) bersih ala aplikasi Android/iOS dengan latar atmosferik biru-ke-putih, tipografi resmi (`Playfair Display`, `Times New Roman`, `JetBrains Mono`), dan tetap menjaga layout Desktop existing tetap utuh.
- Menjaga semua akses data tetap tunduk pada RLS Supabase & server action auth.

## 2. Kriteria Penerimaan (Acceptance Criteria)
- **AC-01 (PWA Installable):** `/manifest.webmanifest` tersedia dengan `name`, `short_name`, `start_url: "/dashboard"`, `display: "standalone"`, `theme_color: "#2563EB"`, dan ikon PNG `192x192` + `512x512`. `layout.tsx` memiliki metadata `appleWebApp` dan `viewport`. `public/sw.js` terdaftar aman di client tanpa mengganggu route API/Auth dan `src/proxy.ts` tidak mencegat `/manifest.webmanifest` atau `/sw.js`.
- **AC-02 (Curved-Notch Mobile Bottom Nav):** Navigasi bawah mobile (`MobileBottomNav`) menampilkan 5 tab sejajar untuk Guru (`Beranda`, `Jadwal`, `Presensi`, `Kelas`, `Akun`) dengan lengkungan takik bergeser dinamis dan ikon lingkaran melayang ber-ring biru pada tab yang sedang aktif, memakai palet biru-putih Ruang Pintar.
- **AC-03 (Mobile Beranda & Menu Mengajar):** Pada mobile (`< 768px`), Dashboard Guru menampilkan header sapaan tanggal + tombol `Panduan` blur tanpa border + avatar lingkaran, kartu hero `Kelas Berlangsung` gradasi biru-es ke kobalt dengan cincin progres putih animatif (`0% → target%`), strip 3 kartu metrik berikon (`Kehadiran`, `Perlu Nilai`, `Kelas Aktif`), grid `Menu Mengajar` 4x2 dengan 8 ikon SVG duotone custom tanpa kotak card warna-warni (plus efek kedekatan kursor pada perangkat pointer), jadwal hari ini, serta banner pasang PWA bila belum terpasang.
- **AC-04 (Header Sub-Halaman Kontekstual):** Saat berpindah dari `/dashboard` ke halaman lain (`/presensi-kelas`, `/jadwal-saya`, `/kelas-saya`, `/profil`, dll.) di mobile, header sapaan `"Halo, ..."` diganti dengan tombol kembali `←` dan judul halaman aktif.
- **AC-05 (Tutorial Interaktif Guru Baru):** Tombol `Panduan` di Beranda (dan pemicu otomatis satu kali bagi guru baru setelah auth/onboarding selesai) menjalankan tur sorotan 4 langkah dengan opsi `Lewati Tutorial`, `Sebelumnya`, dan `Lanjut →`.
- **AC-06 (UX Presensi Cepat Upgraded):** `AttendanceWorkspace` mendukung:
  - Avatar lingkaran di depan nomor absen tiap siswa,
  - Pill filter status (`Semua`, `H`, `T`, `S`, `I`, `A`) + pencarian nama/NISN,
  - Tombol bulat elegan (`H`, `T`, `S`, `I`, `A`),
  - Modal keterangan otomatis saat memilih `T`, `S`, atau `I` (tersimpan di `attendance_records.catatan` dan muncul di `buildAttendanceWhatsAppRecap`),
  - Paginasi 10 siswa per halaman (`← Sebelumnya`, nomor halaman, `Next →`),
  - Modal konfirmasi & sukses bergaya SweetAlert2 saat klik `Semua Hadir` dan saat presensi berhasil disimpan,
  - Input topik `Materi` opsional dengan tombol cepat `Pilih dari Materi` (mengambil materi kelas dari `fetchTeacherMaterials`) serta `Lanjut sesi lalu` (dari sesi terakhir kelas).
