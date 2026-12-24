# Arsitektur Sistem — Ruang Pintar V5 (Auth & Supabase)

- **Title / Type:** ARCHITECTURE (`docs/ARCHITECTURE.md`)
- **Project / Scope:** `ruang-pintar-v5` — Next.js App Router + Supabase Auth & PostgreSQL + Vercel
- **Owner:** Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-05
- **Source responsibility:** Struktur modul, alur autentikasi/data, batas integrasi, skema database konseptual, dan kendala runtime.
- **Related docs:** [PRD.md](PRD.md), [SECURITY.md](SECURITY.md), [TEST_PLAN.md](TEST_PLAN.md), [AGENTS.md](../AGENTS.md)

---

## 1. Konteks & Stack Runtime
- **Frontend & SSR:** Next.js `16.5.0` (App Router), React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`.
- **Deployment Target:** Vercel (serverless/edge-compatible Node runtime).
- **Auth & Database:** Supabase (`@supabase/supabase-js` + `@supabase/ssr`) menggunakan Supabase Auth (Email/Password + Google OAuth PKCE) dan Supabase PostgreSQL.
- **Catatan Next.js `16.5.0`:** Konfigurasi `next.config.ts` mengaktifkan `cacheComponents: true`. Seluruh halaman yang membaca `cookies()`, `headers()`, atau sesi Supabase harus ditangani sesuai aturan Next.js 16.5 (menggunakan `connection()` / dynamic boundary / `<Suspense>` bila diperlukan agar `next build` tidak gagal prerender).

## 2. Struktur Rute & Modul
- `src/lib/supabase/client.ts` — Browser Supabase client (`createBrowserClient`).
- `src/lib/supabase/server.ts` — Server Supabase client (`createServerClient` dengan `cookies()` Next.js).
- `src/lib/supabase/proxy.ts` & `src/proxy.ts` — Refresh sesi Supabase dan proteksi rute `/dashboard` & `/lengkapi-profil` menggunakan konvensi `proxy.ts` Next.js 16.5.
- `src/lib/auth/validation.ts` — Validasi input form, aturan password kuat, sanitasi `next` redirect path, serta helper kalkulasi sisa hari Trial 30 Hari.
- `src/lib/auth/onboarding.ts` — Logika *profile provisioning* dan pencarian/pembuatan sekolah.
- **Rute Publik & Auth:**
  - `/masuk` (`src/app/masuk/page.tsx`) — Login form **Guru & Wali** (+ Google OAuth) serta tab **Siswa** (`Kode Siswa`/`NISN` + Kata Sandi).
  - `/daftar` (`src/app/daftar/page.tsx`) — Registrasi Guru Mandiri / Wali Murid + tombol Google OAuth.
  - `/lupa-sandi` (`src/app/lupa-sandi/page.tsx`) — Permintaan email reset kata sandi.
  - `/atur-ulang-sandi` (`src/app/atur-ulang-sandi/page.tsx`) — Pembaruan kata sandi setelah klik tautan email.
  - `/auth/callback` (`src/app/auth/callback/route.ts`) — Penukaran `code` PKCE Supabase menjadi sesi cookie, sinkronisasi profil dari metadata jika ada, lalu redirect ke `/dashboard` atau `/lengkapi-profil`.
  - `/login`, `/register`, `/forgot-password` — Redirect rute kompatibilitas ke `/masuk`, `/daftar`, `/lupa-sandi`.
- **Rute Terproteksi:**
  - `/lengkapi-profil` (`src/app/lengkapi-profil/page.tsx`) — Menuntaskan peran & sekolah untuk pengguna Google baru.
  - `/dashboard` (`src/app/dashboard/page.tsx`) — Workspace terpadu dengan `AcademicShell`, `TeacherDashboard` (Teaching Command Center), dan `GuardianDashboard`.
  - `/kelas-saya` & `/data-siswa` — Manajemen kelas/rombel dan daftar siswa nyata guru di Supabase.
  - `/profil`, `/api/auth/logout`, `/api/student/login`, `/api/student/logout`, `/portal-siswa` (Dashboard Siswa untuk melihat profil kelas, persentase kehadiran real-time, riwayat pertemuan, jadwal, dan ujian CBT aktif), `/super-admin` (kokpit Super Admin SaaS khusus pemilik platform), `/ujian/[kode]` (portal CBT siswa via kode ruang & token akses), serta halaman modul terarah (`/materi`, `/presensi-kelas`, `/sesi-pembelajaran`, `/penilaian`, `/cbt-ujian`, `/pengumuman`, `/jadwal-saya`, `/kalender-akademik`, `/bantuan`).

## 3. Alur Data & Autentikasi
1. **Login / Daftar dengan Google:**
   - Klien memanggil `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: "${origin}/auth/callback" } })`.
   - Google mengembalikan pengguna ke `/auth/callback?code=...`.
   - Server menukar `code` dengan sesi via `exchangeCodeForSession(code)`, lalu mengecek baris di tabel `public.profiles` untuk `auth.uid()`.
   - Jika profil belum ada → redirect ke `/lengkapi-profil`. Jika sudah ada → redirect ke `/dashboard` (atau `next` yang tervalidasi aman).
2. **Daftar dengan Email & Kata Sandi:**
   - Validasi input di klien & server.
   - Memanggil `supabase.auth.signUp({ email, password, options: { data: metadata, emailRedirectTo } })`.
   - Jika sesi langsung aktif (`session !== null`), profil & sekolah langsung dibuat di `public.schools` dan `public.profiles`, lalu diarahkan ke `/dashboard`.
   - Jika `session === null` (Supabase mewajibkan konfirmasi email), metadata onboarding tersimpan di `user_metadata`; saat tautan verifikasi diklik ke `/auth/callback`, profil otomatis diprovisioning dari metadata tersebut.
3. **Graceful Degradation saat Env Belum Terpasang:**
   - Bila `NEXT_PUBLIC_SUPABASE_URL` atau `NEXT_PUBLIC_SUPABASE_ANON_KEY` belum disetel, landing page (`/`) tetap berjalan normal (`user = null`) dan halaman auth menampilkan pesan konfigurasi yang jelas tanpa crash 500.

## 4. Skema Database (`supabase/migrations/`)
- **`public.schools`**: `id (uuid PK)`, `nama (text)`, `jenjang (SD|SMP|SMA|SMK|UMUM)`, `npsn (text nullable)`, `lokasi (text nullable)`, `created_by (uuid nullable -> auth.users)`, `created_at (timestamptz)`.
- **`public.profiles`**: `id (uuid PK -> auth.users.id)`, `email (text)`, `nama_lengkap (text)`, `role (TEACHER|GUARDIAN)`, `teacher_mode (TRIAL|JOIN nullable)`, `school_id (uuid nullable -> public.schools.id)`, `trial_starts_at (timestamptz nullable)`, `trial_ends_at (timestamptz nullable)`, `created_at (timestamptz)`, `updated_at (timestamptz)`.
- **`public.classes`**: `id (uuid PK)`, `teacher_id (uuid -> auth.users.id)`, `school_id (uuid nullable -> public.schools.id)`, `nama_kelas (text)`, `mata_pelajaran (text)`, `tingkat (text nullable)`, `tahun_ajaran (text)`, `created_at (timestamptz)`, `updated_at (timestamptz)`.
- **`public.students`**: `id (uuid PK)`, `class_id (uuid -> public.classes.id)`, `teacher_id (uuid -> auth.users.id)`, `nama_lengkap (text)`, `nisn (text nullable)`, `jenis_kelamin (L|P nullable)`, `created_at (timestamptz)`.
- **`public.assignments` & `public.assignment_submissions`** (`0010_assignments_and_submissions.sql`): penugasan per kelas (tenggat tanggal + jam 24H WIB, tautan opsional ke `public.assessments`) dan status pengumpulan/nilai per siswa di bawah proteksi RLS.
- **`public.cbt_question_bank`, `public.cbt_exams`, `public.cbt_exam_questions`, `public.cbt_attempts`** (`0011_cbt_bank_and_exams.sql`): bank soal guru (PG, Benar/Salah, Esai), paket ujian CBT dengan jadwal 24H WIB & token akses, serta hasil/log pengawasan siswa di bawah RLS guru plus 3 RPC `SECURITY DEFINER` (`get_cbt_exam_portal_info`, `start_cbt_exam_session`, `submit_cbt_exam_attempt`) untuk portal siswa `/ujian/[kode]`.
- **`public.platform_admins`, `public.school_subscriptions`, `public.teacher_subscriptions`, `public.admin_audit_logs`** (`0012_super_admin_saas.sql` & `0013_super_admin_analytics_and_controls.sql`): kontrol akses Super Admin SaaS terpisah, langganan sekolah (termasuk alokasi insentif guru), langganan guru mandiri, log aktivitas admin, serta RPC `get_super_admin_overview` (termasuk analitik KBM Sen–Sab, ringkasan kehadiran ekosistem, CBT/sesi, dan direktori guru/wali murid) dan `super_admin_merge_schools`.
- **`public.student_credentials` & `public.student_sessions`** (`0015_student_accounts_and_portal.sql`): kredensial login siswa (`kode_siswa` unik + hash bcrypt `pin_hash` + `is_active`) dan sesi cookie `HttpOnly` (`token_hash` SHA-256) yang dikelola penuh oleh guru via RPC terautentikasi (`teacher_set_student_password`, `teacher_bulk_generate_student_accounts`, `teacher_toggle_student_account`, `teacher_get_class_student_accounts`) dan diakses siswa via RPC portal (`student_login_portal`, `student_get_portal_dashboard`, `student_logout_portal`).

## 5. Variabel Lingkungan (`Environment Variables`)
- `NEXT_PUBLIC_SUPABASE_URL` — URL project Supabase (wajib untuk auth & DB aktif).
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anon/publishable key Supabase (aman untuk browser dengan RLS aktif).
- *Catatan:* Tidak ada `SUPABASE_SERVICE_ROLE_KEY` yang dibutuhkan di fase ini karena seluruh aksi profil & sekolah dijalankan oleh pengguna terautentikasi di bawah proteksi RLS.
