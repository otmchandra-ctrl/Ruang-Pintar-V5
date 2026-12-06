-- Ruang Pintar V5 — Tambah beban JP per minggu dan durasi menit per JP pada public.classes

alter table public.classes
  add column if not exists jp_per_minggu smallint not null default 2,
  add column if not exists menit_per_jp smallint not null default 45;

alter table public.classes
  drop constraint if exists classes_jp_per_minggu_check;

alter table public.classes
  add constraint classes_jp_per_minggu_check
  check (jp_per_minggu between 1 and 40);

alter table public.classes
  drop constraint if exists classes_menit_per_jp_check;

alter table public.classes
  add constraint classes_menit_per_jp_check
  check (menit_per_jp between 15 and 120);
