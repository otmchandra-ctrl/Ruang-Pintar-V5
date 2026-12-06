-- Ruang Pintar V5 — Tambah kolom avatar_id dan onboarding_completed_at pada public.profiles

alter table public.profiles
  add column if not exists avatar_id text default 'kapten-kosmik',
  add column if not exists onboarding_completed_at timestamptz;

alter table public.profiles
  drop constraint if exists profiles_avatar_id_check;

alter table public.profiles
  add constraint profiles_avatar_id_check
  check (
    avatar_id is null
    or avatar_id in (
      'kapten-kosmik',
      'insinyur-orbit',
      'profesor-nebula',
      'pionir-surya',
      'navigator-bintang',
      'kadet-galaksi'
    )
  );
