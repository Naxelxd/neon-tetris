-- Neon Tetris Arena · Supabase şeması. SQL Editor'da bir kez çalıştır (tekrar çalıştırmak güvenlidir, mevcut veri silinmez).

create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  name text, play_seconds numeric default 0, games int default 0, lines int default 0,
  best jsonb default '{}'::jsonb, theme jsonb default '{}'::jsonb, updated_at timestamptz default now());
alter table public.profiles
  add column if not exists username text,
  add column if not exists last_mode text,
  add column if not exists is_public boolean not null default true,
  add column if not exists created_at timestamptz not null default now();
do $$ begin
  alter table public.profiles add constraint profiles_username_fmt check (username is null or username ~ '^[a-z0-9_]{3,20}$');
exception when duplicate_object then null; end $$;
create unique index if not exists profiles_username_key on public.profiles (lower(username));

create table if not exists public.game_sessions(
  id uuid primary key,                                  -- istemci üretir: aynı oturum iki kez kaydedilemez
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mode text not null check (mode in ('classic','assist','aiplay','sprint','zen','chaos')),
  started_at timestamptz not null,
  duration_seconds int not null check (duration_seconds between 0 and 86400),
  score int not null default 0 check (score >= 0),
  lines int not null default 0, level int not null default 1,
  completed boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists game_sessions_user_idx on public.game_sessions(user_id, started_at desc);

-- Satır düzeyi güvenlik: kullanıcı yalnızca kendi verisine erişir
alter table public.profiles enable row level security;
alter table public.game_sessions enable row level security;
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles for select using (auth.uid() = id);
create policy profiles_insert_own on public.profiles for insert with check (auth.uid() = id);
create policy profiles_update_own on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists sessions_select_own on public.game_sessions;
drop policy if exists sessions_insert_own on public.game_sessions;
create policy sessions_select_own on public.game_sessions for select using (auth.uid() = user_id);
create policy sessions_insert_own on public.game_sessions for insert with check (auth.uid() = user_id);

-- Herkese açık profil: yalnızca kısıtlı istatistik döner (ayarlar, e-posta, geçmiş sızmaz)
create or replace function public.public_profile(p_username text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'name', p.name, 'username', p.username, 'joined', p.created_at,
    'totals', (select json_build_object('time', coalesce(sum(duration_seconds),0), 'games', count(*), 'max', coalesce(max(score),0))
               from game_sessions s where s.user_id = p.id and (s.duration_seconds >= 3 or s.completed)),
    'modes', (select coalesce(json_agg(json_build_object('mode', mode, 'n', n, 'time', t, 'max', mx, 'av', av)), '[]'::json)
              from (select mode, count(*) n, sum(duration_seconds) t, max(score) mx,
                           coalesce(avg(score) filter (where completed),0) av
                    from game_sessions s where s.user_id = p.id and (s.duration_seconds >= 3 or s.completed) group by mode) q))
  from profiles p where lower(p.username) = lower(p_username) and p.is_public $$;
create or replace function public.username_available(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from profiles where lower(username) = lower(p)) $$;
grant execute on function public.public_profile(text), public.username_available(text) to anon, authenticated;
