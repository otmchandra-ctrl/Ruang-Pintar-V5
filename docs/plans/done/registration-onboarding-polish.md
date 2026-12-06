# Plan Aktif — Penyempurnaan Registrasi & Onboarding Guru 3 Langkah

- **Status:** `done`
- **Related Spec:** [registration-onboarding-polish.md](../../specs/done/registration-onboarding-polish.md)

## Urutan Kerja
1. **Migrasi Skema (`0004_profile_avatar_and_onboarding.sql`):** Tambahkan `avatar_id` (dengan constraint 6 preset) dan `onboarding_completed_at` pada `public.profiles`, terapkan ke Supabase `owupuhtjbigbixtgltiz`.
2. **Domain Helpers + TDD (`src/lib/teacher/onboarding-wizard.ts` + `.test.ts`):** Buat preset `TEACHER_AVATARS`, daftar `SUBJECT_PRESETS`, dan helper murni `getGradeLevelsByJenjang(jenjang)` + `validateOnboardingStep(...)` serta unit test (`RED → GREEN`).
3. **Auth Layout Overlap Fix (`AuthLoginLayout.tsx`):** Ubah posisi header dari `absolute` menindih konten menjadi bar header normal di atas area form pada grid/flex sehingga form panjang selalu aman dengan scroll alami.
4. **Profile & Workspace Integration:** Perluas `UserProfileWithSchool` & `ShellUser` (`avatar_id`, `school_jenjang`, `onboarding_completed_at`), tampilkan avatar di `UserMenu` (`topbar`), dan tambahkan pemilih avatar di `ProfileSettingsForm`.
5. **Server Action & Wizard Modal 3 Langkah (`TeacherOnboardingModal.tsx` + `workspace.ts`):** Buat action `completeTeacherOnboardingAction` & `skipTeacherOnboardingAction` yang aman (auth check + RLS + `revalidateWorkspaceRoutes`), integrasikan ke `TeacherDashboard`.
6. **Verifikasi & Deploy:** Jalankan `node --test`, `tsc --noEmit`, `npm run lint`, `npm run build`, update docs canonical (`ARCHITECTURE.md`, `TEST_PLAN.md`), lalu merge `main` & push.
