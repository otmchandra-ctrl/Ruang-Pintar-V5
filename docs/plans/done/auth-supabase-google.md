# Plan Aktif — Implementasi Auth Supabase, Google OAuth & Dashboard Awal

- **Title / Type:** Active Plan (`docs/plans/active/auth-supabase-google.md`)
- **Project / Scope:** `ruang-pintar-v5`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-05
- **Related docs:** [Spec](auth-supabase-google.md), [TEST_PLAN](../../TEST_PLAN.md), [ARCHITECTURE](../../ARCHITECTURE.md)

## 1. Urutan Tugas
1. Pasang `@supabase/supabase-js` dan `@supabase/ssr`; pelajari panduan `node_modules/next/dist/docs/` (Next.js 16.5).
2. Salin aset `login-hero-astronaut.png` ke `public/images/auth/login-hero-astronaut.png` dan buat skema SQL `supabase/migrations/0001_auth_profiles_schools.sql`.
3. Tulis unit test (`RED`) untuk validasi auth, sanitasi redirect, kalkulasi trial, dan payload profil di `src/lib/auth/*.test.ts`.
4. Implementasikan `src/lib/auth/validation.ts`, `src/lib/auth/onboarding.ts`, dan `src/lib/supabase/*` hingga seluruh unit test lulus (`GREEN`).
5. Bangun komponen UI bersama (`src/components/ui/*`, `src/components/auth/AuthLoginLayout.tsx`, `GoogleAuthButton.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`, `CompleteProfileForm.tsx`, `ForgotPasswordForm.tsx`, `ResetPasswordForm.tsx`).
6. Bangun rute `/masuk`, `/daftar`, `/lupa-sandi`, `/atur-ulang-sandi`, `/lengkapi-profil`, `/dashboard`, `/auth/callback`, serta redirect `/login`, `/register`, `/forgot-password`, dan sinkronisasi header di `ModernLandingView.tsx` & `src/app/page.tsx`.
7. Jalankan verifikasi akhir: `node --test`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build`, lalu siapkan panduan setup Supabase + Google OAuth + Vercel untuk pengguna.

## 2. Perintah Verifikasi
- `node --test src/lib/auth/*.test.ts`
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
