# Spec Selesai — Perombakan Mobile-First Presensi & Jurnal (3 Tab + 1-Ketuk + Rekap WA)

- **Title / Type:** Done Spec (`docs/specs/done/mobile-first-attendance-ux.md`)
- **Project / Scope:** `ruang-pintar-v5` — `AttendanceWorkspace` (`/presensi-kelas` dan tab kelas), `src/lib/teacher/attendance.ts`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Struktur 3 Tab Bebas Tabel Sempit):** `/presensi-kelas` menyajikan 3 tab bersih (`Catat Presensi`, `Riwayat Sesi`, `Rekap per Rombel`) dengan kartu responsif ramah sentuh di ponsel, bebas *horizontal scroll* dan bebas *double-scroll*.
- **AC-02 (1 Baris Tipis per Siswa di HP):** Setiap baris siswa memuat pencarian cepat (`Cari Nama / NISN`), ringkasan angka live (`H/T/S/I/A`), default `HADIR`, serta 5 tombol status 1-ketuk (`H`, `T`, `S`, `I`, `A` ringkas di HP, jelas & tidak turun ke 2 baris), plus tombol **Simpan** menempel rapi di bawah saat di HP.
- **AC-03 (Salin / Kirim Rekap WA & Catatan Jurnal):** Guru dapat menambahkan catatan/refleksi opsional dan menyalin/membuka rekap kehadiran siap kirim WhatsApp (`buildAttendanceWhatsAppRecap`) lengkap dengan daftar murid Sakit/Izin/Alpa/Terlambat.
- **AC-04 (Tab Rekap per Rombel Akurat):** Menampilkan total sesi, tingkat kehadiran jujur (`-` bila belum ada catatan), serta rincian `H/T/S/I/A` tiap kelas via `buildAttendancePerClassRecap`.
