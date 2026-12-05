# Spec Aktif — Dashboard Guru (AcademicShell & Teaching Command Center)

- **Title / Type:** Active Spec (`docs/specs/active/teacher-dashboard-cockpit.md`)
- **Project / Scope:** `ruang-pintar-v5` — Dashboard Guru gaya `Ruang-Pintar`, tabel `classes` & `students`, dan halaman `/kelas-saya`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-05
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md), [Plan](../active/teacher-dashboard-cockpit.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (AcademicShell):** `/dashboard` dan `/kelas-saya` menggunakan shell terpadu (`Sidebar` biru gradien, `Topbar` dengan toggle sidebar + `ThemeSwitcher` + `UserMenu`, `MobileDrawer`, `MobileBottomNav`).
- **AC-02 (Teaching Command Center di `/dashboard` untuk `TEACHER`):** Menampilkan Hero Greeting Banner (`Halo, {nama}!`, `TeacherTrialPill` real dari `trial_ends_at`, tombol `Presensi Kilat 15 Detik` & `Perangkat Ajar`, maskot `astronaut-desk-hero.png`), 5 kartu `TeacherKpiGrid` (dengan data nyata `classes` & `students`), `PerformanceBarChart`, `TeacherAttendanceCard` (`DonutGauge` + filter rombel), dan `TeachingTimelineRail` (Jadwal Mengajar + Agenda & Pengumuman).
- **AC-03 (Data Nyata Kelas & Siswa):** Guru dapat membuat kelas baru dan menambah siswa di `/kelas-saya`, tersimpan di `public.classes` dan `public.students` (dilindungi RLS `teacher_id = auth.uid()`), dan langsung terhitung pada KPI `Total Kelas`, `Mapel`, dan `Siswa Workspace` di `/dashboard`.
- **AC-04 (Navigasi Aman Tanpa 404):** Tautan menu sidebar/cockpit untuk modul tahap berikutnya (`/presensi-kelas`, `/materi`, `/jadwal-saya`, `/sesi-pembelajaran`, `/penilaian`, `/cbt-ujian`, `/pengumuman`, `/kalender-akademik`, `/data-siswa`, `/profil`, `/bantuan`, `/ganti-password`) diarahkan ke halaman modul terarah yang menjelaskan status & tautan kembali ke `/dashboard` atau `/kelas-saya` (atau halaman fungsional untuk `/ganti-password` & `/data-siswa` jika relevan).
- **AC-05 (Logout Terpusat):** `POST /api/auth/logout` mengakhiri sesi Supabase dan mengarahkan kembali ke `/`.
