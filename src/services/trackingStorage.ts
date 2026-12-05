import {
  loadUniverseRawDataset,
  makeCanonicalEpisodeKey,
  parseCanonicalEpisodeKey,
  resolveCanonicalShowKey,
} from '../data/universesRegistry';
import { getSupabaseClient, saveSeries } from './storage';
import { loadWatchedEpisodes as loadLegacyMarathonWatched, makeEpisodeWatchKey } from './marathonStorage';
import { detectFestiveTags } from '../utils/festiveDetector';
import type {
  Episode,
  Season,
  Series,
  UniverseDefinition,
  UniverseMarathonState,
  UniverseShowDefinition,
  UniverseViewingMode,
  UserTrackingState,
} from '../types';

const TRACKING_LOCAL_KEY_PREFIX = 'ihih_tracking_state_v2_';

function createEmptyTrackingState(profileId: string): UserTrackingState {
  return {
    profileId,
    trackedSeriesIds: [],
    watchedCanonical: {},
    universeMarathons: {},
    updatedAt: new Date(0).toISOString(),
  };
}

// ============================================================================
// Compactação de intervalos para sincronização leve via Supabase Auth metadata
// (Ex: episódios 1,2,3,4,8 -> "1-4,8" — cabe milhares de episódios em <2KB)
// ============================================================================

interface CompactTrackingPayload {
  v: 2;
  t: string[]; // trackedSeriesIds
  w: Record<string, Record<string, string>>; // showKey -> seasonStr -> compact ranges "1-10,12"
  m: Record<string, UniverseMarathonState>;
  u: string; // updatedAt
}

function encodeNumberRanges(nums: number[]): string {
  if (nums.length === 0) return '';
  const sorted = Array.from(new Set(nums)).sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      parts.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  parts.push(start === end ? `${start}` : `${start}-${end}`);
  return parts.join(',');
}

function decodeNumberRanges(encoded: string): number[] {
  if (!encoded) return [];
  const nums: number[] = [];
  for (const part of encoded.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [aStr, bStr] = trimmed.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (Number.isFinite(a) && Number.isFinite(b) && a <= b && b - a <= 500) {
        for (let n = a; n <= b; n++) nums.push(n);
      }
    } else {
      const n = Number(trimmed);
      if (Number.isFinite(n)) nums.push(n);
    }
  }
  return nums;
}

function compressTrackingState(state: UserTrackingState): CompactTrackingPayload {
  const grouped: Record<string, Record<string, number[]>> = {};

  for (const key of Object.keys(state.watchedCanonical)) {
    const parsed = parseCanonicalEpisodeKey(key);
    if (!parsed) continue;
    if (!grouped[parsed.showKey]) grouped[parsed.showKey] = {};
    const sKey = String(parsed.season);
    if (!grouped[parsed.showKey][sKey]) grouped[parsed.showKey][sKey] = [];
    grouped[parsed.showKey][sKey].push(parsed.episode);
  }

  const w: Record<string, Record<string, string>> = {};
  for (const [showKey, seasons] of Object.entries(grouped)) {
    w[showKey] = {};
    for (const [sKey, eps] of Object.entries(seasons)) {
      w[showKey][sKey] = encodeNumberRanges(eps);
    }
  }

  return {
    v: 2,
    t: state.trackedSeriesIds,
    w,
    m: state.universeMarathons,
    u: state.updatedAt,
  };
}

function decompressTrackingState(
  profileId: string,
  payload: CompactTrackingPayload
): UserTrackingState {
  const watchedCanonical: Record<string, string> = {};
  const fallbackTs = payload.u || new Date().toISOString();

  for (const [showKey, seasons] of Object.entries(payload.w || {})) {
    for (const [sKey, rangeStr] of Object.entries(seasons || {})) {
      const seasonNum = Number(sKey);
      if (!Number.isFinite(seasonNum)) continue;
      for (const epNum of decodeNumberRanges(rangeStr)) {
        watchedCanonical[makeCanonicalEpisodeKey(showKey, seasonNum, epNum)] = fallbackTs;
      }
    }
  }

  return {
    profileId,
    trackedSeriesIds: Array.isArray(payload.t) ? payload.t : [],
    watchedCanonical,
    universeMarathons: payload.m || {},
    updatedAt: payload.u || new Date().toISOString(),
  };
}

