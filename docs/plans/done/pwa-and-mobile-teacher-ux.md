# Plan Selesai — Implementasi PWA & Mobile-First Teacher UX

- **Title / Type:** Done Plan (`docs/plans/done/pwa-and-mobile-teacher-ux.md`)
- **Related Spec:** [pwa-and-mobile-teacher-ux.md](../../specs/done/pwa-and-mobile-teacher-ux.md)
- **Status:** `done`

## Urutan Kerja
1. **Aset Ikon & Infrastruktur PWA:**
   - Generate `public/icons/icon-192x192.png`, `public/icons/icon-512x512.png`, dan `public/icons/apple-touch-icon.png` dari `public/brand/ruang-pintar-mark.png`.
   - Buat `src/app/manifest.ts`, `public/sw.js`, dan komponen client `src/components/pwa/pwa-register.tsx` (termasuk hook install prompt).
   - Perbarui `src/app/layout.tsx` (`viewport`, `appleWebApp`, `icons`, `<PwaRegister />`) dan `src/proxy.ts` (kecualikan `manifest.webmanifest` & `sw.js`).
2. **Helper & Unit Tests (RED → GREEN):**
   - Tambah pure helpers untuk:
     - `resolveBottomNavActiveIndex` / `MOBILE_NAV_ITEMS` (diuji unit test)
     - Paginasi siswa & catatan per siswa di `buildAttendanceWhatsAppRecap` (`src/lib/teacher/attendance.ts`)
     - Opsi materi cepat & lanjutan topik sesi lalu (`src/lib/teacher/attendance.ts`)
     - Langkah tutorial guru pemula & state persistence key (`src/lib/teacher/guided-tour.ts`)
   - Perbarui `saveAttendanceSessionAction` di `src/app/actions/workspace.ts` untuk menyimpan `entry.catatan` ke `attendance_records`.
3. **UI Shell & Mobile Dashboard:**
   - Perbarui `src/components/shell/mobile-bottom-nav.tsx` dengan gaya takik melengkung bergeser dinamis + medali lingkaran biru-putih.
   - Perbarui `src/components/shell/topbar.tsx` & `src/components/shell/academic-shell.tsx` untuk header sub-halaman mobile yang bersih (tanpa sapaan berulang) + latar atmosferik biru-ke-putih di mode terang.
   - Buat `src/components/dashboard/mobile-teacher-cockpit.tsx` (`md:hidden`) dengan hero biru-kobalt + animasi cincin progres, strip 3 KPI berikon, 8 ikon SVG custom duotone `Menu Mengajar` tanpa card warna-warni + animasi kedekatan kursor, jadwal hari ini, banner pasang PWA, serta `src/components/dashboard/teacher-guided-tour.tsx`.
4. **Upgrade `AttendanceWorkspace` (`Presensi`):**
   - Kirim `materials` dari `src/app/(workspace)/presensi-kelas/page.tsx` dan `src/app/(workspace)/kelas-saya/[id]/page.tsx`.
   - Tambahkan avatar lingkaran siswa, tombol status bulat `H/T/S/I/A`, paginasi 10 siswa per halaman, modal alasan untuk `T/S/I`, modal SweetAlert2 untuk `Semua Hadir` & sukses `Simpan`, serta pintasan `Pilih dari Materi` & `Lanjut sesi lalu`.
5. **Verifikasi Menyeluruh:**
   - Jalankan `node --test`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build` (`BypassSandbox: true` untuk SWC Windows).
