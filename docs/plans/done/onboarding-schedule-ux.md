# Plan Selesai — Perbaikan UX Onboarding 4 Langkah, Jadwal Multi-Sesi & Presensi Otomatis

- **Status:** `done`
- **Related Spec:** [onboarding-schedule-ux.md](../../specs/done/onboarding-schedule-ux.md)

## Urutan Kerja
1. Tambah unit test (`RED`) untuk `getHariFromDateString`, `validateScheduleDraftRows`, `OnboardingWizardPayload.schedules`, dan `resolveSuggestedSessionTiming`.
2. Implementasikan helper di `schedules.ts`, `onboarding-wizard.ts`, `attendance.ts`, serta simpan jadwal di `completeTeacherOnboardingAction` (`GREEN`).
3. Bangun komponen shared `ScheduleSessionBuilder.tsx` (gaya Gambar 3 yang rapi + format 24 jam WIB + `+ Tambah jam mengajar` + `Daftar sesi`).
4. Perbarui `TeacherOnboardingModal` (4 langkah, Langkah 1 utama tempat mengajar, Langkah 3 kelas bersih, Langkah 4 jadwal pertama), `ScheduleManager` (`/jadwal-saya`), dan `AttendanceWorkspace` (`/presensi-kelas` otomatis jadwal + toggle opsional `Ubah waktu`).
5. Jalankan `node --test`, `next typegen`, `tsc --noEmit`, `npm run lint`, dan `npm run build`, arsipkan dokumen ke `done/`, lalu commit, merge ke `main`, push, dan verifikasi Vercel `READY`.
