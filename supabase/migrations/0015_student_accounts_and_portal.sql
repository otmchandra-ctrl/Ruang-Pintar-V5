-- Ruang Pintar V5 — Akun Login Siswa (Dikelola & Reset Sandi oleh Guru) + Portal Dashboard Siswa
-- Memastikan kredensial dan sesi siswa tidak pernah terbaca langsung dari REST API anon/authenticated.

create extension if not exists pgcrypto;

-- 1. Tabel Kredensial Login Siswa
create table if not exists public.student_credentials (
  student_id uuid primary key references public.students(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  kode_siswa text not null check (char_length(trim(kode_siswa)) >= 4),
  pin_hash text not null,
  is_active boolean not null default true,
  password_updated_at timestamptz not null default now(),
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists student_credentials_kode_uidx
  on public.student_credentials (upper(kode_siswa));

create index if not exists student_credentials_class_idx
  on public.student_credentials (class_id);

create index if not exists student_credentials_teacher_idx
  on public.student_credentials (teacher_id);

alter table public.student_credentials enable row level security;
revoke all on public.student_credentials from public, anon, authenticated;

-- 2. Tabel Sesi Portal Siswa (menyimpan SHA-256 hash dari cookie HttpOnly)
create table if not exists public.student_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists student_sessions_student_idx
  on public.student_sessions (student_id);

create index if not exists student_sessions_expires_idx
  on public.student_sessions (expires_at);

alter table public.student_sessions enable row level security;
revoke all on public.student_sessions from public, anon, authenticated;

-- 3. Helper internal pembuat Kode Siswa unik (S-XXXXXX)
create or replace function public.generate_unique_student_code()
returns text
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_i integer;
  v_try integer := 0;
begin
  loop
    v_try := v_try + 1;
    v_code := 'S-';
    for v_i in 1..6 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::integer, 1);
    end loop;

    if not exists (
      select 1 from public.student_credentials sc where upper(sc.kode_siswa) = upper(v_code)
    ) then
      return v_code;
    end if;

    if v_try >= 25 then
      return 'S-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    end if;
  end loop;
end;
$$;

revoke all on function public.generate_unique_student_code() from public, anon, authenticated;

-- 4. RPC Guru: Ambil status akun siswa per kelas (tanpa pernah mengirim hash)
create or replace function public.teacher_get_class_student_accounts(p_class_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_rows jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi guru tidak valid.');
  end if;

  if not exists (
    select 1 from public.classes c where c.id = p_class_id and c.teacher_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan atau bukan milik Anda.');
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'student_id', sc.student_id,
        'kode_siswa', sc.kode_siswa,
        'is_active', sc.is_active,
        'password_updated_at', sc.password_updated_at,
        'last_login_at', sc.last_login_at
      )
      order by sc.created_at asc
    ),
    '[]'::jsonb
  )
  into v_rows
  from public.student_credentials sc
  where sc.class_id = p_class_id
    and sc.teacher_id = v_uid;

  return jsonb_build_object('ok', true, 'accounts', v_rows);
end;
$$;

revoke all on function public.teacher_get_class_student_accounts(uuid) from public, anon;
grant execute on function public.teacher_get_class_student_accounts(uuid) to authenticated;

-- 5. RPC Guru: Buat / Reset kata sandi siswa & cabut sesi login lamanya
create or replace function public.teacher_set_student_password(
  p_student_id uuid,
  p_new_password text
)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_student record;
  v_clean_password text := trim(coalesce(p_new_password, ''));
  v_kode_siswa text;
  v_hash text;
  v_updated_at timestamptz := now();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi guru tidak valid.');
  end if;

  if char_length(v_clean_password) < 6 or char_length(v_clean_password) > 64 then
    return jsonb_build_object('ok', false, 'error', 'Kata sandi siswa harus 6 sampai 64 karakter.');
  end if;

  select s.id, s.class_id, s.teacher_id, s.nama_lengkap
  into v_student
  from public.students s
  where s.id = p_student_id
    and s.teacher_id = v_uid
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Data siswa tidak ditemukan atau bukan milik Anda.');
  end if;

  v_hash := crypt(v_clean_password, gen_salt('bf', 10));

  select sc.kode_siswa into v_kode_siswa
  from public.student_credentials sc
  where sc.student_id = v_student.id
  limit 1;

  if v_kode_siswa is null then
    v_kode_siswa := public.generate_unique_student_code();
    insert into public.student_credentials (
      student_id,
      teacher_id,
      class_id,
      kode_siswa,
      pin_hash,
      is_active,
      password_updated_at
    )
    values (
      v_student.id,
      v_uid,
      v_student.class_id,
      v_kode_siswa,
      v_hash,
      true,
      v_updated_at
    );
  else
    update public.student_credentials
    set
      pin_hash = v_hash,
      is_active = true,
      password_updated_at = v_updated_at
    where student_id = v_student.id
      and teacher_id = v_uid;
  end if;

  delete from public.student_sessions
  where student_id = v_student.id;

  return jsonb_build_object(
    'ok', true,
    'student_id', v_student.id,
    'kode_siswa', v_kode_siswa,
    'is_active', true,
    'password_updated_at', v_updated_at
  );
