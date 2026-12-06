# Spec Selesai — Fase 2: Materi Ajar & Buku Nilai / Leger Kurikulum Merdeka

- **Title / Type:** Done Spec (`docs/specs/done/phase2-materials-and-grades.md`)
- **Project / Scope:** `ruang-pintar-v5` — Tabel `learning_materials`, `assessments`, `grade_entries`, halaman `/materi`, halaman `/penilaian`, Dashboard `Ketuntasan Penilaian`, dan ringkasan `Detail Kelas`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Skema & RLS Materi + Penilaian):** Tabel `public.learning_materials`, `public.assessments`, dan `public.grade_entries` dilindungi PostgreSQL RLS (`(select auth.uid()) = teacher_id` serta verifikasi kepemilikan `classes` / `assessments`).
- **AC-02 (Halaman `/materi` — Perangkat & Bahan Ajar):** Guru dapat membuat, mengedit, memfilter (kelas, status Draft/Terpublikasi, kata kunci), mengubah status publikasi secara cepat, dan menghapus materi belajar beserta tautan eksternal tervalidasi (`http:` / `https:`).
- **AC-03 (Halaman `/penilaian` — Input Nilai & Leger):** Guru dapat membuat penilaian (`FORMATIF`, `SUMATIF`, `TUGAS`, `PROYEK` dengan bobot dan KKM), menginput/mengubah nilai siswa `0–100` dengan penyimpanan batch aman, melihat tab **Leger Nilai** lengkap dengan nilai akhir tertimbang + predikat ketuntasan, serta mengunduh **Ekspor Leger (`.CSV`)** yang aman dari formula injection.
- **AC-04 (Integrasi Dashboard & Detail Kelas):** Grafik `Ketuntasan Penilaian` (`PerformanceBarChart`) di `/dashboard` dan metrik penilaian menampilkan data rata-rata nyata per kelas (tetap jujur `-` saat belum ada nilai masuk), dan halaman `/kelas-saya/[id]` menampilkan ringkasan materi & nilai kelas beserta pintasan langsung.
