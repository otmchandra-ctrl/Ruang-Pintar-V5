-- Ruang Pintar V5 — Fase 3D: Analitik Platform Ekosistem & Direktori Pengguna Lengkap untuk Super Admin

create or replace function public.get_super_admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active_cbt_exams integer := 0;
  v_total_cbt_exams integer := 0;
  v_total_cbt_attempts integer := 0;
  v_sessions_today integer := 0;
  v_total_sessions integer := 0;
  v_total_guardians integer := 0;
  v_total_classes integer := 0;
  v_total_students integer := 0;
  v_senin integer := 0;
  v_selasa integer := 0;
  v_rabu integer := 0;
  v_kamis integer := 0;
  v_jumat integer := 0;
  v_sabtu integer := 0;
  v_att_total integer := 0;
  v_att_hadir integer := 0;
  v_att_terlambat integer := 0;
  v_att_sakit_izin integer := 0;
  v_att_alpa integer := 0;
  v_schools jsonb := '[]'::jsonb;
  v_teachers jsonb := '[]'::jsonb;
  v_guardians jsonb := '[]'::jsonb;
  v_logs jsonb := '[]'::jsonb;
begin
  if not public.is_platform_super_admin() then
    return jsonb_build_object('ok', false, 'error', 'Akses ditolak: khusus pemilik platform.');
  end if;

  select count(*)::integer into v_total_guardians
  from public.profiles
  where role = 'GUARDIAN';

  select count(*)::integer into v_total_classes from public.classes;
  select count(*)::integer into v_total_students from public.students;

  if to_regclass('public.cbt_exams') is not null then
    execute 'select count(*)::integer from public.cbt_exams' into v_total_cbt_exams;
    execute 'select count(*)::integer from public.cbt_exams where status = ''AKTIF''' into v_active_cbt_exams;
  end if;

  if to_regclass('public.cbt_attempts') is not null then
    execute 'select count(*)::integer from public.cbt_attempts' into v_total_cbt_attempts;
  end if;

  if to_regclass('public.teaching_sessions') is not null then
    execute 'select count(*)::integer from public.teaching_sessions' into v_total_sessions;
    execute 'select count(*)::integer from public.teaching_sessions where tanggal = (now() at time zone ''Asia/Jakarta'')::date' into v_sessions_today;
    execute $q$
      select
        coalesce(count(*) filter (where extract(isodow from tanggal) = 1), 0)::integer,
        coalesce(count(*) filter (where extract(isodow from tanggal) = 2), 0)::integer,
        coalesce(count(*) filter (where extract(isodow from tanggal) = 3), 0)::integer,
        coalesce(count(*) filter (where extract(isodow from tanggal) = 4), 0)::integer,
        coalesce(count(*) filter (where extract(isodow from tanggal) = 5), 0)::integer,
        coalesce(count(*) filter (where extract(isodow from tanggal) = 6), 0)::integer
      from public.teaching_sessions
    $q$
    into v_senin, v_selasa, v_rabu, v_kamis, v_jumat, v_sabtu;
  end if;

  if to_regclass('public.attendance_records') is not null then
    execute $q$
      select
        count(*)::integer,
        coalesce(count(*) filter (where status = 'HADIR'), 0)::integer,
        coalesce(count(*) filter (where status = 'TERLAMBAT'), 0)::integer,
        coalesce(count(*) filter (where status in ('SAKIT', 'IZIN')), 0)::integer,
        coalesce(count(*) filter (where status = 'ALPA'), 0)::integer
      from public.attendance_records
    $q$
    into v_att_total, v_att_hadir, v_att_terlambat, v_att_sakit_izin, v_att_alpa;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'nama', s.nama,
        'jenjang', s.jenjang,
        'npsn', s.npsn,
        'lokasi', s.lokasi,
        'created_by', s.created_by,
        'created_at', s.created_at,
        'teacher_count', (
          select count(*)::integer
          from public.profiles p
          where p.school_id = s.id
            and p.role = 'TEACHER'
            and not exists (select 1 from public.platform_admins pa where pa.user_id = p.id)
        ),
        'class_count', (select count(*)::integer from public.classes c where c.school_id = s.id),
        'student_count', (
          select count(*)::integer
          from public.students st
          join public.classes c on c.id = st.class_id
          where c.school_id = s.id
        ),
        'subscription', (
          select jsonb_build_object(
            'plan_tier', ss.plan_tier,
            'status', ss.status,
            'seat_limit', ss.seat_limit,
            'price_per_student', ss.price_per_student,
            'teacher_incentive_per_student', ss.teacher_incentive_per_student,
            'starts_at', ss.starts_at,
            'ends_at', ss.ends_at,
            'notes', ss.notes
          )
          from public.school_subscriptions ss
          where ss.school_id = s.id
          limit 1
        )
      )
      order by s.created_at desc
    ),
    '[]'::jsonb
  )
  into v_schools
  from public.schools s;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'email', p.email,
        'nama_lengkap', p.nama_lengkap,
        'teacher_mode', p.teacher_mode,
        'school_id', p.school_id,
        'school_nama', s.nama,
        'school_jenjang', s.jenjang,
        'is_school_owner', (s.id is not null and s.created_by = p.id),
        'trial_starts_at', p.trial_starts_at,
        'trial_ends_at', p.trial_ends_at,
        'created_at', p.created_at,
        'class_count', (select count(*)::integer from public.classes c where c.teacher_id = p.id),
        'student_count', (select count(*)::integer from public.students st where st.teacher_id = p.id),
        'subscription', (
          select jsonb_build_object(
            'plan_tier', ts.plan_tier,
            'status', ts.status,
            'monthly_price', ts.monthly_price,
            'starts_at', ts.starts_at,
            'ends_at', ts.ends_at,
            'notes', ts.notes
          )
          from public.teacher_subscriptions ts
          where ts.teacher_id = p.id
          limit 1
        )
      )
      order by p.created_at desc
    ),
    '[]'::jsonb
  )
  into v_teachers
  from public.profiles p
  left join public.schools s on s.id = p.school_id
  where p.role = 'TEACHER'
    and not exists (select 1 from public.platform_admins pa where pa.user_id = p.id);

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'email', p.email,
        'nama_lengkap', p.nama_lengkap,
        'school_id', p.school_id,
        'school_nama', s.nama,
        'school_jenjang', s.jenjang,
        'created_at', p.created_at
      )
      order by p.created_at desc
    ),
    '[]'::jsonb
  )
  into v_guardians
  from public.profiles p
  left join public.schools s on s.id = p.school_id
  where p.role = 'GUARDIAN';

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', l.id,
        'target_type', l.target_type,
        'target_id', l.target_id,
        'action', l.action,
        'detail', l.detail,
        'created_at', l.created_at
      )
      order by l.created_at desc
    ),
    '[]'::jsonb
  )
  into v_logs
  from (
    select id, target_type, target_id, action, detail, created_at
    from public.admin_audit_logs
    order by created_at desc
    limit 50
  ) l;

  return jsonb_build_object(
    'ok', true,
    'counts', jsonb_build_object(
      'total_guardians', v_total_guardians,
      'total_classes', v_total_classes,
      'total_students', v_total_students,
      'active_cbt_exams', v_active_cbt_exams,
      'total_cbt_exams', v_total_cbt_exams,
      'total_cbt_attempts', v_total_cbt_attempts,
      'sessions_today', v_sessions_today,
      'total_sessions', v_total_sessions
    ),
    'activity_days', jsonb_build_object(
      'SENIN', v_senin,
      'SELASA', v_selasa,
      'RABU', v_rabu,
      'KAMIS', v_kamis,
      'JUMAT', v_jumat,
      'SABTU', v_sabtu
    ),
    'attendance_summary', jsonb_build_object(
      'total', v_att_total,
      'hadir', v_att_hadir,
      'terlambat', v_att_terlambat,
      'sakit_izin', v_att_sakit_izin,
      'alpa', v_att_alpa
    ),
    'schools', v_schools,
    'teachers', v_teachers,
    'guardians', v_guardians,
    'audit_logs', v_logs
  );
end;
$$;

grant execute on function public.get_super_admin_overview() to authenticated;