end;
$$;

revoke all on function public.teacher_set_student_password(uuid, text) from public, anon;
grant execute on function public.teacher_set_student_password(uuid, text) to authenticated;

-- 6. RPC Guru: Buat akun massal untuk siswa di kelas yang belum punya akun
create or replace function public.teacher_bulk_generate_student_accounts(
  p_class_id uuid,
  p_entries jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_item jsonb;
  v_student_id uuid;
  v_password text;
  v_kode text;
  v_created jsonb := '[]'::jsonb;
  v_now timestamptz := now();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi guru tidak valid.');
  end if;

  if not exists (
    select 1 from public.classes c where c.id = p_class_id and c.teacher_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan atau bukan milik Anda.');
  end if;

  if jsonb_typeof(coalesce(p_entries, '[]'::jsonb)) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'Format daftar akun tidak valid.');
  end if;

  for v_item in select * from jsonb_array_elements(p_entries) loop
    begin
      v_student_id := (v_item ->> 'student_id')::uuid;
    exception when others then
      continue;
    end;

    v_password := trim(coalesce(v_item ->> 'password', ''));
    if char_length(v_password) < 6 or char_length(v_password) > 64 then
      continue;
    end if;

    if not exists (
      select 1 from public.students s
      where s.id = v_student_id
        and s.class_id = p_class_id
        and s.teacher_id = v_uid
    ) then
      continue;
    end if;

    if exists (
      select 1 from public.student_credentials sc where sc.student_id = v_student_id
    ) then
      continue;
    end if;

    v_kode := public.generate_unique_student_code();

    insert into public.student_credentials (
      student_id,
      teacher_id,
      class_id,
      kode_siswa,
      pin_hash,
      is_active,
      password_updated_at
    )
    values (
      v_student_id,
      v_uid,
      p_class_id,
      v_kode,
      crypt(v_password, gen_salt('bf', 10)),
      true,
      v_now
    );

    v_created := v_created || jsonb_build_array(
      jsonb_build_object(
        'student_id', v_student_id,
        'kode_siswa', v_kode,
        'is_active', true,
        'password_updated_at', v_now
      )
    );
  end loop;

  return jsonb_build_object('ok', true, 'created', v_created);
end;
$$;

revoke all on function public.teacher_bulk_generate_student_accounts(uuid, jsonb) from public, anon;
grant execute on function public.teacher_bulk_generate_student_accounts(uuid, jsonb) to authenticated;

-- 7. RPC Guru: Aktifkan / nonaktifkan akses login siswa
create or replace function public.teacher_toggle_student_account(
  p_student_id uuid,
  p_is_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_updated_student uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Sesi guru tidak valid.');
  end if;

  update public.student_credentials
  set is_active = coalesce(p_is_active, true)
  where student_id = p_student_id
    and teacher_id = v_uid
  returning student_id into v_updated_student;

  if v_updated_student is null then
    return jsonb_build_object('ok', false, 'error', 'Akun siswa belum diaktifkan.');
  end if;

  if not coalesce(p_is_active, true) then
    delete from public.student_sessions
    where student_id = p_student_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'student_id', p_student_id,
    'is_active', coalesce(p_is_active, true)
  );
end;
$$;

revoke all on function public.teacher_toggle_student_account(uuid, boolean) from public, anon;
grant execute on function public.teacher_toggle_student_account(uuid, boolean) to authenticated;

-- 8. RPC Portal Siswa: Login dengan Kode Siswa atau NISN + Kata Sandi
create or replace function public.student_login_portal(
  p_identifier text,
  p_password text,
  p_class_code text default null,
  p_session_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_identifier text := trim(coalesce(p_identifier, ''));
  v_password text := coalesce(p_password, '');
  v_class_code text := upper(trim(coalesce(p_class_code, '')));
  v_session_token text := trim(coalesce(p_session_token, ''));
  v_cred record;
  v_match_count integer := 0;
  v_token_hash text;
begin
  if char_length(v_identifier) < 2 or char_length(v_password) < 1 then
    return jsonb_build_object('ok', false, 'error', 'Masukkan Kode Siswa atau NISN serta kata sandi Anda.');
  end if;

  if char_length(v_session_token) < 32 then
    return jsonb_build_object('ok', false, 'error', 'Token sesi tidak valid.');
  end if;

  -- Prioritas 1: Pencarian eksak lewat Kode Siswa unik (misal: S-4K8M2P)
  select
    sc.student_id,
    sc.kode_siswa,
    sc.pin_hash,
    sc.is_active,
    s.nama_lengkap
  into v_cred
  from public.student_credentials sc
  join public.students s on s.id = sc.student_id
  join public.classes c on c.id = sc.class_id
  where upper(sc.kode_siswa) = upper(v_identifier)
    and (v_class_code = '' or upper(coalesce(c.join_code, '')) = v_class_code)
  limit 1;

  if not found then
    -- Prioritas 2: Pencarian lewat NISN (verifikasi kecocokan sandi agar tidak membocorkan jumlah NISN)
    select count(*)::integer into v_match_count
    from public.student_credentials sc
    join public.students s on s.id = sc.student_id
    join public.classes c on c.id = sc.class_id
    where nullif(trim(coalesce(s.nisn, '')), '') = v_identifier
      and (v_class_code = '' or upper(coalesce(c.join_code, '')) = v_class_code)
      and sc.pin_hash = crypt(v_password, sc.pin_hash);

    if v_match_count > 1 then
      return jsonb_build_object(
        'ok', false,
        'code', 'AMBIGUOUS_NISN',
        'error', 'NISN Anda terdaftar di lebih dari satu kelas. Gunakan Kode Siswa dari guru atau isi Kode Kelas.'
      );
    end if;

    if v_match_count = 0 then
      return jsonb_build_object('ok', false, 'error', 'Kode siswa/NISN atau kata sandi tidak sesuai.');
    end if;

    select
      sc.student_id,
      sc.kode_siswa,
      sc.pin_hash,
      sc.is_active,
      s.nama_lengkap
    into v_cred
    from public.student_credentials sc
    join public.students s on s.id = sc.student_id
    join public.classes c on c.id = sc.class_id
    where nullif(trim(coalesce(s.nisn, '')), '') = v_identifier
      and (v_class_code = '' or upper(coalesce(c.join_code, '')) = v_class_code)
      and sc.pin_hash = crypt(v_password, sc.pin_hash)
    limit 1;
  else
    if v_cred.pin_hash <> crypt(v_password, v_cred.pin_hash) then
      return jsonb_build_object('ok', false, 'error', 'Kode siswa/NISN atau kata sandi tidak sesuai.');
    end if;
  end if;

  if not v_cred.is_active then
    return jsonb_build_object(
      'ok', false,
      'error', 'Akun siswa ini sedang dinonaktifkan oleh guru. Hubungi guru kelas Anda.'
    );
  end if;

  v_token_hash := encode(digest(v_session_token, 'sha256'), 'hex');

  delete from public.student_sessions
  where student_id = v_cred.student_id
    and expires_at <= now();

  insert into public.student_sessions (student_id, token_hash, expires_at)
  values (v_cred.student_id, v_token_hash, now() + interval '14 days');

  update public.student_credentials
  set last_login_at = now()
  where student_id = v_cred.student_id;

  return jsonb_build_object(
    'ok', true,
    'student_id', v_cred.student_id,
    'kode_siswa', v_cred.kode_siswa,
    'nama_lengkap', v_cred.nama_lengkap
  );
end;
$$;

revoke all on function public.student_login_portal(text, text, text, text) from public;
grant execute on function public.student_login_portal(text, text, text, text) to anon, authenticated;

-- 9. RPC Portal Siswa: Ambil data Dashboard Siswa (profil, kelas, persentase & riwayat presensi, jadwal, CBT aktif)
create or replace function public.student_get_portal_dashboard(p_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_token text := trim(coalesce(p_session_token, ''));
  v_token_hash text;
  v_ctx record;
  v_attendance jsonb := '[]'::jsonb;
  v_schedules jsonb := '[]'::jsonb;
  v_exams jsonb := '[]'::jsonb;
begin
  if char_length(v_token) < 32 then
    return jsonb_build_object('ok', false);
  end if;

  v_token_hash := encode(digest(v_token, 'sha256'), 'hex');

  select
    ss.id as session_row_id,
    s.id as student_id,
    s.nama_lengkap,
    s.nisn,
    s.jenis_kelamin,
    sc.kode_siswa,
    sc.last_login_at,
    c.id as class_id,
    c.nama_kelas,
    c.mata_pelajaran,
    c.tingkat,
    c.tahun_ajaran,
    c.join_code,
    t.nama_lengkap as teacher_name,
    sch.nama as school_name,
    sch.jenjang as school_jenjang
  into v_ctx
  from public.student_sessions ss
  join public.student_credentials sc on sc.student_id = ss.student_id
  join public.students s on s.id = sc.student_id
  join public.classes c on c.id = s.class_id
  left join public.profiles t on t.id = c.teacher_id
  left join public.schools sch on sch.id = coalesce(c.school_id, t.school_id)
  where ss.token_hash = v_token_hash
    and ss.expires_at > now()
    and sc.is_active = true
  limit 1;

  if not found then
    return jsonb_build_object('ok', false);
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'record_id', ar.id,
        'session_id', ts.id,
        'tanggal', ts.tanggal,
        'jam_mulai', ts.jam_mulai,
        'jam_selesai', ts.jam_selesai,
        'topik_jurnal', ts.topik_jurnal,
        'session_status', ts.status,
        'status', ar.status,
        'catatan', ar.catatan
      )
      order by ts.tanggal desc, ts.jam_mulai desc, ar.created_at desc
    ),
    '[]'::jsonb
  )
  into v_attendance
  from public.attendance_records ar
  join public.teaching_sessions ts on ts.id = ar.session_id
  where ar.student_id = v_ctx.student_id
    and ar.class_id = v_ctx.class_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', schd.id,
        'hari', schd.hari,
        'jam_ke_mulai', schd.jam_ke_mulai,
        'jam_ke_selesai', schd.jam_ke_selesai,
        'jam_mulai', schd.jam_mulai,
        'jam_selesai', schd.jam_selesai,
        'ruang', schd.ruang
      )
      order by schd.hari asc, schd.jam_mulai asc
    ),
    '[]'::jsonb
  )
  into v_schedules
  from public.teaching_schedules schd
  where schd.class_id = v_ctx.class_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', ex.id,
        'kode_ujian', ex.kode_ujian,
        'judul', ex.judul,
        'durasi_menit', ex.durasi_menit,
        'tanggal_mulai', ex.tanggal_mulai,
        'jam_mulai', ex.jam_mulai,
        'tanggal_selesai', ex.tanggal_selesai,
        'jam_selesai', ex.jam_selesai,
        'status', ex.status
      )
      order by ex.tanggal_mulai desc, ex.jam_mulai desc
    ),
    '[]'::jsonb
  )
  into v_exams
  from public.cbt_exams ex
  where ex.class_id = v_ctx.class_id
    and ex.status = 'AKTIF';

  return jsonb_build_object(
    'ok', true,
    'student', jsonb_build_object(
      'id', v_ctx.student_id,
      'nama_lengkap', v_ctx.nama_lengkap,
      'nisn', v_ctx.nisn,
      'jenis_kelamin', v_ctx.jenis_kelamin,
      'kode_siswa', v_ctx.kode_siswa
    ),
    'classInfo', jsonb_build_object(
      'id', v_ctx.class_id,
      'nama_kelas', v_ctx.nama_kelas,
      'mata_pelajaran', v_ctx.mata_pelajaran,
      'tingkat', v_ctx.tingkat,
      'tahun_ajaran', v_ctx.tahun_ajaran,
      'join_code', v_ctx.join_code,
      'teacher_name', v_ctx.teacher_name,
      'school_name', v_ctx.school_name,
      'school_jenjang', v_ctx.school_jenjang
    ),
    'attendanceRecords', v_attendance,
    'schedules', v_schedules,
    'activeExams', v_exams
  );
end;
$$;

revoke all on function public.student_get_portal_dashboard(text) from public;
grant execute on function public.student_get_portal_dashboard(text) to anon, authenticated;

-- 10. RPC Portal Siswa: Logout dan cabut sesi
create or replace function public.student_logout_portal(p_session_token text)
returns jsonb
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_token text := trim(coalesce(p_session_token, ''));
  v_token_hash text;
begin
  if char_length(v_token) >= 32 then
    v_token_hash := encode(digest(v_token, 'sha256'), 'hex');
    delete from public.student_sessions where token_hash = v_token_hash;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.student_logout_portal(text) from public;
grant execute on function public.student_logout_portal(text) to anon, authenticated;
