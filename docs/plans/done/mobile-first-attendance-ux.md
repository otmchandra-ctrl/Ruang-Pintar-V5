# Plan Selesai — Perombakan Mobile-First Presensi & Jurnal

- **Status:** `done`
- **Related Spec:** [mobile-first-attendance-ux.md](../../specs/done/mobile-first-attendance-ux.md)

## Urutan Kerja
1. Tambah unit test (`RED`) di `attendance.test.ts` untuk `computeAttendanceTally`, `buildAttendanceWhatsAppRecap`, dan `buildAttendancePerClassRecap`.
2. Implementasikan helper tersebut di `attendance.ts` (`GREEN`).
3. Perbarui `AttendanceWorkspace.tsx` menjadi full-page mobile-first 3 tab dengan tombol sentuh 1-ketuk `H | T | S | I | A`, live tally, cari siswa, refleksi opsional, Rekap WA, dan bar simpan sticky di HP.
4. Verifikasi `node --test`, `next typegen`, `tsc --noEmit`, `npm run lint`, `npm run build`, arsipkan dokumen ke `done/`, merge, push `main`, dan cek Vercel `READY`.
