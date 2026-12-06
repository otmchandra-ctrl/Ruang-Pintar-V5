# Spec Selesai — Penyatuan Menu Kelas Saya & Siswa (Grid Rombel + Ruang Kelas 4 Tab)

- **Title / Type:** Done Spec (`docs/specs/done/unified-class-and-students-hub.md`)
- **Project / Scope:** `ruang-pintar-v5` — Penyatuan `/data-siswa` ke `/kelas-saya`, Grid Kartu Kelas, Hub `/kelas-saya/[id]` 4 tab (`Ringkasan`, `Siswa`, `Presensi & Jurnal`, `Pengaturan`), dan `join_code` kelas
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Sidebar Terpadu):** Menu `Data Siswa` terpisah dihapus dari navigasi utama guru di `navigation.ts` karena manajemen murid berlangsung di dalam konteks `Kelas Saya`; tautan `/data-siswa` dialihkan aman ke `/kelas-saya`.
- **AC-02 (Halaman `/kelas-saya` Gaya Grid Kartu Rombel):** Menampilkan daftar kelas dalam grid kartu bersih (nama kelas, tingkat, mapel, jadwal mengajar, jumlah materi & pertemuan, avatar siswa + total siswa + JP, dan tombol `Masuk Kelas →`), sedangkan form tambah kelas dibuka sebagai modal via `+ Buat Kelas Baru`.
- **AC-03 (Hub `/kelas-saya/[id]` Lengkap):**
  - Tab **Ringkasan** memuat ringkasan nilai/materi, tingkat kehadiran (`H/I/S/A/T`), deteksi **Siswa Perlu Perhatian Khusus** (`ketidakhadiran >= 3`), jadwal kelas, serta daftar siswa cepat berfilter `L/P`.
  - Tab **Siswa** memuat rasio `L • P`, filter cepat (`Semua`, `Laki-laki`, `Perempuan`, `Pernah Absen`), tabel per siswa lengkap (`HADIR`, `IZIN`, `SAKIT`, `ALPA`, `TERLAMBAT`, `RATA NILAI`), dan form tambah siswa ber-toast.
  - Tab **Pengaturan** menampilkan `Kode Gabung Siswa` (salin/acak ulang tersimpan di kolom `classes.join_code`), konfigurasi kelas (edit detail/JP/durasi), dan hapus kelas.
