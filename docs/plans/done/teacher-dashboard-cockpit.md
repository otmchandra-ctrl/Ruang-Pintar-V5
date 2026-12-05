# Plan Aktif — Dashboard Guru & Manajemen Kelas Awal

- **Title / Type:** Active Plan (`docs/plans/active/teacher-dashboard-cockpit.md`)
- **Project / Scope:** `ruang-pintar-v5`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-05
- **Related docs:** [Spec](teacher-dashboard-cockpit.md), [TEST_PLAN](../../TEST_PLAN.md), [ARCHITECTURE](../../ARCHITECTURE.md)

## 1. Urutan Tugas
1. Salin aset `astronaut-desk-hero.png` ke `public/images/illustrations/`.
2. Buat migrasi `supabase/migrations/0003_classes_and_students.sql` dan terapkan ke Supabase (`owupuhtjbigbixtgltiz`) via MCP.
3. Tulis unit test (`RED`) untuk validasi kelas/siswa dan agregasi metrik KPI di `src/lib/teacher/classes.test.ts`, lalu implementasikan `src/lib/teacher/classes.ts` (`GREEN`).
4. Porting `ThemeProvider`, `ThemeSwitcher`, `AcademicShell`, `Sidebar`, `Topbar`, `MobileDrawer`, `MobileBottomNav`, `UserMenu`, dan komponen cockpit `TeacherDashboard` ke `src/components/shell/` dan `src/components/dashboard/`.
5. Bangun halaman `/dashboard` (role-aware untuk Guru & Wali Murid), `/kelas-saya` (CRUD kelas & daftar siswa nyata di Supabase), `/api/auth/logout`, serta halaman status modul yang rapi.
6. Jalankan `node --test src/lib/**/*.test.ts`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build`, lalu push ke `main` & verifikasi deployment Vercel.
