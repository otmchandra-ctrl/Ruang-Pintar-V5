# Spec Selesai — Fase 3A: Pembelajaran & Tugas, Impor Siswa Massal, dan Ekspor Presensi

- **Title / Type:** Done Spec (`docs/specs/done/phase3-assignments-and-productivity.md`)
- **Project / Scope:** `ruang-pintar-v5` — Tabel `assignments` & `assignment_submissions`, halaman `/sesi-pembelajaran`, integrasi ke `/penilaian`, `/dashboard`, `/kelas-saya/[id]`, impor siswa massal, dan ekspor CSV presensi
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-07
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan

- **AC-01 (Skema & RLS Penugasan):** Tabel `public.assignments` dan `public.assignment_submissions` di `supabase/migrations/0010_assignments_and_submissions.sql` wajib dilindungi PostgreSQL RLS (`(select auth.uid()) = teacher_id` serta verifikasi kepemilikan `classes` / `assignments`), dengan tautan opsional `linked_assessment_id` ke `public.assessments` (`on delete set null`).
- **AC-02 (Halaman `/sesi-pembelajaran` — Pembelajaran & Tugas Mobile-First):**
  - Menyajikan 3 tab responsif ramah ponsel tanpa *horizontal scroll*: `Daftar Tugas`, `Periksa & Nilai`, dan `Rekap Kelas`.
  - Guru dapat membuat, mengedit, memfilter (kelas, status `DRAFT | AKTIF | SELESAI`, kata kunci), dan menghapus tugas dengan jenis (`TUGAS`, `PR`, `PROYEK`, `PRAKTIK`), tanggal tenggat + jam 24H WIB (`TimePicker24H`), tautan eksternal tervalidasi (`http:` / `https:`), serta opsi menautkan tugas ke kolom **Buku Nilai**.
  - Pada tab `Periksa & Nilai`, guru dapat mencatat status kumpul siswa dengan tombol 1-ketuk (`DIKUMPULKAN`, `TERLAMBAT`, `BELUM`, `REVISI`), mengisi nilai `0–100` dan catatan singkat, menandai semua sudah kumpul, serta menyimpan batch (termasuk sinkronisasi otomatis nilai ke `grade_entries` bila tertaut ke Buku Nilai).
  - Tersedia fitur **Rekap WA** (`buildAssignmentWhatsAppRecap`) untuk membagikan pengingat tugas dan daftar siswa yang belum mengumpulkan ke WhatsApp.
- **AC-03 (Tambah Siswa Massal dari Excel/CSV di `/kelas-saya/[id]`):**
  - Pada Tab `Siswa`, guru dapat membuka panel **Impor Massal**, menempel daftar siswa (pemisah tab dari Excel, koma, atau titik koma), melihat pratinjau baris valid + deteksi baris tidak valid/duplikat (`parseBulkStudentsInput`), dan menyimpannya dalam satu batch ke `public.students`.
- **AC-04 (Ekspor Rekap Presensi & Jurnal `.CSV` di `/presensi-kelas`):**
  - Guru dapat mengunduh rekap presensi & jurnal KBM (`.CSV`) via `buildAttendanceRecapCsv` yang kompatibel dengan Excel (UTF-8 BOM) dan terlindung dari *CSV formula injection*.
- **AC-05 (Integrasi Dashboard & Detail Kelas):**
  - Data penugasan dimuat secara aman (degradasi mulus bila tabel migrasi `0010` belum dijalankan), memperkaya KPI `Koreksi Tugas` di `/dashboard`, serta menambahkan ringkasan & pintasan tugas di `/kelas-saya/[id]`.
