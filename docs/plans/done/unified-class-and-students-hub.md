# Plan Selesai — Penyatuan Menu Kelas Saya & Siswa

- **Status:** `done`
- **Related Spec:** [unified-class-and-students-hub.md](../../specs/done/unified-class-and-students-hub.md)

## Urutan Kerja
1. Terapkan migrasi `0009_class_join_code.sql` (`classes.join_code` + index).
2. Tulis unit test (`RED → GREEN`) untuk `generateClassJoinCode`, `countStudentGenderRatio`, dan `getStudentsNeedingAttention`.
3. Gabungkan menu `Data Siswa` ke `Kelas Saya` (`navigation.ts`, `teacher-kpi-grid.tsx`, `data-siswa/page.tsx`).
4. Perbarui `ClassesManager.tsx` (Grid Kartu + modal `+ Buat Kelas Baru`) dan `ClassHubDetail.tsx` (`Ringkasan`, `Siswa`, `Presensi & Jurnal`, `Pengaturan`).
5. Jalankan `node --test`, `next typegen`, `tsc --noEmit`, `npm run lint`, `npm run build`, arsipkan dokumen ke `done/`, lalu merge, push `main`, dan verifikasi Vercel `READY`.
