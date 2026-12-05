-- Ruang Pintar V5 — Skema Awal Auth, Sekolah, dan Profil Pengguna

create extension if not exists pgcrypto;

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(btrim(nama)) >= 2),
  jenjang text not null check (jenjang in ('SD', 'SMP', 'SMA', 'SMK', 'UMUM')),
  npsn text,
  lokasi text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists schools_npsn_unique_idx
  on public.schools (npsn)
  where npsn is not null and btrim(npsn) <> '';

create index if not exists schools_nama_lower_idx
  on public.schools (lower(nama));

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nama_lengkap text not null check (char_length(btrim(nama_lengkap)) >= 2),
  role text not null check (role in ('TEACHER', 'GUARDIAN')),
  teacher_mode text check (teacher_mode in ('TRIAL', 'JOIN')),
  school_id uuid references public.schools(id) on delete set null,
  trial_starts_at timestamptz,
  trial_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_school_id_idx
  on public.profiles (school_id);

create or replace function public.handle_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_profiles_updated_at();

alter table public.schools enable row level security;
alter table public.profiles enable row level security;

grant select on public.schools to anon, authenticated;
grant insert on public.schools to authenticated;
grant select, insert, update on public.profiles to authenticated;

-- Kebijakan RLS: public.schools
drop policy if exists "Schools dapat dicari saat registrasi" on public.schools;
create policy "Schools dapat dicari saat registrasi"
  on public.schools
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Pengguna terautentikasi dapat membuat sekolah" on public.schools;
create policy "Pengguna terautentikasi dapat membuat sekolah"
  on public.schools
  for insert
  to authenticated
  with check ((select auth.uid()) = created_by);

-- Kebijakan RLS: public.profiles
drop policy if exists "Pengguna hanya dapat melihat profil sendiri" on public.profiles;
create policy "Pengguna hanya dapat melihat profil sendiri"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Pengguna hanya dapat membuat profil sendiri" on public.profiles;
create policy "Pengguna hanya dapat membuat profil sendiri"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Pengguna hanya dapat memperbarui profil sendiri" on public.profiles;
create policy "Pengguna hanya dapat memperbarui profil sendiri"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
