-- Ruang Pintar V5 — Fase 3A: Penugasan Siswa (assignments) & Status Pengumpulan (assignment_submissions)

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  linked_assessment_id uuid references public.assessments(id) on delete set null,
  judul text not null check (char_length(trim(judul)) >= 2),
  jenis text not null default 'TUGAS' check (jenis in ('TUGAS', 'PR', 'PROYEK', 'PRAKTIK')),
  deskripsi text,
  tautan_url text,
  tanggal_tenggat date not null default current_date,
  jam_tenggat text not null default '23:59' check (jam_tenggat ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  status text not null default 'AKTIF' check (status in ('DRAFT', 'AKTIF', 'SELESAI')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists assignments_teacher_class_idx
  on public.assignments (teacher_id, class_id, tanggal_tenggat desc);

create index if not exists assignments_linked_assessment_idx
  on public.assignments (linked_assessment_id);

create or replace function public.handle_phase3_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_assignments_updated_at on public.assignments;
create trigger set_assignments_updated_at
  before update on public.assignments
  for each row
  execute function public.handle_phase3_updated_at();

alter table public.assignments enable row level security;
grant select, insert, update, delete on public.assignments to authenticated;

drop policy if exists "Guru hanya dapat melihat tugas miliknya" on public.assignments;
create policy "Guru hanya dapat melihat tugas miliknya"
  on public.assignments
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat tugas miliknya" on public.assignments;
create policy "Guru hanya dapat membuat tugas miliknya"
  on public.assignments
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
    and (
      linked_assessment_id is null
      or exists (
        select 1 from public.assessments a
        where a.id = linked_assessment_id and a.teacher_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Guru hanya dapat memperbarui tugas miliknya" on public.assignments;
create policy "Guru hanya dapat memperbarui tugas miliknya"
  on public.assignments
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
    and (
      linked_assessment_id is null
      or exists (
        select 1 from public.assessments a
        where a.id = linked_assessment_id and a.teacher_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Guru hanya dapat menghapus tugas miliknya" on public.assignments;
create policy "Guru hanya dapat menghapus tugas miliknya"
  on public.assignments
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- Tabel Pengumpulan & Pemeriksaan Tugas Siswa (Assignment Submissions)
create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'BELUM' check (status in ('BELUM', 'DIKUMPULKAN', 'TERLAMBAT', 'REVISI')),
  nilai numeric(5,2) check (nilai >= 0 and nilai <= 100),
  catatan text,
  dikumpulkan_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists assignment_submissions_assignment_student_uidx
  on public.assignment_submissions (assignment_id, student_id);

create index if not exists assignment_submissions_teacher_class_idx
  on public.assignment_submissions (teacher_id, class_id);

create index if not exists assignment_submissions_student_idx
  on public.assignment_submissions (student_id);

drop trigger if exists set_assignment_submissions_updated_at on public.assignment_submissions;
create trigger set_assignment_submissions_updated_at
  before update on public.assignment_submissions
  for each row
  execute function public.handle_phase3_updated_at();

alter table public.assignment_submissions enable row level security;
grant select, insert, update, delete on public.assignment_submissions to authenticated;

drop policy if exists "Guru hanya dapat melihat pengumpulan tugas miliknya" on public.assignment_submissions;
create policy "Guru hanya dapat melihat pengumpulan tugas miliknya"
  on public.assignment_submissions
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat menyimpan pengumpulan tugas miliknya" on public.assignment_submissions;
create policy "Guru hanya dapat menyimpan pengumpulan tugas miliknya"
  on public.assignment_submissions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui pengumpulan tugas miliknya" on public.assignment_submissions;
create policy "Guru hanya dapat memperbarui pengumpulan tugas miliknya"
  on public.assignment_submissions
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat menghapus pengumpulan tugas miliknya" on public.assignment_submissions;
create policy "Guru hanya dapat menghapus pengumpulan tugas miliknya"
  on public.assignment_submissions
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);
