-- Ruang Pintar V5 — Fase 3B: Bank Soal (cbt_question_bank), Paket Ujian (cbt_exams),
-- Soal Paket Ujian (cbt_exam_questions), Pengerjaan Siswa (cbt_attempts), serta RPC Portal Ujian Aman

create or replace function public.handle_cbt_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Bank Soal Guru
create table if not exists public.cbt_question_bank (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  mata_pelajaran text not null check (char_length(trim(mata_pelajaran)) >= 2),
  topik text,
  tipe text not null default 'PG' check (tipe in ('PG', 'BENAR_SALAH', 'ESAI')),
  tingkat_kesulitan text not null default 'SEDANG' check (tingkat_kesulitan in ('MUDAH', 'SEDANG', 'SULIT')),
  pertanyaan text not null check (char_length(trim(pertanyaan)) >= 3),
  opsi_json jsonb not null default '[]'::jsonb,
  kunci_jawaban text,
  poin integer not null default 10 check (poin between 1 and 100),
  pembahasan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cbt_question_bank_teacher_idx
  on public.cbt_question_bank (teacher_id, mata_pelajaran, created_at desc);

drop trigger if exists set_cbt_question_bank_updated_at on public.cbt_question_bank;
create trigger set_cbt_question_bank_updated_at
  before update on public.cbt_question_bank
  for each row
  execute function public.handle_cbt_updated_at();

alter table public.cbt_question_bank enable row level security;
grant select, insert, update, delete on public.cbt_question_bank to authenticated;

drop policy if exists "Guru hanya dapat melihat bank soal miliknya" on public.cbt_question_bank;
create policy "Guru hanya dapat melihat bank soal miliknya"
  on public.cbt_question_bank
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat bank soal miliknya" on public.cbt_question_bank;
create policy "Guru hanya dapat membuat bank soal miliknya"
  on public.cbt_question_bank
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and (
      class_id is null
      or exists (
        select 1 from public.classes c
        where c.id = class_id and c.teacher_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Guru hanya dapat memperbarui bank soal miliknya" on public.cbt_question_bank;
create policy "Guru hanya dapat memperbarui bank soal miliknya"
  on public.cbt_question_bank
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and (
      class_id is null
      or exists (
        select 1 from public.classes c
        where c.id = class_id and c.teacher_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Guru hanya dapat menghapus bank soal miliknya" on public.cbt_question_bank;
create policy "Guru hanya dapat menghapus bank soal miliknya"
  on public.cbt_question_bank
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- 2. Paket Ujian CBT
create table if not exists public.cbt_exams (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  linked_assessment_id uuid references public.assessments(id) on delete set null,
  kode_ujian text not null unique check (char_length(trim(kode_ujian)) >= 4),
  token_akses text not null check (char_length(trim(token_akses)) >= 4),
  judul text not null check (char_length(trim(judul)) >= 2),
  deskripsi text,
  durasi_menit integer not null default 60 check (durasi_menit between 5 and 300),
  tanggal_mulai date not null default current_date,
  jam_mulai text not null default '07:00' check (jam_mulai ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  tanggal_selesai date not null default current_date,
  jam_selesai text not null default '23:59' check (jam_selesai ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  acak_soal boolean not null default true,
  acak_opsi boolean not null default true,
  tampilkan_skor boolean not null default true,
  kkm integer not null default 75 check (kkm between 1 and 100),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'AKTIF', 'SELESAI')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cbt_exams_teacher_class_idx
  on public.cbt_exams (teacher_id, class_id, tanggal_mulai desc);

create index if not exists cbt_exams_linked_assessment_idx
  on public.cbt_exams (linked_assessment_id);

drop trigger if exists set_cbt_exams_updated_at on public.cbt_exams;
create trigger set_cbt_exams_updated_at
  before update on public.cbt_exams
  for each row
  execute function public.handle_cbt_updated_at();

alter table public.cbt_exams enable row level security;
grant select, insert, update, delete on public.cbt_exams to authenticated;

drop policy if exists "Guru hanya dapat melihat paket ujian miliknya" on public.cbt_exams;
create policy "Guru hanya dapat melihat paket ujian miliknya"
  on public.cbt_exams
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat paket ujian miliknya" on public.cbt_exams;
create policy "Guru hanya dapat membuat paket ujian miliknya"
  on public.cbt_exams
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

drop policy if exists "Guru hanya dapat memperbarui paket ujian miliknya" on public.cbt_exams;
create policy "Guru hanya dapat memperbarui paket ujian miliknya"
  on public.cbt_exams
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

drop policy if exists "Guru hanya dapat menghapus paket ujian miliknya" on public.cbt_exams;
create policy "Guru hanya dapat menghapus paket ujian miliknya"
  on public.cbt_exams
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- 3. Daftar Butir Soal pada Paket Ujian
create table if not exists public.cbt_exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.cbt_exams(id) on delete cascade,
  question_id uuid references public.cbt_question_bank(id) on delete set null,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  urutan integer not null default 1 check (urutan >= 1),
  tipe text not null check (tipe in ('PG', 'BENAR_SALAH', 'ESAI')),
  pertanyaan text not null check (char_length(trim(pertanyaan)) >= 3),
  opsi_json jsonb not null default '[]'::jsonb,
  kunci_jawaban text,
  poin integer not null default 10 check (poin between 1 and 100),
  created_at timestamptz not null default now()
);

create index if not exists cbt_exam_questions_exam_idx
  on public.cbt_exam_questions (exam_id, urutan asc);

alter table public.cbt_exam_questions enable row level security;
grant select, insert, update, delete on public.cbt_exam_questions to authenticated;

drop policy if exists "Guru hanya dapat melihat soal paket miliknya" on public.cbt_exam_questions;
create policy "Guru hanya dapat melihat soal paket miliknya"
  on public.cbt_exam_questions
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat soal paket miliknya" on public.cbt_exam_questions;
create policy "Guru hanya dapat membuat soal paket miliknya"
  on public.cbt_exam_questions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.cbt_exams e
      where e.id = exam_id and e.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui soal paket miliknya" on public.cbt_exam_questions;
create policy "Guru hanya dapat memperbarui soal paket miliknya"
  on public.cbt_exam_questions
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.cbt_exams e
      where e.id = exam_id and e.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat menghapus soal paket miliknya" on public.cbt_exam_questions;
create policy "Guru hanya dapat menghapus soal paket miliknya"
  on public.cbt_exam_questions
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- 4. Hasil & Pengawasan Pengerjaan Siswa
create table if not exists public.cbt_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.cbt_exams(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'BERLANGSUNG' check (status in ('BERLANGSUNG', 'SELESAI', 'PERLU_KOREKSI')),
  jawaban_json jsonb not null default '{}'::jsonb,
  skor_esai_json jsonb not null default '{}'::jsonb,
  skor_otomatis numeric(5,2) not null default 0 check (skor_otomatis between 0 and 100),
  skor_akhir numeric(5,2) check (skor_akhir between 0 and 100),
  jumlah_benar integer not null default 0 check (jumlah_benar >= 0),
  jumlah_soal integer not null default 0 check (jumlah_soal >= 0),
  tab_switch_count integer not null default 0 check (tab_switch_count >= 0),
  durasi_detik integer not null default 0 check (durasi_detik >= 0),
  mulai_at timestamptz not null default now(),
  selesai_at timestamptz,
  catatan_guru text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists cbt_attempts_exam_student_uidx
  on public.cbt_attempts (exam_id, student_id);

create index if not exists cbt_attempts_teacher_exam_idx
  on public.cbt_attempts (teacher_id, exam_id);

drop trigger if exists set_cbt_attempts_updated_at on public.cbt_attempts;
create trigger set_cbt_attempts_updated_at
  before update on public.cbt_attempts
  for each row
  execute function public.handle_cbt_updated_at();

alter table public.cbt_attempts enable row level security;
grant select, insert, update, delete on public.cbt_attempts to authenticated;

drop policy if exists "Guru hanya dapat melihat pengerjaan ujian miliknya" on public.cbt_attempts;
create policy "Guru hanya dapat melihat pengerjaan ujian miliknya"
  on public.cbt_attempts
  for select
  to authenticated
  using ((select auth.uid()) = teacher_id);

drop policy if exists "Guru hanya dapat membuat pengerjaan ujian miliknya" on public.cbt_attempts;
create policy "Guru hanya dapat membuat pengerjaan ujian miliknya"
  on public.cbt_attempts
  for insert
  to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.cbt_exams e
      where e.id = exam_id and e.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat memperbarui pengerjaan ujian miliknya" on public.cbt_attempts;
create policy "Guru hanya dapat memperbarui pengerjaan ujian miliknya"
  on public.cbt_attempts
  for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check (
    (select auth.uid()) = teacher_id
    and exists (
      select 1 from public.cbt_exams e
      where e.id = exam_id and e.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Guru hanya dapat menghapus pengerjaan ujian miliknya" on public.cbt_attempts;
create policy "Guru hanya dapat menghapus pengerjaan ujian miliknya"
  on public.cbt_attempts
  for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- 5. RPC Aman Portal Ujian Siswa (tanpa membuka kunci jawaban atau tabel internal ke anon)
create or replace function public.get_cbt_exam_portal_info(p_kode_ujian text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exam record;
  v_question_count integer := 0;
begin
  select
    e.id,
    e.kode_ujian,
    e.judul,
    e.deskripsi,
    e.durasi_menit,
    e.tanggal_mulai,
    e.jam_mulai,
    e.tanggal_selesai,
    e.jam_selesai,
    e.acak_soal,
    e.acak_opsi,
    e.tampilkan_skor,
    e.kkm,
    e.status,
    c.nama_kelas,
    c.mata_pelajaran,
    c.tingkat
  into v_exam
  from public.cbt_exams e
  join public.classes c on c.id = e.class_id
  where upper(trim(e.kode_ujian)) = upper(trim(coalesce(p_kode_ujian, '')))
  limit 1;

  if not found then
    return jsonb_build_object('found', false);
  end if;

  select count(*)::integer into v_question_count
  from public.cbt_exam_questions q
  where q.exam_id = v_exam.id;

  return jsonb_build_object(
    'found', true,
    'id', v_exam.id,
    'kode_ujian', v_exam.kode_ujian,
    'judul', v_exam.judul,
    'deskripsi', v_exam.deskripsi,
    'nama_kelas', v_exam.nama_kelas,
    'mata_pelajaran', v_exam.mata_pelajaran,
    'tingkat', v_exam.tingkat,
    'durasi_menit', v_exam.durasi_menit,
    'tanggal_mulai', v_exam.tanggal_mulai,
    'jam_mulai', v_exam.jam_mulai,
    'tanggal_selesai', v_exam.tanggal_selesai,
    'jam_selesai', v_exam.jam_selesai,
    'acak_soal', v_exam.acak_soal,
    'acak_opsi', v_exam.acak_opsi,
    'tampilkan_skor', v_exam.tampilkan_skor,
    'kkm', v_exam.kkm,
    'status', v_exam.status,
    'jumlah_soal', v_question_count
  );
end;
$$;

grant execute on function public.get_cbt_exam_portal_info(text) to anon, authenticated;

create or replace function public.start_cbt_exam_session(
  p_kode_ujian text,
  p_token text,
  p_student_query text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exam record;
  v_student record;
  v_attempt record;
  v_query text := trim(coalesce(p_student_query, ''));
  v_match_count integer := 0;
  v_now_wib timestamp;
  v_start_wib timestamp;
  v_end_wib timestamp;
  v_question_count integer := 0;
  v_remaining_seconds integer := 0;
  v_window_remaining integer := 0;
  v_questions jsonb := '[]'::jsonb;
begin
  select e.*, c.nama_kelas, c.mata_pelajaran
  into v_exam
  from public.cbt_exams e
  join public.classes c on c.id = e.class_id
  where upper(trim(e.kode_ujian)) = upper(trim(coalesce(p_kode_ujian, '')))
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Kode ujian tidak ditemukan.');
  end if;

  if v_exam.status = 'DRAFT' then
    return jsonb_build_object('ok', false, 'error', 'Ujian ini masih berstatus draf dan belum dibuka oleh guru.');
  end if;

  if v_exam.status = 'SELESAI' then
    return jsonb_build_object('ok', false, 'error', 'Ujian ini sudah ditutup oleh guru.');
  end if;

  if upper(trim(v_exam.token_akses)) <> upper(trim(coalesce(p_token, ''))) then
    return jsonb_build_object('ok', false, 'error', 'Token akses ujian tidak sesuai.');
  end if;

  v_now_wib := (now() at time zone 'Asia/Jakarta');
  v_start_wib := (v_exam.tanggal_mulai::text || ' ' || v_exam.jam_mulai || ':00')::timestamp;
  v_end_wib := (v_exam.tanggal_selesai::text || ' ' || v_exam.jam_selesai || ':59')::timestamp;

  if v_now_wib < v_start_wib then
    return jsonb_build_object(
      'ok', false,
      'error',
      'Ujian belum dimulai. Jadwal buka: ' || to_char(v_start_wib, 'DD/MM/YYYY HH24:MI') || ' WIB.'
    );
  end if;

  if v_now_wib > v_end_wib then
    return jsonb_build_object(
      'ok', false,
      'error',
      'Waktu ujian sudah berakhir pada ' || to_char(v_end_wib, 'DD/MM/YYYY HH24:MI') || ' WIB.'
    );
  end if;

  if char_length(v_query) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Masukkan Nama Lengkap atau NISN Anda terlebih dahulu.');
  end if;

  select count(*)::integer into v_match_count
  from public.students s
  where s.class_id = v_exam.class_id
    and (
      (trim(coalesce(s.nisn, '')) <> '' and trim(s.nisn) = v_query)
      or lower(trim(s.nama_lengkap)) = lower(v_query)
    );

  if v_match_count = 1 then
    select s.id, s.nama_lengkap, s.nisn into v_student
    from public.students s
    where s.class_id = v_exam.class_id
      and (
        (trim(coalesce(s.nisn, '')) <> '' and trim(s.nisn) = v_query)
        or lower(trim(s.nama_lengkap)) = lower(v_query)
      )
    limit 1;
  elsif v_match_count = 0 and char_length(v_query) >= 4 then
    select count(*)::integer into v_match_count
    from public.students s
    where s.class_id = v_exam.class_id
      and lower(s.nama_lengkap) like '%' || lower(v_query) || '%';

    if v_match_count = 1 then
      select s.id, s.nama_lengkap, s.nisn into v_student
      from public.students s
      where s.class_id = v_exam.class_id
        and lower(s.nama_lengkap) like '%' || lower(v_query) || '%'
      limit 1;
    elsif v_match_count > 1 then
      return jsonb_build_object(
        'ok', false,
        'error',
        'Ditemukan beberapa siswa dengan nama mirip. Ketik Nama Lengkap persis atau NISN Anda.'
      );
    else
      return jsonb_build_object('ok', false, 'error', 'Nama atau NISN Anda tidak terdaftar di kelas ujian ini.');
    end if;
  elsif v_match_count > 1 then
    return jsonb_build_object(
      'ok', false,
      'error',
      'Nama ditemukan lebih dari satu. Silakan masukkan NISN Anda.'
    );
  else
    return jsonb_build_object('ok', false, 'error', 'Nama atau NISN Anda tidak terdaftar di kelas ujian ini.');
  end if;

  select count(*)::integer into v_question_count
  from public.cbt_exam_questions q
  where q.exam_id = v_exam.id;

  if v_question_count = 0 then
    return jsonb_build_object('ok', false, 'error', 'Paket ujian belum memiliki butir soal.');
  end if;

  select * into v_attempt
  from public.cbt_attempts a
  where a.exam_id = v_exam.id and a.student_id = v_student.id
  limit 1;

  if found then
    if v_attempt.status in ('SELESAI', 'PERLU_KOREKSI') then
      return jsonb_build_object(
        'ok', false,
        'error',
        'Anda sudah menyelesaikan ujian ini sebelumnya. Hubungi guru jika perlu mengulang.'
      );
    end if;
  else
    insert into public.cbt_attempts (
      exam_id,
      class_id,
      student_id,
      teacher_id,
      status,
      jumlah_soal
    )
    values (
      v_exam.id,
      v_exam.class_id,
      v_student.id,
      v_exam.teacher_id,
      'BERLANGSUNG',
      v_question_count
    )
    returning * into v_attempt;
  end if;

  v_remaining_seconds := greatest(
    0,
    (v_exam.durasi_menit * 60) - extract(epoch from (now() - v_attempt.mulai_at))::integer
  );
  v_window_remaining := greatest(
    0,
    extract(epoch from (v_end_wib - v_now_wib))::integer
  );
  v_remaining_seconds := least(v_remaining_seconds, v_window_remaining);

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'urutan', q.urutan,
        'tipe', q.tipe,
        'pertanyaan', q.pertanyaan,
        'opsi_json', q.opsi_json,
        'poin', q.poin
      )
      order by q.urutan asc
    ),
    '[]'::jsonb
  )
  into v_questions
  from public.cbt_exam_questions q
  where q.exam_id = v_exam.id;

  return jsonb_build_object(
    'ok', true,
    'attempt_id', v_attempt.id,
    'student_id', v_student.id,
    'student_name', v_student.nama_lengkap,
    'student_nisn', v_student.nisn,
    'remaining_seconds', v_remaining_seconds,
    'saved_answers', coalesce(v_attempt.jawaban_json, '{}'::jsonb),
    'tab_switch_count', coalesce(v_attempt.tab_switch_count, 0),
    'exam', jsonb_build_object(
      'id', v_exam.id,
      'kode_ujian', v_exam.kode_ujian,
      'judul', v_exam.judul,
      'deskripsi', v_exam.deskripsi,
      'nama_kelas', v_exam.nama_kelas,
      'mata_pelajaran', v_exam.mata_pelajaran,
      'durasi_menit', v_exam.durasi_menit,
      'acak_soal', v_exam.acak_soal,
      'acak_opsi', v_exam.acak_opsi,
      'tampilkan_skor', v_exam.tampilkan_skor,
      'kkm', v_exam.kkm
    ),
    'questions', v_questions
  );
end;
$$;

grant execute on function public.start_cbt_exam_session(text, text, text) to anon, authenticated;

create or replace function public.submit_cbt_exam_attempt(
  p_attempt_id uuid,
  p_kode_ujian text,
  p_token text,
  p_answers jsonb,
  p_tab_switch_count integer default 0,
  p_durasi_detik integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt record;
  v_exam record;
  v_q record;
  v_total_poin integer := 0;
  v_earned_poin integer := 0;
  v_correct_count integer := 0;
  v_question_count integer := 0;
  v_has_essay boolean := false;
  v_student_answer text;
  v_skor_otomatis numeric(5,2) := 0;
  v_skor_akhir numeric(5,2);
  v_final_status text;
  v_safe_answers jsonb := coalesce(p_answers, '{}'::jsonb);
begin
  select a.* into v_attempt
  from public.cbt_attempts a
  where a.id = p_attempt_id
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Sesi pengerjaan ujian tidak ditemukan.');
  end if;

  select e.* into v_exam
  from public.cbt_exams e
  where e.id = v_attempt.exam_id
    and upper(trim(e.kode_ujian)) = upper(trim(coalesce(p_kode_ujian, '')))
    and upper(trim(e.token_akses)) = upper(trim(coalesce(p_token, '')))
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Token atau kode ujian tidak valid.');
  end if;

  if v_attempt.status <> 'BERLANGSUNG' then
    return jsonb_build_object('ok', false, 'error', 'Jawaban ujian sudah pernah dikirim sebelumnya.');
  end if;

  for v_q in
    select id, tipe, kunci_jawaban, poin
    from public.cbt_exam_questions
    where exam_id = v_exam.id
  loop
    v_question_count := v_question_count + 1;
    v_total_poin := v_total_poin + greatest(1, coalesce(v_q.poin, 10));

    if v_q.tipe = 'ESAI' then
      v_has_essay := true;
    else
      v_student_answer := upper(trim(coalesce(v_safe_answers ->> v_q.id::text, '')));
      if v_student_answer <> '' and v_student_answer = upper(trim(coalesce(v_q.kunci_jawaban, ''))) then
        v_earned_poin := v_earned_poin + greatest(1, coalesce(v_q.poin, 10));
        v_correct_count := v_correct_count + 1;
      end if;
    end if;
  end loop;

  if v_total_poin > 0 then
    v_skor_otomatis := round((v_earned_poin::numeric / v_total_poin::numeric) * 100, 2);
  else
    v_skor_otomatis := 0;
  end if;

  v_final_status := case when v_has_essay then 'PERLU_KOREKSI' else 'SELESAI' end;
  v_skor_akhir := case when v_has_essay then null else v_skor_otomatis end;

  update public.cbt_attempts
  set
    status = v_final_status,
    jawaban_json = v_safe_answers,
    skor_otomatis = v_skor_otomatis,
    skor_akhir = v_skor_akhir,
    jumlah_benar = v_correct_count,
    jumlah_soal = v_question_count,
    tab_switch_count = greatest(v_attempt.tab_switch_count, greatest(0, coalesce(p_tab_switch_count, 0))),
    durasi_detik = greatest(0, coalesce(p_durasi_detik, 0)),
    selesai_at = now()
  where id = v_attempt.id;

  if not v_has_essay and v_exam.linked_assessment_id is not null then
    insert into public.grade_entries (
      assessment_id,
      class_id,
      student_id,
      teacher_id,
      nilai,
      catatan
    )
    values (
      v_exam.linked_assessment_id,
      v_exam.class_id,
      v_attempt.student_id,
      v_exam.teacher_id,
      v_skor_akhir,
      'Nilai otomatis CBT (' || v_exam.kode_ujian || ')'
    )
    on conflict (assessment_id, student_id)
    do update set
      nilai = excluded.nilai,
      catatan = excluded.catatan;
  end if;

  return jsonb_build_object(
    'ok', true,
    'status', v_final_status,
    'tampilkan_skor', v_exam.tampilkan_skor,
    'skor_akhir', case when v_exam.tampilkan_skor then v_skor_akhir else null end,
    'skor_otomatis', case when v_exam.tampilkan_skor then v_skor_otomatis else null end,
    'jumlah_benar', case when v_exam.tampilkan_skor then v_correct_count else null end,
    'jumlah_soal', v_question_count,
    'has_essay', v_has_essay,
    'kkm', v_exam.kkm
  );
end;
$$;

grant execute on function public.submit_cbt_exam_attempt(uuid, text, text, jsonb, integer, integer) to anon, authenticated;
