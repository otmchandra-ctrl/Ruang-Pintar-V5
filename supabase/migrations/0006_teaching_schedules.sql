-- Ruang Pintar V5 — Tabel Jadwal Mengajar Guru (public.teaching_schedules)

create table if not exists public.teaching_schedules (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  hari text not null check (hari in ('SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU', 'MINGGU')),
  jam_ke_mulai smallint not null check (jam_ke_mulai between 1 and 15),
  jam_ke_selesai smallint not null check (jam_ke_selesai between 1 and 15 and jam_ke_selesai >= jam_ke_mulai),
  jam_mulai text not null check (jam_mulai ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  jam_selesai text not null check (jam_selesai ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ruangan text,
  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teaching_schedules_teacher_hari_idx
  on public.teaching_schedules (teacher_id, hari, jam_mulai);

create index if not exists teaching_schedules_class_id_idx
  on public.teaching_schedules (class_id);

create or replace function public.handle_teaching_schedules_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_teaching_schedules_updated_at on public.teaching_schedules;
create trigger set_teaching_schedules_updated_at
  before update on public.teaching_schedules
  for each row
  execute function public.handle_teaching_schedules_updated_at();

alter table public.teaching_schedules enable row level security;

grant select, insert, update, delete on public.teaching_schedules to authenticated;

drop policy if exists "Guru hanya dapat melihat jadwal miliknya" on public.teaching_schedules;
create policy "Guru hanya dapat melihat jadwal miliknya"
  on public.teaching_schedules
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat jadwal miliknya" on public.teaching_schedules;
create policy "Guru hanya dapat membuat jadwal miliknya"
  on public.teaching_schedules
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui jadwal miliknya" on public.teaching_schedules;
create policy "Guru hanya dapat memperbarui jadwal miliknya"
  on public.teaching_schedules
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat menghapus jadwal miliknya" on public.teaching_schedules;
create policy "Guru hanya dapat menghapus jadwal miliknya"
  on public.teaching_schedules
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);
