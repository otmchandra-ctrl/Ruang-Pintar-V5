<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## Project Identity & Current Phase

- **Project:** `ruang-pintar-v5` (Application — School Digital Platform: Ruang Pintar)
- **Current Phase:** Fase 1, Fase 2, Penyatuan Kelas & Siswa, serta Presensi Mobile-First **LIVE (`READY`)** di Vercel; siap berlanjut ke Fase 3 (`/sesi-pembelajaran`, `/cbt-ujian`, `/kalender-akademik`, `/pengumuman`).
- **Default Language:** Bahasa Indonesia (sederhana, minimal jargon teknis)

## Documentation Map & Source Responsibility

| Dokumen | Status | Tanggung Jawab Sumber Utama |
| --- | --- | --- |
| [docs/HANDOFF_SESSION.md](docs/HANDOFF_SESSION.md) | `active` | **Memori percakapan lintas-perangkat**, keputusan UX, status fitur live, daftar migrasi DB, dan roadmap fase berikutnya |
| [docs/PRD.md](docs/PRD.md) | `active` | Tujuan produk, peran pengguna, kebutuhan fungsional, non-goals |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | `active` | Struktur modul, alur Supabase Auth & OAuth, skema DB, env vars |
| [docs/SECURITY.md](docs/SECURITY.md) | `active` | Kontrol sesi, kebijakan RLS, matriks otorisasi, mitigasi ancaman |
| [docs/TEST_PLAN.md](docs/TEST_PLAN.md) | `active` | Strategi TDD, public seams, bukti pengujian & build |
| [docs/specs/done/auth-supabase-google.md](docs/specs/done/auth-supabase-google.md) | `done` | Acceptance criteria fitur auth & dashboard awal |
| [docs/plans/done/auth-supabase-google.md](docs/plans/done/auth-supabase-google.md) | `done` | Urutan tugas dan verifikasi fitur selesai |
| [docs/specs/done/teacher-dashboard-cockpit.md](docs/specs/done/teacher-dashboard-cockpit.md) | `done` | Acceptance criteria Dashboard Guru, kelas & siswa |
| [docs/plans/done/teacher-dashboard-cockpit.md](docs/plans/done/teacher-dashboard-cockpit.md) | `done` | Urutan tugas dan verifikasi Dashboard Guru selesai |
| [docs/DEPLOY.md](docs/DEPLOY.md) | `active` | Panduan setup Supabase, Google OAuth, Vercel, dan rollback |

## Required Reading by Task Type

- **Konteks Percakapan & Handoff Lintas-Laptop (Baca Pertama di Sesi Baru):** [docs/HANDOFF_SESSION.md](docs/HANDOFF_SESSION.md).
- **Produk / Acceptance:** [docs/PRD.md](docs/PRD.md) dan spec aktif terkait.
- **Arsitektur / Database / Integrasi:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), `node_modules/next/dist/docs/`, dan `supabase/migrations/`.
- **Keamanan / Auth / RLS:** [docs/SECURITY.md](docs/SECURITY.md).
- **Testing / Verifikasi:** [docs/TEST_PLAN.md](docs/TEST_PLAN.md).

## Non-Negotiables

- Jangan pernah menulis atau meng-commit secret/kredensial (`.env.local`, service role key, Google client secret) ke repositori atau dokumen.
- Seluruh akses ke `public.profiles` wajib dilindungi oleh PostgreSQL Row Level Security (`auth.uid() = id`).
- Parameter redirect `next` wajib disanitasi terhadap open redirect sebelum redirect dijalankan.
- Aplikasi harus tetap dapat dirender dengan aman di `/` dan `/masuk` meskipun env vars Supabase belum disetel (`graceful degradation`).

## Lifecycle & Verification

- Patuhi alur `PLAN → ARCHITECTURE → BUILD → TEST → DEPLOY`.
- Fitur perilaku & auth menggunakan loop `SPEC → PLAN → IMPLEMENT (RED → GREEN) → REVIEW → VERIFY → DONE`.
- Tidak ada status `DONE` tanpa bukti verifikasi (`node --test`, `tsc --noEmit`, `npm run lint`, `npm run build`).
- `DEPLOY` membutuhkan otorisasi eksplisit dari pengguna.

## Conflict Handling

- Precedence: (1) Permintaan eksplisit terbaru dari pengguna → (2) Spec/plan aktif → (3) Dokumen canonical (`PRD`, `ARCHITECTURE`, `SECURITY`) → (4) Kode & konfigurasi yang berjalan.
- Bila ada perbedaan antara implementasi dan dokumen canonical, laporkan secara eksplisit dan sinkronkan dokumen terkait setelah keputusan diterima.

## Canonical Commands

- `npm run dev` — Jalankan server pengembangan Next.js
- `npm run lint` — Jalankan ESLint
- `npx tsc --noEmit` — Pemeriksaan tipe TypeScript
- `npm run build` — Production build Next.js
- `node --test src/lib/auth/*.test.ts src/lib/teacher/*.test.ts` — Jalankan seluruh unit test auth, onboarding, dan modul guru
