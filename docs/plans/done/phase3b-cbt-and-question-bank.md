# Plan Selesai — Fase 3B: CBT Ujian Online & Bank Soal

- **Title / Type:** Done Plan (`docs/plans/done/phase3b-cbt-and-question-bank.md`)
- **Spec:** [phase3b-cbt-and-question-bank.md](../../specs/done/phase3b-cbt-and-question-bank.md)
- **Status:** `done`
- **Last updated:** 2026-12-07

## Urutan Eksekusi

1. **Migrasi Database & Keamanan (`supabase/migrations/0011_cbt_bank_and_exams.sql`):**
   - Buat tabel `cbt_question_bank`, `cbt_exams`, `cbt_exam_questions`, `cbt_attempts`, trigger `updated_at`, indeks performa, dan RLS ketat `(select auth.uid()) = teacher_id`.
   - Buat fungsi helper/RPC `SECURITY DEFINER` (`get_cbt_exam_portal_info`, `start_cbt_exam_session`, `submit_cbt_exam_attempt`) dengan `set search_path = ''` dan proteksi agar `kunci_jawaban` tidak pernah dikembalikan ke `anon`.

2. **Domain Logic & Unit Test (`src/lib/teacher/cbt.ts` & `src/lib/teacher/cbt.test.ts` — TDD `RED → GREEN`):**
   - Validasi input Bank Soal (`PG`, `BENAR_SALAH`, `ESAI`) dan Paket Ujian (durasi, rentang waktu 24 jam WIB, KKM, kode & token).
   - Kalkulator skor otomatis + skor gabungan esai ke skala `0–100`, pengacak soal/opsi deterministik, validator jendela waktu WIB, pembangun pesan WhatsApp, dan generator CSV hasil CBT aman formula injection.

3. **Data Loader & Server Actions (`src/lib/auth/workspace-context.ts` & `src/app/actions/workspace.ts`):**
   - Tambah `fetchTeacherCbtData` dengan degradasi aman (`schemaReady`).
   - Tambah Server Actions guru: `saveCbtQuestionAction`, `deleteCbtQuestionAction`, `saveCbtExamAction`, `toggleCbtExamStatusAction`, `deleteCbtExamAction`, `gradeCbtEssayAndSyncAction`, `resetCbtAttemptAction`, `syncCbtResultsToGradebookAction`.

4. **Antarmuka Kokpit Guru (`src/components/teacher/CbtWorkspace.tsx` & `src/app/(workspace)/cbt-ujian/page.tsx`):**
   - 3 tab mobile-first (`Bank Soal`, `Paket Ujian`, `Hasil & Koreksi`), integrasi `TimePicker24H` dan `WorkspaceToastProvider`, mode pratinjau ujian untuk guru, rekap WA, dan ekspor CSV.

5. **Portal Ujian Siswa (`src/app/ujian/[kode]/page.tsx` & `src/components/cbt/StudentExamPortal.tsx`):**
   - Halaman publik khusus siswa dengan verifikasi Token + Nama/NISN, timer mundur, acak soal & opsi, deteksi pindah tab ringan, penyimpanan draf sementara, dan tampilan hasil.

6. **Verifikasi Menyeluruh & Sinkronisasi Dokumen:**
   - Jalankan `node --test src/lib/auth/*.test.ts src/lib/teacher/*.test.ts`, `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
   - Perbarui `HANDOFF_SESSION.md`, `ARCHITECTURE.md`, `SECURITY.md`, dan arsipkan spec/plan ke `docs/*/done/` setelah seluruh kriteria lulus.
