-- Ruang Pintar V5 — Tabel Sesi KBM & Jurnal (teaching_sessions) serta Kehadiran Siswa (attendance_records)

create table if not exists public.teaching_sessions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  schedule_id uuid references public.teaching_schedules(id) on delete set null,
  tanggal date not null default current_date,
  jam_mulai text not null check (jam_mulai ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  jam_selesai text not null check (jam_selesai ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  topik_jurnal text,
  catatan text,
  status text not null default 'SELESAI' check (status in ('TERJADWAL', 'BERLANGSUNG', 'SELESAI')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teaching_sessions_teacher_tanggal_idx
  on public.teaching_sessions (teacher_id, tanggal desc, jam_mulai desc);

create index if not exists teaching_sessions_class_idx
  on public.teaching_sessions (class_id, tanggal desc);

create or replace function public.handle_teaching_sessions_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_teaching_sessions_updated_at on public.teaching_sessions;
create trigger set_teaching_sessions_updated_at
  before update on public.teaching_sessions
  for each row
  execute function public.handle_teaching_sessions_updated_at();

alter table public.teaching_sessions enable row level security;
grant select, insert, update, delete on public.teaching_sessions to authenticated;

drop policy if exists "Guru hanya dapat melihat sesi KBM miliknya" on public.teaching_sessions;
create policy "Guru hanya dapat melihat sesi KBM miliknya"
  on public.teaching_sessions
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat sesi KBM miliknya" on public.teaching_sessions;
create policy "Guru hanya dapat membuat sesi KBM miliknya"
  on public.teaching_sessions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui sesi KBM miliknya" on public.teaching_sessions;
create policy "Guru hanya dapat memperbarui sesi KBM miliknya"
  on public.teaching_sessions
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

drop policy if exists "Guru hanya dapat menghapus sesi KBM miliknya" on public.teaching_sessions;
create policy "Guru hanya dapat menghapus sesi KBM miliknya"
  on public.teaching_sessions
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- Tabel Kehadiran Siswa per Sesi KBM
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.teaching_sessions(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('HADIR', 'TERLAMBAT', 'SAKIT', 'IZIN', 'ALPA')),
  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists attendance_records_session_student_uidx
  on public.attendance_records (session_id, student_id);

create index if not exists attendance_records_teacher_class_idx
  on public.attendance_records (teacher_id, class_id);

create index if not exists attendance_records_student_idx
  on public.attendance_records (student_id);

drop trigger if exists set_attendance_records_updated_at on public.attendance_records;
create trigger set_attendance_records_updated_at
  before update on public.attendance_records
  for each row
  execute function public.handle_teaching_sessions_updated_at();

alter table public.attendance_records enable row level security;
grant select, insert, update, delete on public.attendance_records to authenticated;

drop policy if exists "Guru hanya dapat melihat presensi miliknya" on public.attendance_records;
create policy "Guru hanya dapat melihat presensi miliknya"
  on public.attendance_records
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat menyimpan presensi miliknya" on public.attendance_records;
create policy "Guru hanya dapat menyimpan presensi miliknya"
  on public.attendance_records
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.teaching_sessions s
      where s.id = session_id and s.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui presensi miliknya" on public.attendance_records;
create policy "Guru hanya dapat memperbarui presensi miliknya"
  on public.attendance_records
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.teaching_sessions s
      where s.id = session_id and s.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat menghapus presensi miliknya" on public.attendance_records;
create policy "Guru hanya dapat menghapus presensi miliknya"
  on public.attendance_records
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);
