# Plan Selesai — Fase 3C: Dashboard Super Admin SaaS Tahap 1

- **Title / Type:** Done Plan (`docs/plans/done/phase3c-super-admin-saas.md`)
- **Spec:** [phase3c-super-admin-saas.md](../../specs/done/phase3c-super-admin-saas.md)
- **Status:** `done`
- **Last updated:** 2026-12-07

## Urutan Eksekusi

1. **Migrasi Database & Keamanan (`supabase/migrations/0012_super_admin_saas.sql`):**
   - Buat tabel `platform_admins`, `school_subscriptions`, `teacher_subscriptions`, `admin_audit_logs`.
   - Buat fungsi `is_platform_super_admin()`, `get_super_admin_overview()`, dan `super_admin_merge_schools(...)` dengan `SECURITY DEFINER` + `set search_path = ''`.
   - Buka kebijakan `UPDATE/DELETE` pada `public.schools` khusus bagi `is_platform_super_admin()`.

2. **Domain Logic & Unit Test (`src/lib/admin/super-admin.ts` & `src/lib/admin/super-admin.test.ts` — TDD `RED → GREEN`):**
   - Resolusi paket efektif guru (prioritas: suspend > lisensi sekolah aktif > paket berbayar guru > trial > terbatas).
   - Kalkulasi KPI SaaS (MRR, konversi, dana insentif Rp 3.000/siswa, guru trial hampir habis).
   - Validasi edit sekolah, perubahan paket guru/sekolah, formatter Rupiah, dan ekspor CSV aman.

3. **Integrasi Konteks Auth, Shell & Server Actions:**
   - Tambah `/super-admin` ke `PROTECTED_PREFIXES` (`proxy.ts`) dan `WORKSPACE_PATHS` (`actions/workspace.ts`).
   - Deteksi `is_super_admin` pada `requireWorkspaceContext()` (`workspace-context.ts`) + `fetchSuperAdminOverview()`.
   - Tambah tautan menu `Super Admin SaaS` di Sidebar/Drawer khusus pemilik platform.
   - Tambah Server Actions terproteksi Super Admin di `src/app/actions/workspace.ts`.

4. **Antarmuka `/super-admin` (`src/components/admin/SuperAdminWorkspace.tsx` & `src/app/(workspace)/super-admin/page.tsx`):**
   - 4 tab mobile-first dengan `WorkspaceToastProvider` dan akses 403 aman bila bukan admin.

5. **Verifikasi & Sinkronisasi Dokumen:**
   - Jalankan seluruh unit test, `tsc --noEmit`, `eslint`, dan `next build`, lalu sinkronkan `HANDOFF_SESSION.md`, `ARCHITECTURE.md`, `SECURITY.md`, serta arsipkan spec/plan ke `done/`.
