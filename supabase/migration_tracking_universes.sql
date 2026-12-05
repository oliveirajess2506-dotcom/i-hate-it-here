-- =============================================================================
-- I Hate It Here — Migration Opcional: Acompanhamento Unificado & Universos
-- =============================================================================
-- Esta tabela complementa o schema original sem modificar nenhuma tabela
-- existente (profiles, series, seasons, episodes, draw_history).
-- Observação: o aplicativo já sincroniza automaticamente o progresso entre
-- dispositivos via Supabase Auth metadata mesmo antes de executar este script.
-- Executar este SQL libera armazenamento dedicado sem limite de tamanho.
-- =============================================================================

create table if not exists public.user_tracking_state (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  tracked_series_ids text[] not null default '{}',
  watched_canonical jsonb not null default '{}'::jsonb,
  universe_marathons jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_tracking_state enable row level security;

drop policy if exists "user_tracking_state_own" on public.user_tracking_state;
create policy "user_tracking_state_own"
  on public.user_tracking_state for all
  to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);
