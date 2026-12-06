# Plan Aktif — Beban JP Dinamis, Edit Kelas, dan Pemilih Gender Siswa

- **Status:** `done`
- **Related Spec:** [class-jp-edit-and-gender-ux.md](../../specs/done/class-jp-edit-and-gender-ux.md)

## Urutan Kerja
1. Terapkan migrasi `0005_classes_jp_and_duration.sql` ke Supabase `owupuhtjbigbixtgltiz`.
2. Tulis test (`RED → GREEN`) untuk validasi `jpPerMinggu` / `menitPerJp`, `getDefaultMinutesPerJp`, dan agregasi `totalJamMinggu` + `totalMenitMinggu`.
3. Perbarui `workspace-context.ts`, `workspace.ts`, `teacher-onboarding-modal.tsx`, `teacher-kpi-grid.tsx`, `teaching-timeline-rail.tsx`, dan `ClassesManager.tsx` (tombol Edit Kelas + modal edit + segmented `Laki-laki | Perempuan`).
4. Verifikasi `node --test`, `tsc --noEmit`, `npm run lint`, `npm run build`, arsipkan dokumen ke `done/`, lalu merge & push ke `main`.
