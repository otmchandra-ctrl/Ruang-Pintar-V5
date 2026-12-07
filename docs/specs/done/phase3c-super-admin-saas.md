# Spec Selesai — Fase 3C: Dashboard Super Admin SaaS Tahap 1

- **Title / Type:** Done Spec (`docs/specs/done/phase3c-super-admin-saas.md`)
- **Project / Scope:** `ruang-pintar-v5` — Keamanan `platform_admins`, skema langganan guru & sekolah, fungsi RPC lintas-tenant khusus pemilik platform, rute `/super-admin`, serta unit test & audit log
- **Owner:** Pemilik Proyek & Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-07
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md), [HANDOFF_SESSION](../../HANDOFF_SESSION.md)

## 1. Perilaku & Kriteria Penerimaan

- **AC-01 (Keamanan Ketat `SUPER_ADMIN` Anti-Self-Escalation):**
  - Wewenang Super Admin disimpan di tabel terpisah `public.platform_admins` (`user_id` PK -> `auth.users(id)`), **bukan** di kolom `profiles` yang bisa diubah oleh pengguna.
  - Tidak ada kebijakan `INSERT/UPDATE/DELETE` pada `public.platform_admins`, `public.teacher_subscriptions`, atau `public.school_subscriptions` untuk pengguna biasa; mutasi hanya diizinkan bila `public.is_platform_super_admin()` bernilai `true`.
  - Rute `/super-admin` terproteksi oleh `src/lib/supabase/proxy.ts` dan diverifikasi ulang di Server Component & Server Actions; pengguna non-admin mendapat tampilan 403 aman tanpa membocorkan data tenant.

- **AC-02 (Skema Paket Langganan SaaS & Insentif Guru Sekolah):**
  - Mendukung status paket guru (`TRIAL`, `GURU_PRO` Rp 15.000/bln, `GURU_AI` Rp 35.000/bln, `SCHOOL_SPONSORED`, `FREE_LIMITED`) serta status (`ACTIVE`, `EXPIRED`, `SUSPENDED`).
  - Mendukung status lisensi sekolah (`FREE`, `SCHOOL_REGULAR` Rp 5.000/siswa/bln, `SCHOOL_PREMIUM` Rp 15.000/siswa/bln dengan alokasi insentif guru Rp 3.000/siswa/bln).
  - Bila sebuah sekolah memiliki lisensi sekolah aktif (`SCHOOL_REGULAR` atau `SCHOOL_PREMIUM`), seluruh guru yang terhubung ke sekolah tersebut otomatis memiliki status efektif **Sponsor Sekolah (Pro)**.

- **AC-03 (Kokpit `/super-admin` Tahap 1 — Mobile-First 4 Tab):**
  - **Tab `Ringkasan SaaS`:** KPI pertumbuhan platform (Total Sekolah, Guru Trial Aktif, Trial Habis, Guru Pro/AI, Sekolah Berlisensi, Total Siswa, Ujian CBT Aktif, Estimasi MRR, serta Total Dana Insentif Guru Sekolah), ditambah daftar guru yang masa trial-nya segera berakhir (≤ 5 hari) atau baru habis.
  - **Tab `Manajemen Guru`:** Pencarian dan filter guru, perpanjangan masa trial (`+14/+30/+90` hari), aktivasi/ubah paket (`Guru Pro Rp 15.000`, `Guru Pintar AI Rp 35.000`, `Terbatas`), suspend/pulihkan akun, dan ekspor `.CSV` aman *formula injection*.
  - **Tab `Sekolah & Lisensi`:** Pencarian sekolah, edit profil sekolah (nama, jenjang, NPSN, lokasi), gabungkan sekolah duplikat (`super_admin_merge_schools`), serta pengaturan lisensi sekolah lengkap dengan kalkulator otomatis tagihan & alokasi insentif guru Rp 3.000/siswa.
  - **Tab `Log Aktivitas`:** Mencatat setiap aksi admin (`admin_audit_logs`) untuk akuntabilitas.
  - Degradasi mulus bila migrasi `0012` belum dijalankan di Supabase.
