# Plan Selesai — Fase 2: Materi Ajar & Buku Nilai / Leger Kurikulum Merdeka

- **Status:** `done`
- **Related Spec:** [phase2-materials-and-grades.md](../../specs/done/phase2-materials-and-grades.md)

## Urutan Kerja
1. Buat dan terapkan migrasi `0008_materials_and_grades.sql` ke Supabase `owupuhtjbigbixtgltiz`, lalu cek `get_advisors` (`security`).
2. Tulis unit test (`RED`) lalu implementasikan (`GREEN`) `src/lib/teacher/materials.ts` dan `src/lib/teacher/grades.ts`.
3. Tambah data loader di `workspace-context.ts` serta server actions CRUD Materi, Penilaian, dan Batch Nilai di `src/app/actions/workspace.ts`.
4. Bangun halaman `/materi` (`MaterialsWorkspace.tsx`) dan `/penilaian` (`GradesWorkspace.tsx`), serta integrasikan ke `/dashboard` (`PerformanceBarChart` + KPI) dan `/kelas-saya/[id]`.
5. Jalankan `node --test`, `next typegen`, `tsc --noEmit`, `npm run lint`, `npm run build`, arsipkan dokumen ke `done/`, lalu merge, push `main`, dan verifikasi Vercel `READY`.
