-- =============================================================================
-- I Hate It Here — Schema Completo para Supabase (PostgreSQL + Auth + RLS)
-- =============================================================================
-- INSTRUÇÕES:
-- 1. No painel do Supabase, vá em Authentication -> Providers -> Email
--    e DESATIVE "Confirm email" para permitir criação instantânea de perfis
--    usando apenas Usuário + Senha/PIN.
-- 2. Execute todo este script no SQL Editor do Supabase.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABELA DE PERFIS (máximo de 10 perfis individuais)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  avatar_color text not null default '#D8C7F4',
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9._-]{2,32}$')
);

create or replace function public.enforce_max_profiles()
returns trigger
language plpgsql
security definer
as $$
declare
  profile_count int;
begin
  select count(*) into profile_count from public.profiles;
  if profile_count >= 10 then
    raise exception 'Limite máximo de 10 perfis atingido no I Hate It Here.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_max_profiles on public.profiles;
create trigger trg_enforce_max_profiles
  before insert on public.profiles
  for each row execute function public.enforce_max_profiles();

-- -----------------------------------------------------------------------------
-- 2. TABELA DE SÉRIES POR PERFIL
-- -----------------------------------------------------------------------------
create table if not exists public.series (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  tmdb_id integer,
  name text not null,
  original_name text,
  genres text[] not null default '{}',
  moods text[] not null default '{}',
  duration_category text not null default '45' check (duration_category in ('20', '45')),
  avg_runtime integer not null default 45,
  streaming_providers text[] not null default '{}',
  is_active boolean not null default true,
  total_seasons integer not null default 1 check (total_seasons >= 1),
  tmdb_synced boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_series_profile_name on public.series(profile_id, name);

-- -----------------------------------------------------------------------------
-- 3. TABELA DE TEMPORADAS (permite edição manual de nº de episódios por temporada)
-- -----------------------------------------------------------------------------
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.series(id) on delete cascade,
  season_number integer not null check (season_number >= 1),
  episode_count integer not null default 1 check (episode_count >= 0),
  name text,
  unique (series_id, season_number)
);

create index if not exists idx_seasons_series on public.seasons(series_id, season_number);

-- -----------------------------------------------------------------------------
-- 4. TABELA DE EPISÓDIOS (tags festivas, favorito Conforto Supremo e nota pessoal)
-- -----------------------------------------------------------------------------
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.series(id) on delete cascade,
  season_number integer not null check (season_number >= 1),
  episode_number integer not null check (episode_number >= 1),
  title text not null,
  title_en text,
  synopsis text not null default '',
  synopsis_en text not null default '',
  festive_tags text[] not null default '{}',
  is_supreme_comfort boolean not null default false,
  personal_note text not null default '',
  unique (series_id, season_number, episode_number)
);

create index if not exists idx_episodes_series_season on public.episodes(series_id, season_number, episode_number);
create index if not exists idx_episodes_supreme on public.episodes(series_id) where is_supreme_comfort = true;

-- -----------------------------------------------------------------------------
-- 5. HISTÓRICO DOS ÚLTIMOS SORTEIOS (mantém catálogo e histórico por perfil)
-- -----------------------------------------------------------------------------
create table if not exists public.draw_history (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  series_id uuid references public.series(id) on delete set null,
  series_name text not null,
  season_number integer not null,
  episode_number integer not null,
  episode_title text not null,
  synopsis text not null default '',
  personal_note text not null default '',
  streaming_providers text[] not null default '{}',
  festive_tags text[] not null default '{}',
  duration_category text not null default '45',
  is_supreme_comfort boolean not null default false,
  mode_used text not null default 'Aleatório Total',
  drawn_at timestamptz not null default now()
);

create index if not exists idx_draw_history_profile_date on public.draw_history(profile_id, drawn_at desc);

-- Mantém automaticamente no máximo os 5 sorteios mais recentes por perfil
create or replace function public.prune_draw_history()
returns trigger
language plpgsql
security definer
as $$
begin
  delete from public.draw_history
  where profile_id = new.profile_id
    and id not in (
      select id
      from public.draw_history
      where profile_id = new.profile_id
      order by drawn_at desc
      limit 5
    );
  return new;
