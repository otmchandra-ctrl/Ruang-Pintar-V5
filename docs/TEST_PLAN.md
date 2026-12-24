# Rencana Pengujian & Bukti Verifikasi — Ruang Pintar V5

- **Title / Type:** TEST_PLAN (`docs/TEST_PLAN.md`)
- **Project / Scope:** `ruang-pintar-v5` — Validasi Auth, Sanitasi Redirect, Kalkulasi Trial, dan Build/Lint
- **Owner:** Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-07
- **Source responsibility:** Strategi test berbasis risiko, seam publik, hasil test, lint/typecheck/build, dan residual risk.
- **Related docs:** [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md)

---

## 1. Strategi Pengujian Berbasis Risiko (TDD)
Jalur dengan observable behavior dan risiko regresi tinggi yang dilindungi dengan unit test (`RED → GREEN` via `node --test`):
1. **Seam `sanitizeRedirectPath` (`src/lib/auth/validation.ts`):** Mencegah open redirect pada `/auth/callback` dan redirect pasca-login (menerima `/dashboard`, `/lengkapi-profil`; menolak `https://evil.com`, `//evil.com`, `javascript:...`, string kosong).
2. **Seam `validatePasswordStrength` & `validateRegisterInput` (`src/lib/auth/validation.ts`):** Memastikan aturan kata sandi ramah pengguna (min. 8 karakter kombinasi huruf dan angka, tanpa wajib simbol khusus), kecocokan konfirmasi sandi bila diisi, serta kelengkapan data peran `TEACHER` / `GUARDIAN`.
3. **Seam `calculateTrialStatus` & `buildProfileInsertPayload` (`src/lib/auth/onboarding.ts`):** Memastikan kalkulasi masa trial 30 hari, status aktif/kedaluwarsa, serta bentuk payload profil untuk `TEACHER (TRIAL|JOIN)` dan `GUARDIAN`.
4. **Seam `buildCompatRedirectUrl` (`src/lib/auth/validation.ts`):** Memastikan `/login`, `/register`, dan `/forgot-password` mempertahankan query string secara aman saat redirect ke `/masuk`, `/daftar`, `/lupa-sandi`.
5. **Seam `validateClassInput`, `validateStudentInput` & `computeTeacherDashboardMetrics` (`src/lib/teacher/classes.ts`):** Memastikan validasi form kelas/siswa serta agregasi metrik KPI Dashboard Guru (`totalRombel`, `uniqueMapelsCount`, `totalSiswaBinaan`, `totalJamMinggu`).
6. **Seam `getAvatarPreset`, `getGradeLevelsByJenjang`, `shouldShowTeacherOnboarding`, `validateOnboardingWizardPayload` (`src/lib/teacher/onboarding-wizard.ts`):** Memastikan preset avatar astronot aman, tingkat kelas dinamis per jenjang (`SD`, `SMP`, `SMA/SMK`, `UMUM`), kondisi tampil wizard guru baru, dan validasi 3 langkah onboarding.

7. **Seam `validateStudentPasswordInput`, `generateTemporaryStudentPassword`, `computeStudentPortalAttendanceSummary` & `buildBulkCredentialsShareText` (`src/lib/student/portal.ts`):** Memastikan validasi sandi siswa min. 6 karakter, pembangkit sandi sementara tanpa karakter ambigu, penghitungan persentase kehadiran portal siswa berbasis `computeAttendanceRate` (tanpa distorsi `0/0 = 100%`), dan pemformatan daftar kredensial massal.

*Pengecualian TDD:* Styling Tailwind, layout *frosted glass*, dan salin aset ilustrasi statis tidak dipaksakan unit test komponen UI; diverifikasi melalui typecheck, `eslint`, build Next.js, dan inspeksi visual/kode.

## 2. Daftar Pemeriksaan & Bukti (`VERIFY`)
- Unit Test (`node --test src/lib/auth/*.test.ts src/lib/teacher/*.test.ts src/lib/admin/*.test.ts src/lib/student/*.test.ts`): **PASS** (`109/109` lulus across `50` suites, mencakup modul auth, guru, super admin, dan portal siswa).
- Typecheck (`npx tsc --noEmit`): **PASS** (exit code 0, tanpa error).
- Lint (`npm run lint` / `eslint`): **PASS** (exit code 0, 0 error, 0 warning).
- Production Build (`npm run build`): **PASS** (exit code 0; Next.js 16.5.0 Turbopack termasuk `/portal-siswa` dan rute API siswa).

## 3. Risiko Tersisa (*Residual Risk*)
- Uji coba alur **Google OAuth live** dan **penulisan baris nyata ke Supabase PostgreSQL** bergantung pada env vars Supabase & Google Cloud yang hanya dimiliki pemilik proyek (`TBD` setelah handoff).
