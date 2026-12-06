-- Ruang Pintar V5 — Kode Gabung Mandiri Siswa pada tabel classes (Tab Pengaturan Kelas)

alter table public.classes
  add column if not exists join_code text;

create unique index if not exists classes_join_code_uidx
  on public.classes (join_code)
  where join_code is not null;