// ============================================================================
// Leitura & Gravação Local + Sincronização Supabase Multi-Dispositivo
// ============================================================================

export function readLocalTrackingState(profileId: string): UserTrackingState | null {
  if (!profileId) return null;
  try {
    const raw = localStorage.getItem(`${TRACKING_LOCAL_KEY_PREFIX}${profileId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserTrackingState;
    if (!parsed || parsed.profileId !== profileId || typeof parsed.watchedCanonical !== 'object') {
      return null;
    }
    return {
      profileId,
      trackedSeriesIds: Array.isArray(parsed.trackedSeriesIds) ? parsed.trackedSeriesIds : [],
      watchedCanonical: parsed.watchedCanonical || {},
      universeMarathons: parsed.universeMarathons || {},
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeLocalTrackingState(state: UserTrackingState): void {
  if (!state.profileId) return;
  try {
    localStorage.setItem(
      `${TRACKING_LOCAL_KEY_PREFIX}${state.profileId}`,
      JSON.stringify(state)
    );
  } catch {
    // ignora erro de quota do navegador
  }
}

let remoteSyncTimer: number | null = null;
let supabaseTableAvailable: boolean | null = null;

async function pushTrackingStateToRemote(state: UserTrackingState): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  try {
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (!session?.user || session.user.id !== state.profileId) return;

    // 1. Tenta salvar na tabela dedicada `user_tracking_state` (caso o usuário tenha aplicado a migration SQL)
    if (supabaseTableAvailable !== false) {
      const { error } = await sb.from('user_tracking_state').upsert(
        {
          profile_id: state.profileId,
          tracked_series_ids: state.trackedSeriesIds,
          watched_canonical: state.watchedCanonical,
          universe_marathons: state.universeMarathons,
          updated_at: state.updatedAt,
        },
        { onConflict: 'profile_id' }
      );
      if (!error) {
        supabaseTableAvailable = true;
      } else if (error.code === '42P01' || error.code === 'PGRST205') {
        supabaseTableAvailable = false;
      }
    }

    // 2. Sempre mantém backup compacto no user_metadata do Supabase Auth para funcionar
    //    entre dispositivos automaticamente sem exigir configuração manual no banco
    const compact = compressTrackingState(state);
    await sb.auth.updateUser({
      data: {
        ihih_tracking_v2: compact,
      },
    });
  } catch {
    // mantém estado local íntegro mesmo offline
  }
}

function scheduleRemoteSync(state: UserTrackingState): void {
  if (typeof window === 'undefined') return;
  if (remoteSyncTimer !== null) {
    window.clearTimeout(remoteSyncTimer);
  }
  remoteSyncTimer = window.setTimeout(() => {
    remoteSyncTimer = null;
    void pushTrackingStateToRemote(state);
  }, 450);
}

/**
 * Carrega o estado unificado de acompanhamento do perfil atual,
 * migrando marcações legadas do Modo Maratona e sincronizando com Supabase (multi-dispositivo).
 */
export async function loadUserTrackingState(
  profileId: string,
  seriesList: Series[]
): Promise<UserTrackingState> {
  let local = readLocalTrackingState(profileId);

  // Migra marcações anteriores salvas em ihih_marathon_watched_v1_<profileId>
  if (!local) {
    const legacy = loadLegacyMarathonWatched(profileId);
    const migrated: Record<string, string> = {};
    if (legacy.size > 0) {
      const byId = new Map(seriesList.map((s) => [s.id, s]));
      const now = new Date().toISOString();
      legacy.forEach((rawKey) => {
        const parsed = parseCanonicalEpisodeKey(rawKey);
        if (!parsed) return;
        const found = byId.get(parsed.showKey);
        const canonicalShow = found ? resolveCanonicalShowKey(found) : `series:${parsed.showKey}`;
        migrated[makeCanonicalEpisodeKey(canonicalShow, parsed.season, parsed.episode)] = now;
      });
    }
    local = {
      profileId,
      trackedSeriesIds: [],
      watchedCanonical: migrated,
      universeMarathons: {},
      updatedAt: Object.keys(migrated).length > 0 ? new Date().toISOString() : new Date(0).toISOString(),
    };
  }

  // Tenta carregar estado remoto do Supabase (se conectado)
  const sb = getSupabaseClient();
  let remote: UserTrackingState | null = null;

  if (sb) {
    try {
      const {
        data: { session },
      } = await sb.auth.getSession();

      if (session?.user && session.user.id === profileId) {
        if (supabaseTableAvailable !== false) {
          const { data, error } = await sb
            .from('user_tracking_state')
            .select('tracked_series_ids, watched_canonical, universe_marathons, updated_at')
            .eq('profile_id', profileId)
            .maybeSingle();

          if (!error && data) {
            supabaseTableAvailable = true;
            remote = {
              profileId,
              trackedSeriesIds: (data.tracked_series_ids as string[]) || [],
              watchedCanonical: (data.watched_canonical as Record<string, string>) || {},
              universeMarathons:
                (data.universe_marathons as Record<string, UniverseMarathonState>) || {},
              updatedAt: (data.updated_at as string) || new Date().toISOString(),
            };
          } else if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
            supabaseTableAvailable = false;
          }
        }

        if (!remote) {
          const meta = session.user.user_metadata?.ihih_tracking_v2 as
            | CompactTrackingPayload
            | undefined;
          if (meta && meta.v === 2) {
            remote = decompressTrackingState(profileId, meta);
          }
        }
      }
    } catch {
      // fallback silencioso para local
    }
  }

  let resolved: UserTrackingState;
  if (remote && remote.updatedAt > local.updatedAt) {
    resolved = remote;
  } else if (remote && local.updatedAt > remote.updatedAt) {
    resolved = local;
    void pushTrackingStateToRemote(local);
  } else {
    resolved = local;
  }

  writeLocalTrackingState(resolved);
  return resolved;
}

/**
 * Salva imediatamente no localStorage e agenda sincronização automática com o Supabase.
 */
export function persistTrackingState(state: UserTrackingState): UserTrackingState {
  const stamped: UserTrackingState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  writeLocalTrackingState(stamped);
  scheduleRemoteSync(stamped);
  return stamped;
}

// ============================================================================
// Operações Imutáveis sobre o Estado Unificado
// ============================================================================

export function toggleCanonicalEpisodeWatched(
  state: UserTrackingState,
  canonicalKey: string
): { nextState: UserTrackingState; isNowWatched: boolean } {
  const nextWatched = { ...state.watchedCanonical };
  const isNowWatched = !nextWatched[canonicalKey];
  if (isNowWatched) {
    nextWatched[canonicalKey] = new Date().toISOString();
  } else {
    delete nextWatched[canonicalKey];
  }
  return {
    nextState: persistTrackingState({
      ...state,
      watchedCanonical: nextWatched,
    }),
    isNowWatched,
  };
}

export function setCanonicalEpisodesWatchedBatch(
  state: UserTrackingState,
  canonicalKeys: string[],
  watched: boolean
): UserTrackingState {
  const nextWatched = { ...state.watchedCanonical };
  const now = new Date().toISOString();
  for (const key of canonicalKeys) {
    if (watched) {
      nextWatched[key] = nextWatched[key] || now;
    } else {
      delete nextWatched[key];
    }
  }
  return persistTrackingState({
    ...state,
    watchedCanonical: nextWatched,
  });
}

export function setSeriesTrackingEnabled(
  state: UserTrackingState,
  seriesId: string,
  enabled: boolean
): UserTrackingState {
  const current = new Set(state.trackedSeriesIds);
  if (enabled) {
    current.add(seriesId);
  } else {
    current.delete(seriesId);
  }
  return persistTrackingState({
    ...state,
    trackedSeriesIds: Array.from(current),
  });
}

export function updateUniverseMarathonState(
  state: UserTrackingState,
  universeId: string,
  patch: Partial<Pick<UniverseMarathonState, 'activeMode' | 'started'>>
): UserTrackingState {
  const prev = state.universeMarathons[universeId] || {
    universeId,
    activeMode: 'release' as UniverseViewingMode,
    started: false,
    updatedAt: new Date().toISOString(),
  };
  const nextItem: UniverseMarathonState = {
    ...prev,
    ...patch,
    startedAt:
      patch.started && !prev.startedAt ? new Date().toISOString() : prev.startedAt,
    updatedAt: new Date().toISOString(),
  };
  return persistTrackingState({
    ...state,
    universeMarathons: {
      ...state.universeMarathons,
      [universeId]: nextItem,
    },
  });
}

/**
 * Conta quantas marcações existem para uma chave canônica de série.
 */
export function countWatchedForShowKey(state: UserTrackingState, showKey: string): number {
  const prefix = `${showKey}::S`;
  let count = 0;
  for (const key of Object.keys(state.watchedCanonical)) {
    if (key.startsWith(prefix)) count += 1;
  }
  return count;
}

/**
 * Conta quantas marcações existem em todo um universo (e por série dentro dele).
 */
export function countWatchedForUniverse(
  state: UserTrackingState,
  universe: UniverseDefinition
): { total: number; affectedShows: { slug: string; name: string; count: number }[] } {
  const affectedShows: { slug: string; name: string; count: number }[] = [];
  let total = 0;
  for (const show of universe.shows) {
    const count = countWatchedForShowKey(state, show.slug);
    if (count > 0) {
      affectedShows.push({ slug: show.slug, name: show.name, count });
      total += count;
    }
  }
  return { total, affectedShows };
}

/**
 * Reinicia APENAS o progresso de uma série específica, sem afetar nenhuma outra série.
 */
export function resetSeriesProgress(
  state: UserTrackingState,
  series: Series
): { nextState: UserTrackingState; clearedCount: number } {
  const showKey = resolveCanonicalShowKey(series);
  const prefix = `${showKey}::S`;
  const nextWatched: Record<string, string> = {};
  let clearedCount = 0;

  for (const [key, val] of Object.entries(state.watchedCanonical)) {
    if (key.startsWith(prefix)) {
      clearedCount += 1;
    } else {
      nextWatched[key] = val;
    }
  }

  return {
    nextState: persistTrackingState({
      ...state,
      watchedCanonical: nextWatched,
    }),
    clearedCount,
  };
}

/**
 * Reinicia APENAS o progresso de um universo compartilhado específico (suas séries e maratona),
 * garantindo que outros universos e séries independentes permaneçam intactos.
 */
export function resetUniverseProgress(
  state: UserTrackingState,
  universe: UniverseDefinition
): { nextState: UserTrackingState; clearedCount: number } {
  const slugPrefixes = universe.shows.map((s) => `${s.slug}::S`);
  const nextWatched: Record<string, string> = {};
  let clearedCount = 0;

  for (const [key, val] of Object.entries(state.watchedCanonical)) {
    if (slugPrefixes.some((p) => key.startsWith(p))) {
      clearedCount += 1;
    } else {
      nextWatched[key] = val;
    }
  }

  const nextMarathons = { ...state.universeMarathons };
  if (nextMarathons[universe.id]) {
    nextMarathons[universe.id] = {
      ...nextMarathons[universe.id],
      started: false,
      startedAt: undefined,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    nextState: persistTrackingState({
      ...state,
      watchedCanonical: nextWatched,
      universeMarathons: nextMarathons,
    }),
    clearedCount,
  };
}

/**
 * Converte o mapa unificado `watchedCanonical` em um Set no formato `seriesId::S{s}E{e}`
 * consumido pelos Modos 5 e 6 do Sorteador, mantendo sincronia instantânea em todo o app!
 */
export function buildCatalogWatchedKeySet(
  watchedCanonical: Record<string, string>,
  seriesList: Series[]
): Set<string> {
  const result = new Set<string>();
  const seriesByCanonical = new Map<string, Series[]>();

  for (const s of seriesList) {
    const canonical = resolveCanonicalShowKey(s);
    const list = seriesByCanonical.get(canonical) || [];
    list.push(s);
    seriesByCanonical.set(canonical, list);
  }

  for (const key of Object.keys(watchedCanonical)) {
    const parsed = parseCanonicalEpisodeKey(key);
    if (!parsed) continue;
    const matches = seriesByCanonical.get(parsed.showKey);
    if (!matches) continue;
    for (const s of matches) {
      result.add(makeEpisodeWatchKey(s.id, parsed.season, parsed.episode));
    }
  }

  return result;
}

/**
 * Converte uma chave legada `seriesId::S{s}E{e}` (usada nos Modos 5 e 6)
 * para a chave canônica unificada.
 */
export function catalogWatchKeyToCanonical(
  catalogKey: string,
  seriesList: Series[]
): string | null {
  const parsed = parseCanonicalEpisodeKey(catalogKey);
  if (!parsed) return null;
  const found = seriesList.find((s) => s.id === parsed.showKey);
  if (!found) return null;
  const canonicalShow = resolveCanonicalShowKey(found);
  return makeCanonicalEpisodeKey(canonicalShow, parsed.season, parsed.episode);
}

/**
 * Importa uma série pertencente a um universo compartilhado diretamente para o catálogo pessoal
 * do usuário usando os dados reais verificados do dataset (temporadas, episódios, títulos e datas).
 */
export async function addUniverseShowToCatalog(
  profileId: string,
  universeId: string,
  showDef: UniverseShowDefinition
): Promise<Series> {
  const dataset = await loadUniverseRawDataset(universeId);
  const rawEps = dataset.shows[showDef.slug] || [];

  const seasonCountMap = new Map<number, number>();
  const episodes: Episode[] = rawEps.map(([season, epNum, title, airDate, , runtime]) => {
    seasonCountMap.set(season, Math.max(seasonCountMap.get(season) || 0, epNum));
    return {
      season_number: season,
      episode_number: epNum,
      title,
      title_en: title,
      synopsis: '',
      synopsis_en: '',
      festive_tags: detectFestiveTags(title, '', title, ''),
      is_supreme_comfort: false,
      personal_note: '',
      runtime: runtime || showDef.avgRuntime,
      air_date: airDate || undefined,
    };
  });

  const seasons: Season[] = Array.from(seasonCountMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([seasonNumber, episodeCount]) => ({
      season_number: seasonNumber,
      episode_count: episodeCount,
      name: `Temporada ${seasonNumber}`,
    }));

  return saveSeries({
    profile_id: profileId,
    tmdb_id: showDef.tmdbId,
    name: showDef.name,
    original_name: showDef.originalName,
    genres: [...showDef.genres],
    moods: [...showDef.moods],
    duration_category: showDef.durationCategory,
    avg_runtime: showDef.avgRuntime,
    streaming_providers: [...showDef.defaultStreamingBR],
    is_active: true,
    total_seasons: Math.max(1, seasons.length),
    tmdb_synced: false,
    seasons:
      seasons.length > 0
        ? seasons
        : [{ season_number: 1, episode_count: 1, name: 'Temporada 1' }],
    episodes,
  });
}

export { createEmptyTrackingState };