end;
$$;

drop trigger if exists trg_prune_draw_history on public.draw_history;
create trigger trg_prune_draw_history
  after insert on public.draw_history
  for each row execute function public.prune_draw_history();

-- Trigger para atualizar updated_at em series
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_series_updated_at on public.series;
create trigger trg_series_updated_at
  before update on public.series
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 6. FUNÇÃO RPC: COPIAR SÉRIE DE OUTRO PERFIL (1 clique)
-- Preserva correções de temporadas, episódios, plataformas e tags festivas;
-- inicia notas pessoais e favoritos vazios para o novo perfil.
-- -----------------------------------------------------------------------------
create or replace function public.copy_series_from_profile(p_source_series_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_profile uuid := auth.uid();
  v_new_series_id uuid;
begin
  if v_target_profile is null then
    raise exception 'Usuário não autenticado.';
  end if;

  insert into public.series (
    profile_id,
    tmdb_id,
    name,
    original_name,
    genres,
    moods,
    duration_category,
    avg_runtime,
    streaming_providers,
    is_active,
    total_seasons,
    tmdb_synced
  )
  select
    v_target_profile,
    s.tmdb_id,
    s.name,
    s.original_name,
    s.genres,
    s.moods,
    s.duration_category,
    s.avg_runtime,
    s.streaming_providers,
    true,
    s.total_seasons,
    s.tmdb_synced
  from public.series s
  where s.id = p_source_series_id
  returning id into v_new_series_id;

  if v_new_series_id is null then
    raise exception 'Série de origem não encontrada.';
  end if;

  insert into public.seasons (series_id, season_number, episode_count, name)
  select v_new_series_id, season_number, episode_count, name
  from public.seasons
  where series_id = p_source_series_id;

  insert into public.episodes (
    series_id,
    season_number,
    episode_number,
    title,
    title_en,
    synopsis,
    synopsis_en,
    festive_tags,
    is_supreme_comfort,
    personal_note
  )
  select
    v_new_series_id,
    season_number,
    episode_number,
    title,
    title_en,
    synopsis,
    synopsis_en,
    festive_tags,
    false,
    ''
  from public.episodes
  where series_id = p_source_series_id;

  return v_new_series_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.series enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.draw_history enable row level security;

-- Profiles: qualquer pessoa pode listar perfis na tela inicial; cada usuário gerencia o próprio
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all"
  on public.profiles for select
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Series: leitura compartilhada entre perfis autenticados (para função Copiar Série),
-- escrita restrita exclusivamente ao dono do perfil
drop policy if exists "series_select_authenticated" on public.series;
create policy "series_select_authenticated"
  on public.series for select
  to authenticated
  using (true);

drop policy if exists "series_write_own" on public.series;
create policy "series_write_own"
  on public.series for all
  to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- Seasons: leitura autenticada, escrita apenas do dono da série
drop policy if exists "seasons_select_authenticated" on public.seasons;
create policy "seasons_select_authenticated"
  on public.seasons for select
  to authenticated
  using (true);

drop policy if exists "seasons_write_own" on public.seasons;
create policy "seasons_write_own"
  on public.seasons for all
  to authenticated
  using (
    exists (
      select 1 from public.series s
      where s.id = seasons.series_id and s.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.series s
      where s.id = seasons.series_id and s.profile_id = auth.uid()
    )
  );

-- Episodes: leitura autenticada (para copiar tags festivas e lista), escrita apenas do dono
drop policy if exists "episodes_select_authenticated" on public.episodes;
create policy "episodes_select_authenticated"
  on public.episodes for select
  to authenticated
  using (true);

drop policy if exists "episodes_write_own" on public.episodes;
create policy "episodes_write_own"
  on public.episodes for all
  to authenticated
  using (
    exists (
      select 1 from public.series s
      where s.id = episodes.series_id and s.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.series s
      where s.id = episodes.series_id and s.profile_id = auth.uid()
    )
  );

-- Draw History: estritamente privado por perfil
drop policy if exists "draw_history_own" on public.draw_history;
create policy "draw_history_own"
  on public.draw_history for all
  to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);
