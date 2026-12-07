# Plan Selesai — Fase 3A: Pembelajaran & Tugas, Impor Siswa Massal, dan Ekspor Presensi

- **Status:** `done`
- **Related Spec:** [phase3-assignments-and-productivity.md](../../specs/done/phase3-assignments-and-productivity.md)

## Urutan Kerja

1. Buat migrasi SQL `supabase/migrations/0010_assignments_and_submissions.sql` lengkap dengan indeks, trigger `updated_at`, dan kebijakan RLS ketat (`assignments` & `assignment_submissions`).
2. Tulis unit test (`RED`) lalu implementasikan (`GREEN`):
   - `src/lib/teacher/assignments.ts` & `src/lib/teacher/assignments.test.ts` (validasi tugas, validasi nilai/status kumpul, ringkasan progres, format Rekap WA, rekap per kelas).
   - Penambahan helper & test `parseBulkStudentsInput` di `src/lib/teacher/classes.ts` & `src/lib/teacher/classes.test.ts`.
   - Penambahan helper & test `buildAttendanceRecapCsv` di `src/lib/teacher/attendance.ts` & `src/lib/teacher/attendance.test.ts`.
3. Perbarui `src/lib/auth/workspace-context.ts` (loader `fetchTeacherAssignmentsData` dengan degradasi aman) dan `src/app/actions/workspace.ts` (server actions CRUD tugas, simpan batch pemeriksaan/nilai tugas + sinkron `assessments`/`grade_entries`, serta revalidate `/sesi-pembelajaran`).
4. Bangun UI `src/components/teacher/AssignmentsWorkspace.tsx` dan sambungkan ke `src/app/(workspace)/sesi-pembelajaran/page.tsx`.
5. Tambahkan panel **Impor Massal Siswa** di `src/components/teacher/ClassHubDetail.tsx`, tombol **Ekspor CSV** di `src/components/teacher/AttendanceWorkspace.tsx`, serta integrasi KPI/ringkasan di `src/app/(workspace)/dashboard/page.tsx` dan `src/app/(workspace)/kelas-saya/[id]/page.tsx`.
6. Jalankan verifikasi penuh (`node --test`, `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm run build`), lalu perbarui dokumen canonical dan arsipkan spec/plan ke `done/`.
