# Plan Selesai — Fase 1: Presensi & Jurnal KBM + Hub Detail Kelas

- **Status:** `done`
- **Related Spec:** [attendance-and-class-hub.md](../../specs/done/attendance-and-class-hub.md)

## Urutan Kerja
1. Terapkan migrasi `0007_attendance_and_journals.sql` ke Supabase `owupuhtjbigbixtgltiz`.
2. Tulis domain helper `src/lib/teacher/attendance.ts` + unit test `src/lib/teacher/attendance.test.ts` (`RED → GREEN`).
3. Tambah `fetchTeacherAttendanceData` di `workspace-context.ts` dan `saveAttendanceSessionAction` + `deleteAttendanceSessionAction` di `workspace.ts`.
4. Bangun `AttendanceWorkspace.tsx` + `/presensi-kelas/page.tsx` (termasuk `TimePicker24H` & tombol `"Semua Hadir"`).
5. Bangun `ClassHubDetail.tsx` + `/kelas-saya/[id]/page.tsx`, tautkan dari `ClassesManager.tsx` & `TeachingTimelineRail.tsx`.
6. Hubungkan `dashboard/page.tsx`, `teacher-dashboard.tsx`, `teacher-attendance-card.tsx`, dan rapikan label `donut-gauge.tsx`.
7. Jalankan verifikasi (`node --test`, `tsc --noEmit`, `npm run lint`, `npm run build`), cek Security Advisor, arsipkan dokumen ke `done/`, lalu merge & push ke `main`.
