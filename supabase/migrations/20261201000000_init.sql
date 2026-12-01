-- Tastory: skema awal (PLAN.md bagian 4).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text check (char_length(display_name) <= 50),
  bio text check (char_length(bio) <= 160),
  lastfm_username text check (char_length(lastfm_username) <= 30),
  theme text not null default 'default' check (char_length(theme) <= 30),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  -- Hanya huruf kecil, sehingga unik tanpa peduli huruf besar.
  constraint username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint username_not_reserved check (username not in (
    'admin', 'api', 'tentang', 'login', 'logout', 'masuk', 'keluar', 'daftar',
    'edit', 'tambah', 'auth', 'about', 'help', 'bantuan', 'root', 'support',
    'settings', 'profile', 'profil', 'tastory', 'www'
  ))
);

create table public.films (
  tmdb_id integer primary key,
  title text not null,
  year smallint,
  poster_path text,
  fetched_at timestamptz not null default now()
);

create table public.diary_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tmdb_id integer not null references public.films (tmdb_id),
  watched_on date not null,
  rating numeric(2, 1) check (rating between 0.5 and 5 and rating * 2 = trunc(rating * 2)),
  note text check (char_length(note) <= 280),
  rewatch boolean not null default false
);

create index diary_entries_user_date on public.diary_entries (user_id, watched_on desc);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('film', 'album')),
  position smallint not null check (position between 1 and 4),
  ref_id text not null,
  title text not null,
  subtitle text,
  image_url text,
  unique (user_id, kind, position)
);

create table public.reports (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.films enable row level security;
alter table public.diary_entries enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;

-- Hak akses ditulis eksplisit: cabut semua dulu, lalu beri seperlunya.
revoke all on public.profiles, public.films, public.diary_entries,
  public.favorites, public.reports from anon, authenticated;

grant all on public.profiles, public.films, public.diary_entries,
  public.favorites, public.reports to service_role;

grant select on public.profiles, public.films, public.diary_entries,
  public.favorites to anon, authenticated;

-- "hidden" tidak ada di daftar kolom: pemilik tidak bisa membuka sembunyian sendiri.
-- Profil juga tidak bisa dihapus dari client (kalau bisa, hapus lalu buat ulang
-- akan melewati "hidden"). Hapus akun lewat auth.users, datanya ikut terhapus.
grant insert (id, username, display_name, bio, lastfm_username, theme)
  on public.profiles to authenticated;
grant update (username, display_name, bio, lastfm_username, theme)
  on public.profiles to authenticated;

grant insert, update, delete on public.diary_entries, public.favorites to authenticated;
grant insert (profile_id, reporter_id, reason) on public.reports to authenticated;

create policy "profil terlihat atau milik sendiri" on public.profiles
  for select using (not hidden or id = (select auth.uid()));
create policy "buat profil sendiri" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "ubah profil sendiri" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- films hanya ditulis Edge Function (service_role melewati RLS).
create policy "film terbaca semua" on public.films for select using (true);

-- Subquery ke profiles ikut kena RLS profiles, jadi data profil hidden
-- hanya terlihat oleh pemiliknya.
create policy "diary ikut profil" on public.diary_entries
  for select using (exists (select 1 from public.profiles p where p.id = user_id));
create policy "tambah diary sendiri" on public.diary_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "ubah diary sendiri" on public.diary_entries
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "hapus diary sendiri" on public.diary_entries
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "favorit ikut profil" on public.favorites
  for select using (exists (select 1 from public.profiles p where p.id = user_id));
create policy "tambah favorit sendiri" on public.favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "ubah favorit sendiri" on public.favorites
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "hapus favorit sendiri" on public.favorites
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "kirim laporan" on public.reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
