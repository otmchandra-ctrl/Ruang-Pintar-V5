# Spec Selesai — Fase 3B: CBT Ujian Online & Bank Soal

- **Title / Type:** Done Spec (`docs/specs/done/phase3b-cbt-and-question-bank.md`)
- **Project / Scope:** `ruang-pintar-v5` — Skema CBT (`cbt_question_bank`, `cbt_exams`, `cbt_exam_questions`, `cbt_attempts`), halaman guru `/cbt-ujian`, portal ujian siswa `/ujian/[kode]`, serta integrasi Buku Nilai `/penilaian`
- **Owner:** Tim Engineering
- **Status:** `done`
- **Last updated:** 2026-12-07
- **Related docs:** [PRD](../../PRD.md), [ARCHITECTURE](../../ARCHITECTURE.md), [SECURITY](../../SECURITY.md), [TEST_PLAN](../../TEST_PLAN.md)

## 1. Perilaku & Kriteria Penerimaan

- **AC-01 (Skema Database, RLS & RPC Aman Tanpa Kebocoran Kunci Jawaban):**
  - Migrasi `supabase/migrations/0011_cbt_bank_and_exams.sql` menyediakan tabel `public.cbt_question_bank`, `public.cbt_exams`, `public.cbt_exam_questions`, dan `public.cbt_attempts`.
  - Seluruh tabel dilindungi PostgreSQL RLS berbasis `(select auth.uid()) = teacher_id`; peran `anon` tidak memiliki akses `SELECT/INSERT/UPDATE/DELETE` langsung ke tabel-tabel tersebut sehingga `kunci_jawaban` dan daftar siswa kelas tidak pernah terbuka ke publik.
  - Akses portal siswa dijalankan melalui fungsi RPC `SECURITY DEFINER` (`get_cbt_exam_portal_info`, `start_cbt_exam_session`, `submit_cbt_exam_attempt`) yang memvalidasi status ujian (`AKTIF`), rentang waktu 24 jam WIB (`Asia/Jakarta`), kecocokan token ujian, serta identitas siswa pada kelas terkait, dan melakukan koreksi otomatis PG/Benar-Salah di dalam PostgreSQL.

- **AC-02 (Kokpit Guru `/cbt-ujian` — Mobile-First 3 Tab):**
  - **Tab `Bank Soal`:** Guru dapat membuat, mengedit, memfilter (mata pelajaran, tipe soal `PG | BENAR_SALAH | ESAI`, tingkat kesulitan `MUDAH | SEDANG | SULIT`, kata kunci), serta menghapus butir soal. Mendukung PG 4–5 opsi, Benar/Salah, dan Esai Singkat dengan bobot poin `1–100`.
  - **Tab `Paket Ujian`:** Guru dapat merakit paket ujian untuk kelas tertentu, memilih soal dari Bank Soal (termasuk urutan & bobot), mengatur durasi (`5–300` menit), jendela tanggal & jam mulai–selesai 24 jam WIB (`TimePicker24H`), acak soal, acak opsi, tampilkan skor langsung, KKM (`0–100`), status (`DRAFT | AKTIF | SELESAI`), serta opsi tautan otomatis ke **Buku Nilai** (`assessments`). Guru dapat menyalin tautan `/ujian/[kode]` + token, mengirim undangan ke WhatsApp (`buildCbtWhatsAppShare`), atau membuka pratinjau/simulasi ujian.
  - **Tab `Hasil & Koreksi`:** Guru melihat status pengerjaan setiap siswa di kelas (`Belum Mengerjakan`, `Sedang Mengerjakan`, `Perlu Koreksi Esai`, `Selesai`), jumlah pindah tab (`tab_switch_count`), durasi pengerjaan, koreksi manual butir esai, tombol reset pengerjaan (bila siswa perlu mengulang), sinkronisasi nilai ke Buku Nilai, dan ekspor hasil ke `.CSV` aman dari *CSV formula injection*.
  - Degradasi mulus: bila migrasi `0011` belum dijalankan di Supabase, halaman menampilkan panduan yang jelas tanpa crash 500.

- **AC-03 (Portal Ujian Siswa `/ujian/[kode]` — Tanpa Login Siswa):**
  - Tampilan fokus ramah ponsel tanpa `AcademicShell` guru.
  - Langkah verifikasi: siswa memasukkan **Token Ujian** dan **Nama Lengkap atau NISN** sesuai daftar kelas.
  - Selama ujian: timer hitung mundur nyata, navigasi nomor soal ramah ibu jari, penyimpanan progres lokal sementara (`sessionStorage`) agar tidak hilang saat refresh tak sengaja, pengacakan soal & opsi sesuai setelan paket, serta pencatatan jumlah pindah tab (`visibilitychange` / `blur`) dengan peringatan ringan yang adil.
  - Selesai ujian: mengirim jawaban ke `submit_cbt_exam_attempt`, menampilkan skor otomatis (bila `tampilkan_skor` aktif) atau status menunggu koreksi esai.

- **AC-04 (Integrasi Buku Nilai & Standar UI/UX):**
  - Bila paket ujian ditautkan ke `linked_assessment_id`, nilai akhir (`0–100`) otomatis tersinkron ke `public.grade_entries` saat ujian tanpa esai selesai atau saat guru menyimpan koreksi esai.
  - Semua notifikasi sukses/gagal di kokpit guru memakai `WorkspaceToastProvider`; semua input waktu memakai `TimePicker24H` format 24 jam WIB.
