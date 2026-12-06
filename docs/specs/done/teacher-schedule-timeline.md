# Spec Aktif — Jadwal Mengajar Guru (/jadwal-saya) & Timeline Dashboard

- **Title / Type:** Done Spec (`docs/specs/done/teacher-schedule-timeline.md`)
- **Project / Scope:** `ruang-pintar-v5` — Tabel `public.teaching_schedules`, halaman `/jadwal-saya`, dan sinkronisasi panel `Jadwal Mengajar` di `/dashboard`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (Tabel & RLS `public.teaching_schedules`):** Guru dapat menyimpan, mengedit, dan menghapus jadwal per kelas berisi `hari` (`SENIN`–`MINGGU`), `jam_ke_mulai`, `jam_ke_selesai`, `jam_mulai` (`HH:MM`), `jam_selesai` (`HH:MM`), dan `ruangan`. Dilindungi RLS `teacher_id = auth.uid()` serta validasi kepemilikan `class_id`.
- **AC-02 (Kalkulasi Otomatis Jam Selesai & Deteksi Bentrok):** Saat memilih kelas dan mengubah `jam_mulai` atau rentang `jam_ke`, jam selesai otomatis dihitung berdasarkan `(jam_ke_selesai - jam_ke_mulai + 1) * menit_per_jp` (tetap dapat disesuaikan manual). Sistem mencegah bentrok waktu pada hari yang sama.
- **AC-03 (Halaman `/jadwal-saya`):** Menampilkan form tambah/edit jadwal di sebelah kiri dan daftar jadwal mingguan (filter Semua / Senin–Sabtu) di sebelah kanan, lengkap dengan badge `Hari`, `Jam ke X–Y`, rentang jam WIB, durasi menit, serta tombol Edit & Hapus.
- **AC-04 (Dashboard `Jadwal Mengajar` Nyata):** Panel kanan `/dashboard` dan ringkasan Hero menampilkan sesi hari ini (termasuk status `Sedang Berlangsung` / `Sesi Berikutnya` / `Selesai`, `Jam ke`, dan pukul `HH:MM – HH:MM WIB`), jadwal terdekat pada hari berikutnya bila hari ini kosong, atau tautan cepat ke `/jadwal-saya` bila jadwal belum dibuat.
