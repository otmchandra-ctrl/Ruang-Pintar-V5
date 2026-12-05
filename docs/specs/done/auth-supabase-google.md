# Spec Aktif — Autentikasi Supabase, Google OAuth & Dashboard Awal

- **Title / Type:** Active Spec (`docs/specs/active/auth-supabase-google.md`)
- **Project / Scope:** `ruang-pintar-v5`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-05
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md), [Plan](../active/auth-supabase-google.md)

## 1. Perilaku & Kriteria Penerimaan
- **AC-01 (`/masuk`):** Menampilkan `AuthLoginLayout` (ilustrasi astronaut + kartu *frosted glass*), tombol **"Masuk dengan Google"**, input Email & Kata Sandi, checkbox *Ingat saya*, tautan ke `/lupa-sandi`, dan tautan ke `/daftar`.
- **AC-02 (`/daftar`):** Menampilkan tab **Guru Mandiri** dan **Wali Murid**, tombol **"Daftar dengan Google"**, pilihan mode Guru (`Coba Gratis 30 Hari` vs `Gabung / Buat Sekolah`), pencarian/pemilihan sekolah, dan validasi kata sandi kuat (min. 8 karakter, huruf besar, huruf kecil, angka, simbol).
- **AC-03 (Redirect Kompatibilitas):** `/login` → `/masuk`, `/register` → `/daftar`, `/forgot-password` → `/lupa-sandi` dengan mempertahankan query string secara aman.
- **AC-04 (Google OAuth & Callback `/auth/callback`):** Menukar `code` PKCE dengan sesi Supabase; bila profil belum ada di `public.profiles`, otomatis mengarahkan ke `/lengkapi-profil`; bila sudah ada, mengarahkan ke `/dashboard` (atau `next` yang disanitasi).
- **AC-05 (`/lengkapi-profil`):** Pengguna yang sudah login tetapi belum memiliki profil dapat memilih peran (`TEACHER` / `GUARDIAN`) dan sekolah (atau Trial 30 Hari), lalu tersimpan ke Supabase dan masuk ke `/dashboard`.
- **AC-06 (`/lupa-sandi` & `/atur-ulang-sandi`):** Mengirim email reset password Supabase dan memperbarui kata sandi melalui sesi recovery.
- **AC-07 (`/dashboard`):** Halaman terproteksi (redirect ke `/masuk` bila belum login, ke `/lengkapi-profil` bila belum ada profil) yang menampilkan nama, email, peran, sekolah & jenjang, sisa hari Trial 30 Hari (untuk Guru), serta tombol Keluar.
- **AC-08 (Landing Page `/`):** Menampilkan tombol `"Dashboard Saya"` (`/dashboard`) dan tombol `"Keluar"` saat user aktif; serta memastikan link `"Lanjut ke Simulasi Kelas"` valid.
