# Panduan Setup Supabase, Google OAuth & Vercel — Ruang Pintar V5

- **Title / Type:** DEPLOY (`docs/DEPLOY.md`)
- **Project / Scope:** `ruang-pintar-v5` — Koneksi Supabase Auth/DB, Google Cloud Console, dan Vercel
- **Owner:** Pemilik Proyek
- **Status:** `active`
- **Last updated:** 2026-12-05
- **Source responsibility:** Langkah konfigurasi environment eksternal, migrasi SQL, dan checklist pra-deploy.
- **Related docs:** [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), [TEST_PLAN.md](TEST_PLAN.md)

---

## 1. Prasyarat
- Project Supabase aktif (paket gratis sudah cukup).
- Akun Google Cloud Console untuk kredensial OAuth 2.0.
- Project Vercel yang terhubung ke repositori ini.

## 2. Langkah 1 — Jalankan Skema SQL di Supabase
1. Buka **Supabase Dashboard** → pilih project Anda → menu **SQL Editor**.
2. Salin seluruh isi file [supabase/migrations/0001_auth_profiles_schools.sql](../supabase/migrations/0001_auth_profiles_schools.sql).
3. Jalankan (*Run*) query tersebut untuk membuat tabel `public.schools`, `public.profiles`, dan kebijakan *Row Level Security (RLS)*.

## 3. Langkah 2 — Aktifkan Google OAuth di Google Cloud & Supabase
1. Buka **Google Cloud Console** → **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth client ID** (jenis **Web application**).
2. Di **Authorized redirect URIs**, tambahkan Callback URL dari Supabase Auth Anda:
   - `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
   *(Dapat disalin langsung dari Supabase Dashboard → Authentication → Providers → Google).*
3. Salin **Client ID** dan **Client Secret** dari Google Cloud, lalu tempelkan ke **Supabase Dashboard → Authentication → Providers → Google** dan aktifkan (*Enable Sign in with Google*).
4. Di **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL:** `https://<DOMAIN_VERCEL_ANDA>`
   - **Redirect URLs:** tambahkan:
     - `http://localhost:3000/auth/callback`
     - `https://<DOMAIN_VERCEL_ANDA>/auth/callback`
     - `https://*.vercel.app/auth/callback` *(opsional untuk preview deployment)*

## 4. Langkah 3 — Pasang Environment Variables (Lokal & Vercel)
Salin nilai **Project URL** dan **anon / publishable key** dari **Supabase Dashboard → Project Settings → API**:

- Untuk pengembangan lokal, salin `.env.example` menjadi `.env.local` lalu isi:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Untuk produksi online, buka **Vercel Project → Settings → Environment Variables**, tambahkan kedua variabel di atas, lalu lakukan *Redeploy*.

## 5. Smoke Check Setelah Variabel Terpasang
1. Buka `/masuk` → klik **Masuk dengan Google** → login dengan akun Google → otomatis diarahkan ke `/lengkapi-profil` (untuk akun baru) atau langsung ke `/dashboard`.
2. Di `/lengkapi-profil`, pilih **Guru Mandiri** (`Coba Gratis 30 Hari`) atau **Wali Murid** + sekolah → klik simpan → verifikasi tampil di `/dashboard` dengan sisa hari trial 30 hari.
3. Klik **Keluar**, lalu uji daftar manual di `/daftar` dan lupa kata sandi di `/lupa-sandi`.

## 6. Rollback
- Bila terjadi kendala setelah deploy di Vercel, gunakan **Vercel Dashboard → Deployments → Instant Rollback** ke deployment sebelumnya.
