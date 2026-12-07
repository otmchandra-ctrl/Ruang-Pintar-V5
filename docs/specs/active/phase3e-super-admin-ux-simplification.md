# Spec Aktif — Fase 3E: Penyederhanaan & Kejelasan Dashboard Super Admin

- **Title / Type:** Active Spec (`docs/specs/active/phase3e-super-admin-ux-simplification.md`)
- **Project / Scope:** `ruang-pintar-v5` — Penyederhanaan UX, bahasa, dan alur kerja `/super-admin` agar mudah dipahami pemilik aplikasi dalam 5 detik
- **Owner:** Pemilik Proyek & Tim Engineering
- **Status:** `active`
- **Last updated:** 2026-12-07

## 1. Masalah yang Dicatat dari Penggunaan Langsung

1. **Istilah terlalu teknis:** Kata seperti *SaaS*, *Kokpit*, *Ekosistem*, *MRR*, dan *Log Mutasi* membingungkan dan tidak langsung menjelaskan tindakan nyata.
2. **Halaman depan terlalu penuh angka, aksi tersembunyi di tab lain:** Pada layar awal `/super-admin`, terlalu banyak kartu angka dan grafik kosong (`0`), sedangkan daftar sekolah & daftar guru yang perlu dikelola tersembunyi di tab lain.
3. **Alur kerja harian belum langsung terlihat:** Pemilik belum langsung melihat panduan singkat *"apa yang perlu saya lakukan di sini"* (cek pendaftar baru → aktifkan paket/perpanjang trial → cek catatan aktivitas).
4. **Kesenjangan dengan V4 (`/dashboard`):** Belum ada tampilan 1 layar depan yang menyatukan daftar sekolah ringkas + tindak lanjut sekolah nonaktif/kadaluarsa + log ringkas berhalaman (`5/halaman`) + mode tinjau konteks sekolah (*Mode Dukungan Sekolah*).

## 2. Solusi yang Direncanakan

1. **Bahasa Sehari-hari Tanpa Jargon:**
   - Ganti istilah teknis (*SaaS*, *Kokpit*, *Ekosistem*, *Log Mutasi*) menjadi bahasa Indonesia sederhana (*Ringkasan Utama*, *Sekolah & Paket*, *Guru & Wali Murid*, *Catatan Aktivitas*, *Perkiraan Pendapatan/Bulan*).
2. **Layar Depan Fokus Aksi ("1 Layar Langsung Paham"):**
   - Ringkas kartu angka atas dari 6 menjadi **4 kartu inti** (Sekolah Terdaftar, Guru Aktif/Trial, Total Siswa, Pendapatan/Bulan).
   - Tambahkan **blok sambutan 1 kalimat status** + kartu kecil panduan 3 langkah utama Super Admin (dapat disembunyikan setelah dibaca).
   - Tampilkan **Daftar Sekolah Terbaru (aksi cepat)**, **Daftar Sekolah/Guru Perlu Tindak Lanjut (Trial Habis / Nonaktif)**, dan **Catatan Aktivitas Terbaru (`5/halaman`)** langsung di halaman depan (gaya 2 kolom ringkas seperti V4 pada layar besar).
3. **Hindari Grafik Kosong yang Membingungkan:**
   - Saat total sesi/presensi masih sedikit atau `0`, tampilkan keterangan ringkas yang tenang alih-alih grafik kosong besar yang mendominasi layar.
4. **Mode Dukungan Sekolah (Opsional dari V4):**
   - Tombol **"Masuk ke Sekolah"** agar Super Admin dapat meninjau kondisi kelas/guru sekolah tertentu dan keluar kembali ke tampilan utama dengan satu klik.
