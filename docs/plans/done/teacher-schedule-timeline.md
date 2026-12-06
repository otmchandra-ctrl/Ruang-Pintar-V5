# Plan Aktif — Jadwal Mengajar Guru (/jadwal-saya) & Timeline Dashboard

- **Status:** `done`
- **Related Spec:** [teacher-schedule-timeline.md](../../specs/done/teacher-schedule-timeline.md)

## Urutan Kerja
1. Terapkan migrasi `0006_teaching_schedules.sql` ke Supabase `owupuhtjbigbixtgltiz`.
2. Tulis domain helper `src/lib/teacher/schedules.ts` & unit test `src/lib/teacher/schedules.test.ts` (`RED → GREEN`).
3. Tambah `fetchTeacherSchedules` di `workspace-context.ts` & revalidasi `/jadwal-saya` di `workspace.ts`.
4. Bangun `ScheduleManager.tsx` & aktifkan `/jadwal-saya/page.tsx`.
5. Hubungkan `dashboard/page.tsx`, `teacher-dashboard.tsx`, dan `teaching-timeline-rail.tsx` dengan jadwal nyata.
6. Jalankan verifikasi penuh (`node --test`, `tsc`, `lint`, `build`), cek Security Advisor, arsipkan spec/plan ke `done/`, lalu merge & push ke `main`.
