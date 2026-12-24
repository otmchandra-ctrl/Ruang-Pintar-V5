# Keamanan & Kontrol Akses — Ruang Pintar V5

- **Title / Type:** SECURITY (`docs/SECURITY.md`)
- **Project / Scope:** `ruang-pintar-v5` — Autentikasi Supabase, Google OAuth, RLS PostgreSQL
- **Owner:** Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-05
- **Source responsibility:** Threat model ringkas, kontrol sesi/autentikasi, kebijakan RLS, validasi input, dan penanganan rahasia.
- **Related docs:** [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [TEST_PLAN.md](TEST_PLAN.md)

---

## 1. Klasifikasi Aset & Data Sensitif
- **Kredensial & Token Sesi:** Dikelola penuh oleh Supabase Auth melalui cookie HTTP-only via `@supabase/ssr`. Tidak ada penyimpanan password mentah maupun secret OAuth di aplikasi Next.js.
- **Data Profil Pengguna (`public.profiles`):** Email, nama lengkap, peran, keterkaitan sekolah, status trial. Termasuk data pribadi (PII) tingkat dasar.
- **Data Sekolah (`public.schools`):** Nama sekolah, jenjang, NPSN, lokasi (data institusi publik/non-sensitif).

## 2. Trust Boundaries & Matriks Otorisasi
| Aktor | Resource | Aksi | Kebijakan & Alasan |
| --- | --- | --- | --- |
| Pengunjung Anonim | `/`, `/masuk`, `/daftar`, `/lupa-sandi` | Baca / Submit Auth | Akses publik untuk landing & alur autentikasi |
| Pengunjung Anonim | `/dashboard`, `/lengkapi-profil` | Baca | **Ditolak** → redirect ke `/masuk` |
| Pengunjung Anonim | `public.schools` | Select (kolom direktori) | Diizinkan terbatas agar Wali Murid & Guru dapat mencari sekolah saat daftar |
| Pengunjung Anonim | `public.profiles` | Select / Insert / Update | **Ditolak oleh RLS** (`auth.uid() = id` tidak terpenuhi) |
| Pengguna Terautentikasi | `public.profiles` | Select / Insert / Update | Diizinkan **hanya untuk baris miliknya sendiri** (`auth.uid() = id`) |
| Pengguna Terautentikasi | `public.schools` | Insert | Diizinkan **hanya jika** `auth.uid() = created_by` |
| Pengguna Terautentikasi | `public.schools` | Update / Delete | **Ditolak** untuk pengguna biasa; **Diizinkan hanya untuk Super Admin** (`public.is_platform_super_admin()`) |
| Guru Terautentikasi | `public.classes`, `public.students` | Select / Insert / Update / Delete | Diizinkan **hanya untuk baris miliknya sendiri** (`(select auth.uid()) = teacher_id` serta verifikasi kepemilikan `class_id` saat insert siswa) |
| Guru Terautentikasi | `public.assignments`, `public.assignment_submissions` | Select / Insert / Update / Delete | Diizinkan **hanya untuk baris miliknya sendiri** (`(select auth.uid()) = teacher_id` serta verifikasi kepemilikan `class_id` / `assignments` / `assessments`) |
| Guru Terautentikasi | `public.cbt_question_bank`, `public.cbt_exams`, `public.cbt_exam_questions`, `public.cbt_attempts` | Select / Insert / Update / Delete | Diizinkan **hanya untuk baris miliknya sendiri** (`(select auth.uid()) = teacher_id`); `anon` tidak memiliki akses tabel langsung |
| Siswa (Anonim di `/ujian/[kode]`) | RPC `get_cbt_exam_portal_info`, `start_cbt_exam_session`, `submit_cbt_exam_attempt` | Execute RPC | `SECURITY DEFINER` (`set search_path = ''`); wajib cocok `kode_ujian` + `token_akses` + Nama/NISN kelas aktif; `kunci_jawaban` tidak pernah dikirim ke klien |
| Guru Terautentikasi | `public.student_credentials` (via RPC `teacher_*`) | Buat, reset sandi, aktif/nonaktif | Tabel dikunci `REVOKE ALL` dari `anon`/`authenticated`; RPC memverifikasi `auth.uid() = teacher_id` & otomatis menghapus `student_sessions` saat sandi di-reset |
| Siswa (`/masuk` tab Siswa & `/portal-siswa`) | `public.student_sessions` + RPC `student_*` | Login & baca dashboard pribadi | Token acak 32-byte disimpan di cookie `HttpOnly` (`rp_student_session`) dan hanya hash SHA-256-nya disimpan di DB; siswa hanya dapat melihat data miliknya yang aktif |
| Pemilik Platform (`platform_admins`) | `/super-admin`, `school_subscriptions`, `teacher_subscriptions`, `admin_audit_logs`, RPC `get_super_admin_overview` | Kelola SaaS & Lisensi | Diverifikasi melalui `public.is_platform_super_admin()`; pengguna non-admin tidak bisa menulis `platform_admins` maupun tabel langganan |

## 3. Ancaman Utama & Mitigasi
- **Open Redirect pada `/auth/callback` (`?next=...`):**
  - *Mitigasi:* Parameter `next` wajib disanitasi agar hanya menerima path relatif internal yang diawali `/` tunggal (menolak `//`, `http:`, `https:`, atau karakter kontrol), dengan fallback `/dashboard`.
- **Bypass Validasi Sisi Klien:**
  - *Mitigasi:* Validasi panjang/kompleksitas kata sandi, format email, pilihan `role` (`TEACHER` | `GUARDIAN`), `teacher_mode` (`TRIAL` | `JOIN`), dan `jenjang` dijalankan di modul validasi bersama (klien dan server) serta ditegakkan ulang oleh `CHECK` constraint di PostgreSQL.
- **Privilege Escalation / Pengubahan Profil Orang Lain:**
  - *Mitigasi:* Kebijakan RLS `auth.uid() = id` di `public.profiles` mencegah pengguna membaca atau mengubah profil milik pengguna lain meskipun memodifikasi request API.
- **Kebocoran Secret ke Git / Dokumen:**
  - *Mitigasi:* Hanya `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` yang dipakai di app; Google Client Secret disimpan di dashboard Supabase Auth (bukan di repo maupun env client). File `.env.local` wajib masuk `.gitignore`.

## 4. Hal Terbuka (`TBD`)
- **Konfigurasi Dashboard Eksternal (`TBD` - Owner: Pemilik Proyek):** Mengaktifkan Google Provider di Supabase Auth, menambahkan Authorized Redirect URI Supabase di Google Cloud Console, dan mendaftarkan URL produksi Vercel di Supabase Redirect URLs.
