# Plan Aktif — Akun Siswa (Kelola & Reset Sandi oleh Guru) + Portal Dashboard Siswa

- **Title / Type:** Active Plan (`docs/plans/active/student-accounts-and-portal.md`)
- **Related Spec:** [student-accounts-and-portal.md](../../specs/active/student-accounts-and-portal.md)
- **Status:** `active`
- **Last updated:** 2026-12-14

---

## Tahapan Eksekusi

1. **Migrasi Database & RPC Aman (`supabase/migrations/0015_student_accounts_and_portal.sql`)**
   - Pastikan `pgcrypto` tersedia dan buat tabel `public.student_credentials` + `public.student_sessions` (RLS aktif + `REVOKE ALL` dari `anon, authenticated` agar `pin_hash` & `token_hash` tidak bisa dibaca langsung dari REST API).
   - RPC khusus Guru (`TO authenticated`, verifikasi `auth.uid() = teacher_id`):
     - `teacher_get_class_student_accounts(p_class_id uuid)`
     - `teacher_set_student_password(p_student_id uuid, p_new_password text)`
     - `teacher_bulk_generate_student_accounts(p_class_id uuid, p_passwords_json jsonb)`
     - `teacher_toggle_student_account(p_student_id uuid, p_is_active boolean)`
   - RPC Portal Siswa (`TO anon, authenticated`, hanya mengembalikan data milik sesi valid atau error generik):
     - `student_login_portal(p_identifier text, p_password text, p_class_code text default null, p_session_token text default null)`
     - `student_get_portal_dashboard(p_session_token text)`
     - `student_logout_portal(p_session_token text)`
2. **Domain Helpers & Unit Tests (`src/lib/student/portal.ts` + `src/lib/student/portal.test.ts`)**
   - Generator kode siswa (`S-XXXXXX`), generator kata sandi sementara yang mudah dibaca, validasi kata sandi siswa (min 6 karakter), normalisasi identifier (`kode_siswa` / `NISN`), serta kalkulasi ringkasan persentase kehadiran portal siswa menggunakan `computeAttendanceRate` dari `src/lib/teacher/attendance.ts`.
   - Verifikasi siklus RED → GREEN dengan `node --test`.
3. **Sisi Guru: Server Actions & UI Tab Siswa (`ClassHubDetail.tsx`)**
   - Tambah server actions di `src/app/actions/workspace.ts` (`setStudentPasswordAction`, `bulkGenerateStudentAccountsAction`, `toggleStudentAccountAction`).
   - Muat status akun siswa kelas di `src/app/(workspace)/kelas-saya/[id]/page.tsx` (graceful fallback bila migrasi `0015` belum dijalankan di DB).
   - Update Tab Siswa di `src/components/teacher/ClassHubDetail.tsx`: kolom status akun & Kode Siswa, tombol modal **Kelola Akun / Reset Sandi** per siswa, serta panel **Buat Akun Massal**.
4. **Sisi Siswa: Route Auth Cookie, Tab Login `/masuk`, & Halaman `/portal-siswa`**
   - Route handler / server action login & logout siswa (`/api/student/login`, `/api/student/logout`) yang menyimpan token acak ke cookie `HttpOnly` `rp_student_session`.
   - Tab **"Siswa"** di `src/components/auth/LoginForm.tsx` dan rute kompatibilitas `/portal-siswa`.
   - UI `src/components/student/StudentPortalDashboard.tsx` + `src/app/portal-siswa/page.tsx`: hero profil kelas, kartu **Persentase Kehadiran** + progress gauge + rincian `H/T/S/I/A`, riwayat presensi & jurnal KBM, jadwal kelas, serta pintasan Ujian CBT Aktif.
5. **Verifikasi & Dokumentasi**
   - Jalankan `node --test`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
   - Perbarui `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/TEST_PLAN.md`, `docs/HANDOFF_SESSION.md`, dan arsipkan spec/plan ke `done/`.
