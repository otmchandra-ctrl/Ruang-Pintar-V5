# Rencana Pengujian & Bukti Verifikasi — Ruang Pintar V5

- **Title / Type:** TEST_PLAN (`docs/TEST_PLAN.md`)
- **Project / Scope:** `ruang-pintar-v5` — Validasi Auth, Sanitasi Redirect, Kalkulasi Trial, dan Build/Lint
- **Owner:** Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-05
- **Source responsibility:** Strategi test berbasis risiko, seam publik, hasil test, lint/typecheck/build, dan residual risk.
- **Related docs:** [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md)

---

## 1. Strategi Pengujian Berbasis Risiko (TDD)
Jalur dengan observable behavior dan risiko regresi tinggi yang dilindungi dengan unit test (`RED → GREEN` via `node --test`):
1. **Seam `sanitizeRedirectPath` (`src/lib/auth/validation.ts`):** Mencegah open redirect pada `/auth/callback` dan redirect pasca-login (menerima `/dashboard`, `/lengkapi-profil`; menolak `https://evil.com`, `//evil.com`, `javascript:...`, string kosong).
2. **Seam `validatePasswordStrength` & `validateRegisterInput` (`src/lib/auth/validation.ts`):** Memastikan aturan kata sandi kuat (min. 8 karakter, huruf besar, huruf kecil, angka, simbol), kecocokan konfirmasi sandi, serta kelengkapan data peran `TEACHER` / `GUARDIAN`.
3. **Seam `calculateTrialStatus` & `buildProfileInsertPayload` (`src/lib/auth/onboarding.ts`):** Memastikan kalkulasi masa trial 30 hari, status aktif/kedaluwarsa, serta bentuk payload profil untuk `TEACHER (TRIAL|JOIN)` dan `GUARDIAN`.
4. **Seam `buildCompatRedirectUrl` (`src/lib/auth/validation.ts`):** Memastikan `/login`, `/register`, dan `/forgot-password` mempertahankan query string secara aman saat redirect ke `/masuk`, `/daftar`, `/lupa-sandi`.

*Pengecualian TDD:* Styling Tailwind, layout *frosted glass*, dan salin aset ilustrasi statis tidak dipaksakan unit test komponen UI; diverifikasi melalui typecheck, `eslint`, build Next.js, dan inspeksi visual/kode.

## 2. Daftar Pemeriksaan & Bukti (`VERIFY`)
- Unit Test (`node --test src/lib/auth/*.test.ts`): **PASS** (13/13 lulus across 6 suites; RED awal gagal dengan `ERR_MODULE_NOT_FOUND` sebelum modul dibuat, kemudian GREEN 13/13 setelah implementasi).
- Typecheck (`npx tsc --noEmit`): **PASS** (exit code 0, tanpa error).
- Lint (`npm run lint`): **PASS** (exit code 0, tanpa error/warning).
- Production Build (`npm run build`): **PASS** (exit code 0; TypeScript selesai dalam 6.9s, seluruh 14 halaman statis/PPR dan `ƒ Proxy (Middleware)` berhasil dibangun).

## 3. Risiko Tersisa (*Residual Risk*)
- Uji coba alur **Google OAuth live** dan **penulisan baris nyata ke Supabase PostgreSQL** bergantung pada env vars Supabase & Google Cloud yang hanya dimiliki pemilik proyek (`TBD` setelah handoff).
