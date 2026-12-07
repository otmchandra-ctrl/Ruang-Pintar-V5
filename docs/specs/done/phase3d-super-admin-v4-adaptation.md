# Spec Selesai — Fase 3D: Audit V4 & Penyempurnaan Kokpit Super Admin V5

- **Title / Type:** Done Spec (`docs/specs/done/phase3d-super-admin-v4-adaptation.md`)
- **Project / Scope:** `ruang-pintar-v5` — Adaptasi fitur terbaik Super Admin V4 (Analitik KBM Mingguan, Ringkasan Kehadiran Ekosistem, Tambah Sekolah dari Admin, Toggle Tangguhkan Sekolah, Direktori Wali Murid/Pemilik, Modal Detail Audit Log) serta perbaikan seluruh celah V4 (`/profil`, `/bantuan`, toggle sidebar `< 1280px`, responsif tanpa overflow)
- **Owner:** Pemilik Proyek & Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-07

## 1. Perilaku & Kriteria Penerimaan

- **AC-01 (Migrasi `0013_super_admin_analytics_and_controls.sql`):**
  - Memperluas RPC `get_super_admin_overview()` agar mengembalikan `activity_days` (`SENIN`–`SABTU` dari `teaching_sessions`), `attendance_summary` (`total`, `hadir`, `terlambat`, `sakit_izin`, `alpa` dari `attendance_records`), `total_cbt_exams`, `total_cbt_attempts`, daftar `guardians` (`role = 'GUARDIAN'`), serta mengecualikan akun `platform_admins` dari daftar `teachers`.
  - Menambahkan `admin_create_school` atau izin `INSERT` pada `public.schools` oleh Super Admin (atau kolom `created_by` opsional null).
- **AC-02 (Adaptasi Fitur Unggulan V4 ke `/super-admin` Tanpa Bug V4):**
  - **Tab `Ringkasan SaaS`:** Menampilkan grafik gelombang KBM Mingguan (Sen–Sab) + hari teraktif, serta ringkasan kehadiran ekosistem dengan persentase jujur (`null` / `—` bila belum ada data).
  - **Tab `Sekolah & Lisensi`:** Menambah tombol **`+ Tambah Sekolah`** (buat sekolah mitra baru lengkap dengan pilihan paket awal), tombol cepat **Tangguhkan / Aktifkan** sekolah, dan safety guard agar sekolah berlisensi aktif tidak bisa dihapus/digabung sembarangan tanpa konfirmasi jelas.
  - **Tab `Manajemen Pengguna` (Guru & Wali Murid):** Menampilkan filter peran (`Semua | Guru | Wali Murid`), badge `Pemilik` untuk pembuat sekolah, dan seluruh kontrol paket guru.
  - **Tab `Log Aktivitas`:** Menampilkan deskripsi aktivitas yang mudah dibaca manusia (bukan JSON mentah), filter jenis aksi, dan modal **Detail Audit Log** saat baris diklik.
  - Tetap 100% responsif di `390×844` dan `1280×800` tanpa duplikasi tabel/kartu dan tanpa overflow horizontal.
- **AC-03 (Perbaikan Celah Shell, `/profil`, & `/bantuan` untuk Super Admin):**
  - `/profil` menampilkan label peran `Super Admin SaaS` dan `Pemilik Platform Ruang Pintar` (bukan `Guru Mandiri`).
  - `/bantuan` menampilkan panduan kontekstual sesuai peran (panduan kontrol SaaS/lisensi untuk Super Admin, dan panduan kelas/CBT untuk Guru/Wali Murid).
  - Tombol toggle sidebar di `topbar.tsx` bekerja konsisten di layar tablet/laptop `768px–1279px` (`lg`/`md`), tidak terkunci di `72px`.
