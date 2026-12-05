# PRD — Autentikasi & Onboarding Ruang Pintar V5

- **Title / Type:** PRD (`docs/PRD.md`)
- **Project / Scope:** `ruang-pintar-v5` — Sistem Autentikasi, Onboarding Profil & Sekolah, serta Dashboard Awal
- **Owner:** Pemilik Proyek & Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-05 (Versi awal disepakati pada fase PLAN)
- **Source responsibility:** Tujuan produk, peran pengguna, kebutuhan fungsional utama, dan batas ruang lingkup rilis ini. (Detail teknis di [ARCHITECTURE.md](ARCHITECTURE.md), kontrol keamanan di [SECURITY.md](SECURITY.md)).
- **Related docs:** [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), [TEST_PLAN.md](TEST_PLAN.md), [specs/active/auth-supabase-google.md](specs/active/auth-supabase-google.md)

---

## 1. Masalah & Tujuan
Landing page Ruang Pintar V5 sudah tersedia dan online di Vercel, tetapi alur masuk (`/masuk`) masih berupa pratinjau statis tanpa penyimpanan akun, tanpa autentikasi nyata, dan tanpa integrasi Google. Tujuan rilis ini adalah menghadirkan sistem autentikasi dan pendaftaran yang ramah pengguna (mengadopsi gaya visual *frosted glass* dan ilustrasi proyek `Ruang-Pintar` sebelumnya) yang terhubung ke **Supabase Auth + PostgreSQL** dan **Google OAuth**.

## 2. Peran Pengguna & Outcome
1. **Guru Mandiri (`TEACHER`)**
   - Dapat mendaftar/masuk dengan Email+Kata Sandi maupun Google OAuth.
   - Dapat memilih mode **Coba Gratis 30 Hari (`TRIAL`)** otomatis atau **Gabung / Buat Sekolah (`JOIN`)**.
   - Setelah masuk, melihat status trial 30 hari dan profil sekolahnya di `/dashboard`.
2. **Wali Murid (`GUARDIAN`)**
   - Dapat mendaftar/masuk dengan Email+Kata Sandi maupun Google OAuth.
   - Dapat memilih sekolah tempat anak bersekolah saat registrasi atau saat melengkapi profil Google.
   - Setelah masuk, melihat ringkasan akun dan sekolah terhubung di `/dashboard`.

## 3. Kebutuhan Fungsional Utama
- **FR-01:** Halaman `/masuk` dengan tampilan *AuthLoginLayout* (latar ilustrasi + kartu *frosted glass*), tombol **"Lanjutkan dengan Google"**, form Email & Kata Sandi, checkbox *Ingat saya* (UI), dan tautan ke `/lupa-sandi` serta `/daftar`.
- **FR-02:** Halaman `/daftar` dengan tab **Guru Mandiri** dan **Wali Murid**, tombol **"Daftar dengan Google"**, pilihan mode Guru (**Coba Gratis 30 Hari** / **Cari & Gabung Sekolah**), pencarian sekolah / pembuatan sekolah baru, serta validasi kata sandi kuat (min. 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol).
- **FR-03:** Redirect kompatibilitas dari `/login` → `/masuk`, `/register` → `/daftar`, dan `/forgot-password` → `/lupa-sandi` dengan meneruskan query string yang relevan.
- **FR-04:** Alur pemulihan kata sandi di `/lupa-sandi` dan pengaturan kata sandi baru di `/atur-ulang-sandi` melalui Supabase Auth.
- **FR-05:** Alur *Progressive Onboarding* di `/lengkapi-profil` bagi pengguna Google baru (atau akun tanpa profil di database) untuk memilih peran dan sekolah sebelum masuk `/dashboard`.
- **FR-06:** Halaman `/dashboard` terproteksi dengan **AcademicShell** (Sidebar biru gradien, Topbar, ThemeSwitcher siang/malam/otomatis, Mobile Drawer & Bottom Nav) dan **Teaching Command Center** untuk peran Guru (Hero Greeting + maskot astronot, status Trial 30 Hari, 5 kartu KPI nyata dari kelas & siswa, grafik ketuntasan penilaian, rekap presensi Donut Gauge, serta timeline rail kelas) serta tampilan portal untuk Wali Murid.
- **FR-07:** Halaman `/kelas-saya` dan `/data-siswa` terhubung ke PostgreSQL Supabase (`public.classes` & `public.students`) agar guru dapat membuat/menghapus kelas dan menambah/menghapus siswa, sekaligus halaman `/profil` dan rute modul tahap berikutnya tanpa tautan 404.
- **FR-08:** Sinkronisasi header landing page (`/`) agar menampilkan CTA menuju `/dashboard` dan tombol Keluar ketika pengguna sudah login.

## 4. Non-Goals (Di Luar Ruang Lingkup Tahap Ini)
- Modul detail CBT Ujian, Leger Rapor Kurikulum Merdeka, Presensi Vision AI, dan Jadwal/Kalender penuh (menu tersedia sebagai placeholder terarah untuk tahap berikutnya).
- Pembayaran otomatis / gateway berlangganan berbayar.
- Login menggunakan username tanpa email (Supabase Auth berbasis email & OAuth; catatan kompatibilitas dicatat di `TBD`).

## 5. Risiko & Hal Terbuka (`TBD`)
- **Kredensial Eksternal (`TBD` - Owner: Pemilik Proyek):** Nilai `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan konfigurasi Google OAuth Client ID/Secret di Supabase & Vercel harus diisi oleh pemilik proyek sebelum uji coba *live*.
- **Verifikasi Email Supabase:** Perilaku langsung masuk vs perlu klik tautan verifikasi email bergantung pada pengaturan *Confirm email* di project Supabase; aplikasi harus mendukung kedua kondisi secara mulus.
