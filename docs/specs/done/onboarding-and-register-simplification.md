# Spec Aktif — Penyederhanaan Daftar & Onboarding Guru 2 Langkah + Perapian UI

- **Title / Type:** Active Spec (`docs/specs/active/onboarding-and-register-simplification.md`)
- **Project / Scope:** `ruang-pintar-v5` — Penyederhanaan `/daftar`, kebijakan kata sandi ramah HP, Onboarding Guru 2 langkah dengan impor siswa WA/Excel, serta perapian `MobileBottomNav` & kartu dashboard.
- **Owner:** Pemilik Proyek & Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-24
- **Related docs:** [PRD](../../PRD.md), [SECURITY](../../SECURITY.md), [TEST_PLAN](../../TEST_PLAN.md)

## Acceptance Criteria
1. **AC-01 (Kata Sandi Ramah Guru):** `validatePasswordStrength` menerima kata sandi minimal 8 karakter yang memadukan huruf dan angka tanpa memaksa simbol khusus, dan menolak sandi lemah (kurang dari 8 karakter, hanya huruf, atau hanya angka).
2. **AC-02 (Pendaftaran `/daftar` Ringkas):** Guru baru langsung masuk jalur Coba Gratis 30 Hari tanpa kebingungan dua mode di awal (tetap tersedia tautan tenang untuk mencari sekolah jika sudah terdaftar), dan seluruh input di HP berukuran `16px` (`text-base sm:text-sm`) agar bebas auto-zoom iOS.
3. **AC-03 (Onboarding 2 Langkah + Impor Siswa):** `TeacherOnboardingModal` diringkas menjadi 2 langkah (Identitas Mengajar & Kelas → Tempel Daftar Siswa dari WA/Excel opsional). `completeTeacherOnboardingAction` mendukung penyimpanan batch siswa awal secara aman milik guru dan mengembalikan `createdClassId`.
4. **AC-04 (Navigasi & UI Bersih):** `MobileBottomNav` guru mengganti tombol duplikat `/data-siswa` menjadi `Presensi` (`/presensi-kelas`), tombol cepat mobile dashboard memakai biru solid `#2563EB`, dan widget dashboard menghapus titik `animate-pulse` dekoratif.
