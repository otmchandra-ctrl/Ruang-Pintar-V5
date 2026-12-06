-- Ruang Pintar V5 — Fase 2: Materi Pembelajaran (learning_materials), Penilaian (assessments), & Entri Nilai Siswa (grade_entries)

create table if not exists public.learning_materials (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  judul text not null check (char_length(trim(judul)) >= 2),
  bab_topik text,
  tipe text not null default 'MODUL' check (tipe in ('MODUL', 'SLIDE', 'LKPD', 'VIDEO', 'TAUTAN')),
  tautan_url text,
  ringkasan text,
  status text not null default 'TERPUBLIKASI' check (status in ('DRAFT', 'TERPUBLIKASI')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists learning_materials_teacher_class_idx
  on public.learning_materials (teacher_id, class_id, created_at desc);

create or replace function public.handle_phase2_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_learning_materials_updated_at on public.learning_materials;
create trigger set_learning_materials_updated_at
  before update on public.learning_materials
  for each row
  execute function public.handle_phase2_updated_at();

alter table public.learning_materials enable row level security;
grant select, insert, update, delete on public.learning_materials to authenticated;

drop policy if exists "Guru hanya dapat melihat materi miliknya" on public.learning_materials;
create policy "Guru hanya dapat melihat materi miliknya"
  on public.learning_materials
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat materi miliknya" on public.learning_materials;
create policy "Guru hanya dapat membuat materi miliknya"
  on public.learning_materials
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui materi miliknya" on public.learning_materials;
create policy "Guru hanya dapat memperbarui materi miliknya"
  on public.learning_materials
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

drop policy if exists "Guru hanya dapat menghapus materi miliknya" on public.learning_materials;
create policy "Guru hanya dapat menghapus materi miliknya"
  on public.learning_materials
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- Tabel Penilaian (Assessments)
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  judul text not null check (char_length(trim(judul)) >= 2),
  kategori text not null default 'FORMATIF' check (kategori in ('FORMATIF', 'SUMATIF', 'TUGAS', 'PROYEK')),
  tanggal date not null default current_date,
  bobot integer not null default 1 check (bobot between 1 and 100),
  kkm integer not null default 75 check (kkm between 1 and 100),
  status text not null default 'AKTIF' check (status in ('DRAFT', 'AKTIF', 'SELESAI')),
  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists assessments_teacher_class_idx
  on public.assessments (teacher_id, class_id, tanggal desc);

drop trigger if exists set_assessments_updated_at on public.assessments;
create trigger set_assessments_updated_at
  before update on public.assessments
  for each row
  execute function public.handle_phase2_updated_at();

alter table public.assessments enable row level security;
grant select, insert, update, delete on public.assessments to authenticated;

drop policy if exists "Guru hanya dapat melihat penilaian miliknya" on public.assessments;
create policy "Guru hanya dapat melihat penilaian miliknya"
  on public.assessments
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat penilaian miliknya" on public.assessments;
create policy "Guru hanya dapat membuat penilaian miliknya"
  on public.assessments
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.classes c
      where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui penilaian miliknya" on public.assessments;
create policy "Guru hanya dapat memperbarui penilaian miliknya"
  on public.assessments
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

drop policy if exists "Guru hanya dapat menghapus penilaian miliknya" on public.assessments;
create policy "Guru hanya dapat menghapus penilaian miliknya"
  on public.assessments
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- Tabel Nilai Siswa (Grade Entries)
create table if not exists public.grade_entries (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  nilai numeric(5,2) check (nilai >= 0 and nilai <= 100),
  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists grade_entries_assessment_student_uidx
  on public.grade_entries (assessment_id, student_id);

create index if not exists grade_entries_teacher_class_idx
  on public.grade_entries (teacher_id, class_id);

create index if not exists grade_entries_student_idx
  on public.grade_entries (student_id);

drop trigger if exists set_grade_entries_updated_at on public.grade_entries;
create trigger set_grade_entries_updated_at
  before update on public.grade_entries
  for each row
  execute function public.handle_phase2_updated_at();

alter table public.grade_entries enable row level security;
grant select, insert, update, delete on public.grade_entries to authenticated;

drop policy if exists "Guru hanya dapat melihat nilai miliknya" on public.grade_entries;
create policy "Guru hanya dapat melihat nilai miliknya"
  on public.grade_entries
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat menyimpan nilai miliknya" on public.grade_entries;
create policy "Guru hanya dapat menyimpan nilai miliknya"
  on public.grade_entries
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui nilai miliknya" on public.grade_entries;
create policy "Guru hanya dapat memperbarui nilai miliknya"
  on public.grade_entries
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat menghapus nilai miliknya" on public.grade_entries;
create policy "Guru hanya dapat menghapus nilai miliknya"
  on public.grade_entries
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);
