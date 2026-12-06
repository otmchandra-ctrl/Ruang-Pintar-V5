# Spec Aktif — Beban JP Dinamis, Edit Kelas, dan Pemilih Gender Siswa

- **Title / Type:** Done Spec (`docs/specs/done/class-jp-edit-and-gender-ux.md`)
- **Project / Scope:** `ruang-pintar-v5` — Kolom `jp_per_minggu` & `menit_per_jp` pada kelas, tombol Edit Kelas, dan tombol pilih `Laki-laki | Perempuan`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Beban JP & Durasi Menit Dinamis):** `public.classes` menyimpan `jp_per_minggu` (1–40, default 2) dan `menit_per_jp` (15–120, default per jenjang: SD `35`, SMP `40`, SMA/SMK/UMUM `45`). Wizard onboarding Langkah 3/3, form buat kelas, dan modal edit kelas menyediakan input cepat JP & durasi menit.
- **AC-02 (Kartu Beban KBM Akurat):** `computeTeacherDashboardMetrics` menjumlahkan total `jp_per_minggu` dan `totalMenitMinggu` nyata dari seluruh kelas guru; kartu `Beban KBM` di `/dashboard` menampilkan total JP serta total menit riil per minggu.
- **AC-03 (Edit Kelas di `/kelas-saya`):** Setiap kartu kelas di `/kelas-saya` memiliki tombol Edit (`Pencil`) yang membuka modal untuk mengubah nama kelas, mapel, tingkat, tahun ajaran, `jp_per_minggu`, dan `menit_per_jp`, tersimpan ke Supabase di bawah RLS dan langsung memperbarui `/dashboard`.
- **AC-04 (Pemilih Gender Laki-laki / Perempuan):** `<select>` `L`/`P` pada form tambah siswa di `/kelas-saya` diganti dengan tombol pilih langsung 2 opsi (`Laki-laki` | `Perempuan`) yang responsif dan mendukung tema terang/gelap.
