# Spec Selesai — Fase 1: Presensi & Jurnal KBM + Hub Detail Kelas

- **Title / Type:** Done Spec (`docs/specs/done/attendance-and-class-hub.md`)
- **Project / Scope:** `ruang-pintar-v5` — Tabel `teaching_sessions` & `attendance_records`, halaman `/presensi-kelas`, halaman `/kelas-saya/[id]`, dan grafik `Rekap Presensi` Dashboard
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Skema & RLS Presensi + Jurnal):** Tabel `public.teaching_sessions` dan `public.attendance_records` menyimpan sesi KBM (tanggal, jam mulai/selesai 24 jam, materi jurnal) dan status kehadiran per siswa (`HADIR`, `TERLAMBAT`, `SAKIT`, `IZIN`, `ALPA`) di bawah RLS `teacher_id = auth.uid()`.
- **AC-02 (Halaman `/presensi-kelas` & Presensi Kilat):** Guru dapat memilih kelas (termasuk pre-select dari `?classId=` atau jadwal hari ini lewat `?quick=1`), memilih jam 24 jam via `TimePicker24H`, klik `"Semua Hadir"`, menandai status per siswa, mengisi materi jurnal KBM, dan menyimpan/mengedit/menghapus sesi. Riwayat dipaginasi rapi dan bebas empty state menyesatkan.
- **AC-03 (Rekap Presensi Dashboard Nyata):** Kotak donat `Rekap Presensi` di `/dashboard` menampilkan angka nyata dari `teaching_sessions` & `attendance_records` hari ini, dapat difilter per rombel, dan tidak memotong label (`Siswa Hadir`, `Jurnal Diisi`) maupun menampilkan `100%` palsu saat data `0/0`.
- **AC-04 (Pusat Detail Kelas `/kelas-saya/[id]`):** Mengklik kelas membuka hub 3 tab (`Ringkasan`, `Siswa`, `Presensi & Jurnal`) dengan status jadwal mingguan (plus banner pengingat bila belum diatur), persentase kehadiran jujur (`-` jika belum ada catatan), form tambah/hapus siswa, dan tabel kehadiran per siswa.
