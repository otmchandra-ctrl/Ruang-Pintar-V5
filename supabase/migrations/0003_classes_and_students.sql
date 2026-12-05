-- Ruang Pintar V5 — Tabel Awal Kelas (Rombel) & Siswa untuk Dashboard Guru

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete set null,
  nama_kelas text not null check (char_length(btrim(nama_kelas)) >= 2),
  mata_pelajaran text not null check (char_length(btrim(mata_pelajaran)) >= 2),
  tingkat text,
  tahun_ajaran text not null default '2026/2027',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists classes_teacher_id_idx
  on public.classes (teacher_id);

create index if not exists classes_school_id_idx
  on public.classes (school_id);

create or replace function public.handle_classes_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_classes_updated_at on public.classes;
create trigger set_classes_updated_at
  before update on public.classes
  for each row
  execute function public.handle_classes_updated_at();

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  nama_lengkap text not null check (char_length(btrim(nama_lengkap)) >= 2),
  nisn text,
  jenis_kelamin text check (jenis_kelamin in ('L', 'P')),
  created_at timestamptz not null default now()
);

create index if not exists students_class_id_idx
  on public.students (class_id);

create index if not exists students_teacher_id_idx
  on public.students (teacher_id);

alter table public.classes enable row level security;
alter table public.students enable row level security;

grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.students to authenticated;

-- Kebijakan RLS: public.classes
drop policy if exists "Guru hanya dapat melihat kelas miliknya" on public.classes;
create policy "Guru hanya dapat melihat kelas miliknya"
  on public.classes
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat kelas miliknya" on public.classes;
create policy "Guru hanya dapat membuat kelas miliknya"
  on public.classes
  for insert
  to authenticated
  with check ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat memperbarui kelas miliknya" on public.classes;
create policy "Guru hanya dapat memperbarui kelas miliknya"
  on public.classes
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat menghapus kelas miliknya" on public.classes;
create policy "Guru hanya dapat menghapus kelas miliknya"
  on public.classes
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- Kebijakan RLS: public.students
drop policy if exists "Guru hanya dapat melihat siswa di kelas miliknya" on public.students;
create policy "Guru hanya dapat melihat siswa di kelas miliknya"
  on public.students
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat menambah siswa di kelas miliknya" on public.students;
create policy "Guru hanya dapat menambah siswa di kelas miliknya"
  on public.students
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui siswa di kelas miliknya" on public.students;
create policy "Guru hanya dapat memperbarui siswa di kelas miliknya"
  on public.students
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat menghapus siswa di kelas miliknya" on public.students;
create policy "Guru hanya dapat menghapus siswa di kelas miliknya"
  on public.students
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);
