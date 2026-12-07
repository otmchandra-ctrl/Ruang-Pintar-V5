-- Ruang Pintar V5 — Fase 3C: Super Admin SaaS (platform_admins, school_subscriptions,
-- teacher_subscriptions, admin_audit_logs, serta RPC lintas-tenant khusus pemilik platform)

create or replace function public.handle_saas_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Tabel Daftar Pemilik Platform (Super Admin)
-- Tidak ada izin INSERT/UPDATE/DELETE untuk client anon/authenticated agar tidak bisa di-self-assign.
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  catatan text,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from anon, authenticated;
grant select on public.platform_admins to authenticated;

drop policy if exists "Pengguna hanya dapat mengecek status admin dirinya sendiri" on public.platform_admins;
create policy "Pengguna hanya dapat mengecek status admin dirinya sendiri"
  on public.platform_admins
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Helper RLS aman untuk memverifikasi Super Admin
create or replace function public.is_platform_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_admins
    where user_id = (select auth.uid())
  );
$$;

grant execute on function public.is_platform_super_admin() to authenticated;

-- Izinkan Super Admin merapikan atau menghapus sekolah duplikat di public.schools
grant update, delete on public.schools to authenticated;

drop policy if exists "Super admin dapat memperbarui data sekolah" on public.schools;
create policy "Super admin dapat memperbarui data sekolah"
  on public.schools
  for update
  to authenticated
  using (public.is_platform_super_admin())
  with check (public.is_platform_super_admin());

drop policy if exists "Super admin dapat menghapus sekolah duplikat" on public.schools;
create policy "Super admin dapat menghapus sekolah duplikat"
  on public.schools
  for delete
  to authenticated
  using (public.is_platform_super_admin());

-- 2. Tabel Langganan & Lisensi Sekolah
create table if not exists public.school_subscriptions (
  school_id uuid primary key references public.schools(id) on delete cascade,
  plan_tier text not null default 'FREE' check (plan_tier in ('FREE', 'SCHOOL_REGULAR', 'SCHOOL_PREMIUM')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'EXPIRED', 'SUSPENDED')),
  seat_limit integer check (seat_limit is null or seat_limit >= 1),
  price_per_student integer not null default 0 check (price_per_student >= 0),
  teacher_incentive_per_student integer not null default 0 check (teacher_incentive_per_student >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  notes text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_school_subscriptions_updated_at on public.school_subscriptions;
create trigger set_school_subscriptions_updated_at
  before update on public.school_subscriptions
  for each row
  execute function public.handle_saas_updated_at();

alter table public.school_subscriptions enable row level security;
grant select, insert, update, delete on public.school_subscriptions to authenticated;

drop policy if exists "Sekolah terkait dan Super Admin dapat melihat lisensi sekolah" on public.school_subscriptions;
create policy "Sekolah terkait dan Super Admin dapat melihat lisensi sekolah"
  on public.school_subscriptions
  for select
  to authenticated
  using (
    public.is_platform_super_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.school_id = school_subscriptions.school_id
    )
  );

drop policy if exists "Hanya Super Admin dapat mengelola lisensi sekolah" on public.school_subscriptions;
create policy "Hanya Super Admin dapat mengelola lisensi sekolah"
  on public.school_subscriptions
  for all
  to authenticated
  using (public.is_platform_super_admin())
  with check (public.is_platform_super_admin());

-- 3. Tabel Langganan Guru Mandiri
create table if not exists public.teacher_subscriptions (
  teacher_id uuid primary key references public.profiles(id) on delete cascade,
  plan_tier text not null default 'TRIAL' check (plan_tier in ('TRIAL', 'GURU_PRO', 'GURU_AI', 'SCHOOL_SPONSORED', 'FREE_LIMITED')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'EXPIRED', 'SUSPENDED')),
  monthly_price integer not null default 0 check (monthly_price >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  notes text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_teacher_subscriptions_updated_at on public.teacher_subscriptions;
create trigger set_teacher_subscriptions_updated_at
  before update on public.teacher_subscriptions
  for each row
  execute function public.handle_saas_updated_at();

alter table public.teacher_subscriptions enable row level security;
grant select, insert, update, delete on public.teacher_subscriptions to authenticated;

drop policy if exists "Guru dan Super Admin dapat melihat langganan guru" on public.teacher_subscriptions;
create policy "Guru dan Super Admin dapat melihat langganan guru"
  on public.teacher_subscriptions
  for select
  to authenticated
  using (
    public.is_platform_super_admin()
    or (select auth.uid()) = teacher_id
  );

drop policy if exists "Hanya Super Admin dapat mengelola langganan guru" on public.teacher_subscriptions;
create policy "Hanya Super Admin dapat mengelola langganan guru"
  on public.teacher_subscriptions
  for all
  to authenticated
  using (public.is_platform_super_admin())
  with check (public.is_platform_super_admin());

-- 4. Audit Log Aksi Super Admin
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('TEACHER', 'SCHOOL')),
  target_id uuid not null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;
