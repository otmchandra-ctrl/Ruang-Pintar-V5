# Spec Aktif — Penyempurnaan Registrasi & Onboarding Guru 3 Langkah

- **Title / Type:** Done Spec (`docs/specs/done/registration-onboarding-polish.md`)
- **Project / Scope:** `ruang-pintar-v5` — Perbaikan layout `/daftar` + `/lengkapi-profil`, avatar astronot profil, dan wizard `"Persiapan Mengajar"` 3 langkah di `/dashboard`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-06
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md), [Plan](../../plans/active/registration-onboarding-polish.md)

## 1. Perilaku & Kriteria Penerimaan

- **AC-01 (Bebas Tabrakan Header pada Auth Layout):** `AuthLoginLayout` menggunakan alur flex/header non-overlay pada posisi atas sehingga ketika formulir `/daftar` memanjang (misal mode `Wali Murid` atau `Gabung Sekolah?` + tombol Google) pada viewport laptop (`~1123x914` ke bawah), kartu formulir tidak menumpuk di atas logo atau tombol `Masuk Akun`.
- **AC-02 (Avatar Astronot di Profil & Topbar):** Tersedia 6 preset avatar astronot Ruang Pintar (`kapten-kosmik`, `insinyur-orbit`, `profesor-nebula`, `pionir-surya`, `navigator-bintang`, `kadet-galaksi`) dengan judul & deskripsi ringkas yang tidak terpotong (`...`). `avatar_id` tersimpan di `public.profiles` dan tampil di `UserMenu` pada topbar serta dapat diubah di wizard atau `/profil`.
- **AC-03 (Wizard Onboarding Guru 3 Langkah yang Konsisten & Cepat):**
  - Muncul otomatis sebagai modal di `/dashboard` untuk guru baru yang belum menyelesaikan onboarding (`onboarding_completed_at === null` dan `classes.length === 0`).
  - Penomoran jujur dan konsisten `1 / 3`, `2 / 3`, `3 / 3` dari awal hingga akhir (tidak meloncat antar skema penomoran).
  - **Langkah 1/3 — Profil Mengajar:** Pilih avatar astronot + nama tempat mengajar & jenjang (`SD`, `SMP`, `SMA`, `SMK`, `UMUM`).
  - **Langkah 2/3 — Mata Pelajaran Utama:** Pilih preset mata pelajaran cepat atau ketik custom.
  - **Langkah 3/3 — Buat Kelas Pertama:** Input nama kelas dengan opsi **Tingkat Kelas dinamis sesuai jenjang** (SD `1–6`, SMP `7–9`, SMA/SMK `X/XI/XII`, UMUM opsional), tombol `Kembali` konsisten, dan opsi lewati/simpan.
  - Bahasa ramah guru Indonesia (tanpa istilah internal seperti `"tenant"` atau `"roster"`), penyimpanan dilakukan dalam 1–2 operasi cepat saat konfirmasi/lewati agar tidak terasa menunggu lama, dan langsung memperbarui tampilan `/dashboard` via `revalidateWorkspaceRoutes()` + `router.refresh()`.
- **AC-04 (Kontrol Onboarding Idempoten):** Setelah guru menyelesaikan wizard atau memilih `"Lewati untuk sekarang"`, `onboarding_completed_at` diset di `public.profiles` sehingga modal tidak terus muncul ulang setiap kunjungan `/dashboard`.
