# Spec Aktif — Akun Siswa (Kelola & Reset Sandi oleh Guru) + Portal Dashboard Siswa

- **Title / Type:** Active Spec (`docs/specs/active/student-accounts-and-portal.md`)
- **Project / Scope:** `ruang-pintar-v5` — Manajemen Akun & Reset Password Siswa oleh Guru di Tab Siswa, Autentikasi Siswa tanpa Email (`/masuk` tab Siswa), serta Dashboard Siswa (`/portal-siswa`) menampilkan Persentase Kehadiran real-time.
- **Owner:** Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-14
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md), [TEST_PLAN](../../TEST_PLAN.md)

---

## 1. Masalah & Tujuan

1. Guru saat ini sudah bisa menambah, mengedit, dan menghapus data daftar siswa (`public.students`), serta mencatat presensi harian (`attendance_records`), tetapi belum bisa membuat/mengaktifkan **akun login siswa** maupun **mereset kata sandi siswa**.
2. Belum tersedia **Portal Dashboard Siswa** agar siswa yang sudah diabsen oleh guru dapat masuk dan melihat **persentase kehadiran** beserta riwayat pertemuan kelasnya secara langsung tanpa wajib memiliki akun Gmail.

---

## 2. Kriteria Penerimaan (Acceptance Criteria)

### A. Manajemen Akun & Reset Password Siswa (Sisi Guru)
- **AC-01 (Aktivasi & Set/Reset Kata Sandi Satuan):** Di tab **Siswa** pada `/kelas-saya/[id]`, setiap baris siswa menampilkan status akun login (`Belum Aktif` / `Aktif` + `Kode Siswa`, misal `S-4K8M2P`). Guru dapat membuka modal **Kelola Akun / Reset Sandi**, mengetik kata sandi custom (minimal 6 karakter) atau klik **Acak Sandi Otomatis**, lalu menyimpannya ke database (hash bcrypt di Postgres, tidak pernah disimpan plaintext).
- **AC-02 (Pembuatan Akun Massal Sekelas):** Guru dapat menekan **Buat Akun Massal** di tab **Siswa** untuk mengaktifkan akun bagi seluruh siswa di kelas yang belum memiliki akun sekaligus, lalu melihat daftar kredensial sementara (`Nama`, `NISN`, `Kode Siswa`, `Kata Sandi Awal`) untuk dibagikan atau disalin ke clipboard (CSV/Teks).
- **AC-03 (Nonaktifkan / Aktifkan & Cabut Sesi Saat Reset):** Guru dapat menonaktifkan/mengaktifkan kembali akses login siswa tanpa menghapus data nilai/absensinya. Setiap kali guru mereset kata sandi atau menonaktifkan akun, seluruh sesi login aktif milik siswa tersebut (`student_sessions`) otomatis dicabut.
- **AC-04 (Tambah, Ubah, Hapus Siswa Terintegrasi):** Aksi tambah/ubah/hapus siswa yang sudah ada tetap berfungsi penuh; penghapusan siswa otomatis menghapus kredensial dan sesi login siswa (`ON DELETE CASCADE`).

### B. Login Siswa Tanpa Email (`/masuk` Tab Siswa)
- **AC-05 (Tab Login Siswa di `/masuk`):** Halaman `/masuk` menyediakan pemilih peran **Guru & Wali** dan **Siswa**. Pada tab **Siswa**, siswa masuk menggunakan **Kode Siswa (`S-XXXXXX`) atau NISN** + **Kata Sandi**.
- **AC-06 (Sesi Cookie HttpOnly & Perlindungan Brute Force/Duplikasi):** Login diverifikasi via RPC `SECURITY DEFINER` (`student_login_portal`) di server dan menyimpan token sesi acak ke cookie `HttpOnly` (`rp_student_session`) yang hanya hash SHA-256-nya disimpan di `public.student_sessions`. Bila NISN kebetulan sama di lebih dari satu kelas, sistem menolak dengan pesan jelas agar siswa memakai **Kode Siswa** unik atau menyertakan **Kode Kelas**.

### C. Portal Dashboard Siswa (`/portal-siswa`)
- **AC-07 (Ringkasan Profil & Kelas):** Menampilkan nama siswa, NISN/Kode Siswa, nama kelas, mata pelajaran, tingkat, nama guru pengampu, dan nama sekolah.
- **AC-08 (Persentase Kehadiran Real-Time):** Menghitung dan menampilkan **persentase kehadiran** siswa berdasarkan rumus kanonik (`(HADIR + TERLAMBAT) / totalRecorded * 100`, atau tampilkan status `"Belum ada sesi"` saat `totalRecorded === 0` — tanpa distorsi `0/0 = 100%`), kartu rincian jumlah **Hadir, Terlambat, Sakit, Izin, Alpa**, serta daftar riwayat pertemuan lengkap (tanggal, jam, topik jurnal guru, dan status kehadiran siswa).
- **AC-09 (Jadwal & Pintasan CBT + Logout):** Menampilkan jadwal belajar kelas (`teaching_schedules`), daftar ujian CBT berstatus `AKTIF` (tanpa membocorkan `token_akses` atau kunci jawaban) dengan tombol langsung menuju `/ujian/[kode]`, serta tombol **Keluar** yang menghapus sesi server dan cookie.
- **AC-10 (Graceful Degradation & Tipografi):** Halaman `/masuk` dan `/portal-siswa` tetap render aman jika env Supabase belum disetel (`supabaseReady = false`), menggunakan tipografi **DM Sans** untuk UI dan **JetBrains Mono** (`.num`) khusus untuk angka statistik, tanggal/jam, NISN, kode siswa, dan persentase.