grant select, insert on public.admin_audit_logs to authenticated;

drop policy if exists "Hanya Super Admin dapat membaca log aktivitas" on public.admin_audit_logs;
create policy "Hanya Super Admin dapat membaca log aktivitas"
  on public.admin_audit_logs
  for select
  to authenticated
  using (public.is_platform_super_admin());

drop policy if exists "Hanya Super Admin dapat mencatat log aktivitas" on public.admin_audit_logs;
create policy "Hanya Super Admin dapat mencatat log aktivitas"
  on public.admin_audit_logs
  for insert
  to authenticated
  with check (
    public.is_platform_super_admin()
    and (select auth.uid()) = admin_id
  );

-- 5. RPC Lintas-Tenant Aman Khusus Super Admin
create or replace function public.get_super_admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active_cbt_exams integer := 0;
  v_sessions_today integer := 0;
  v_total_guardians integer := 0;
  v_total_classes integer := 0;
  v_total_students integer := 0;
  v_schools jsonb := '[]'::jsonb;
  v_teachers jsonb := '[]'::jsonb;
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
    execute 'select count(*)::integer from public.cbt_exams where status = ''AKTIF''' into v_active_cbt_exams;
  end if;

  if to_regclass('public.teaching_sessions') is not null then
    execute 'select count(*)::integer from public.teaching_sessions where tanggal = (now() at time zone ''Asia/Jakarta'')::date' into v_sessions_today;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'nama', s.nama,
        'jenjang', s.jenjang,
        'npsn', s.npsn,
        'lokasi', s.lokasi,
        'created_at', s.created_at,
        'teacher_count', (select count(*)::integer from public.profiles p where p.school_id = s.id and p.role = 'TEACHER'),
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
  where p.role = 'TEACHER';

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
    limit 40
  ) l;

  return jsonb_build_object(
    'ok', true,
    'counts', jsonb_build_object(
      'total_guardians', v_total_guardians,
      'total_classes', v_total_classes,
      'total_students', v_total_students,
      'active_cbt_exams', v_active_cbt_exams,
      'sessions_today', v_sessions_today
    ),
    'schools', v_schools,
    'teachers', v_teachers,
    'audit_logs', v_logs
  );
end;
$$;

grant execute on function public.get_super_admin_overview() to authenticated;

-- 6. RPC Penggabungan Sekolah Duplikat (Merge Source -> Target)
create or replace function public.super_admin_merge_schools(
  p_source_school_id uuid,
  p_target_school_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source record;
  v_target record;
  v_moved_profiles integer := 0;
  v_moved_classes integer := 0;
begin
  if not public.is_platform_super_admin() then
    return jsonb_build_object('ok', false, 'error', 'Akses ditolak.');
  end if;

  if p_source_school_id is null or p_target_school_id is null or p_source_school_id = p_target_school_id then
    return jsonb_build_object('ok', false, 'error', 'Pilih dua sekolah yang berbeda untuk digabungkan.');
  end if;

  select id, nama into v_source from public.schools where id = p_source_school_id limit 1;
  select id, nama into v_target from public.schools where id = p_target_school_id limit 1;

  if v_source.id is null or v_target.id is null then
    return jsonb_build_object('ok', false, 'error', 'Data sekolah tidak ditemukan.');
  end if;

  update public.profiles
  set school_id = p_target_school_id
  where school_id = p_source_school_id;
  get diagnostics v_moved_profiles = row_count;

  update public.classes
  set school_id = p_target_school_id
  where school_id = p_source_school_id;
  get diagnostics v_moved_classes = row_count;

  delete from public.school_subscriptions where school_id = p_source_school_id;
  delete from public.schools where id = p_source_school_id;

  insert into public.admin_audit_logs (admin_id, target_type, target_id, action, detail)
  values (
    (select auth.uid()),
    'SCHOOL',
    p_target_school_id,
    'MERGE_SCHOOL',
    jsonb_build_object(
      'source_name', v_source.nama,
      'target_name', v_target.nama,
      'moved_profiles', v_moved_profiles,
      'moved_classes', v_moved_classes
    )
  );

  return jsonb_build_object(
    'ok', true,
    'moved_profiles', v_moved_profiles,
    'moved_classes', v_moved_classes
  );
end;
$$;

grant execute on function public.super_admin_merge_schools(uuid, uuid) to authenticated;
