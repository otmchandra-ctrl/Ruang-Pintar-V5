# Plan Aktif — Penyederhanaan Daftar & Onboarding Guru 2 Langkah + Perapian UI

- **Related Spec:** [onboarding-and-register-simplification.md](../../specs/active/onboarding-and-register-simplification.md)
- **Status:** `active`
- **Last updated:** 2026-12-24

## Urutan Eksekusi
1. **RED:** Perbarui unit test di `src/lib/auth/validation.test.ts` dan `src/lib/teacher/onboarding-wizard.test.ts` untuk aturan kata sandi ramah pengguna (min 8 karakter huruf+angka tanpa wajib simbol) serta dukungan payload siswa opsional di onboarding. Jalankan `node --test` untuk melihat failure awal.
2. **GREEN (Domain & Actions):** Perbarui `src/lib/auth/validation.ts`, `src/lib/teacher/onboarding-wizard.ts`, dan `completeTeacherOnboardingAction` di `src/app/actions/workspace.ts` (kembalikan `createdClassId`, simpan siswa awal jika ada).
3. **GREEN (UI Auth & Onboarding):** Perbarui `RegisterForm.tsx`, `RoleSchoolSelector.tsx`, `AuthLoginLayout.tsx`, dan `teacher-onboarding-modal.tsx`.
4. **UI Polish:** Perbarui `mobile-bottom-nav.tsx`, `teacher-dashboard.tsx`, `teacher-attendance-card.tsx`, dan `performance-bar-chart.tsx`.
5. **Verify & Ship:** Jalankan `node --test`, `tsc --noEmit`, `npm run lint`, `npm run build`, arsipkan spec/plan ke `done/`, update `TEST_PLAN.md` & `HANDOFF_SESSION.md`, commit, push ke `origin main`, dan konfirmasi Vercel `READY`.
