import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getAppConfig, isSupabaseConfigured, isTmdbConfigured } from './config';
import { fetchFullSeriesFromTmdb, findBestTmdbMatch } from './tmdb';
import {
  AVATAR_COLORS,
  buildSeasonsAndEpisodesFromSeed,
  JESSICA_INITIAL_SERIES,
  MAX_PROFILES,
} from '../constants/catalog';
import type {
  DrawHistoryItem,
  Episode,
  FestiveTag,
  MoodTag,
  Profile,
  Season,
  Series,
  SyncProgress,
} from '../types';

const LOCAL_PROFILES_KEY = 'mcz_local_profiles_v1';
const LOCAL_SERIES_KEY = 'mcz_local_series_v1';
const LOCAL_HISTORY_KEY = 'mcz_local_history_v1';
const LOCAL_SESSION_KEY = 'mcz_local_session_v1';

interface LocalProfileRecord extends Profile {
  pinHash: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getAppConfig();
  if (!isSupabaseConfigured(cfg)) {
    cachedClient = null;
    cachedClientKey = '';
    return null;
  }
  const key = `${cfg.supabaseUrl}::${cfg.supabaseAnonKey}`;
  if (!cachedClient || cachedClientKey !== key) {
    cachedClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    cachedClientKey = key;
  }
  return cachedClient;
}

export function resetSupabaseClient(): void {
  cachedClient = null;
  cachedClientKey = '';
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mcz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]/g, '');
}

function usernameToAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@comfortzone.app`;
}

/**
 * Garante compatibilidade com o mínimo de 6 caracteres do Supabase Auth
 * permitindo PINs curtos (ex: 4 dígitos) de forma transparente para o usuário.
 */
function normalizeAuthPassword(pin: string): string {
  const clean = pin.trim();
  return clean.length >= 6 ? clean : `mcz_pin_${clean}`;
}

function hashLocalPin(pin: string): string {
  return btoa(unescape(encodeURIComponent(`mcz::${pin.trim()}`)));
}

function sortSeriesAlpha(list: Series[]): Series[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

// ============================================================================
// LOCAL PREVIEW MODE HELPERS (fallback automático antes de conectar Supabase)
// ============================================================================

function ensureLocalSeeded(): void {
  const existingProfiles = localStorage.getItem(LOCAL_PROFILES_KEY);
  if (existingProfiles) return;

  const jessicaId = 'profile-jessica-default';
  const jessicaProfile: LocalProfileRecord = {
    id: jessicaId,
    username: 'jessica',
    display_name: 'Jéssica',
    avatar_color: AVATAR_COLORS[0].bg,
    created_at: new Date().toISOString(),
    pinHash: hashLocalPin('1234'),
  };

  const initialSeries: Series[] = JESSICA_INITIAL_SERIES.map((seed) => {
    const { seasons, episodes } = buildSeasonsAndEpisodesFromSeed(seed);
    const id = generateId();
    return {
      id,
      profile_id: jessicaId,
      tmdb_id: null,
      name: seed.name,
      original_name: seed.originalName,
      genres: [...seed.genres],
      moods: [...seed.moods],
      duration_category: seed.durationCategory,
      avg_runtime: seed.avgRuntime,
      streaming_providers: [...seed.streamingProviders],
      is_active: true,
      total_seasons: seasons.length,
      tmdb_synced: false,
      seasons: seasons.map((s) => ({ ...s, series_id: id })),
      episodes: episodes.map((e) => ({ ...e, id: generateId(), series_id: id })),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  });

  localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify([jessicaProfile]));
  localStorage.setItem(LOCAL_SERIES_KEY, JSON.stringify(initialSeries));
  localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify([]));
}

function readLocalProfiles(): LocalProfileRecord[] {
  ensureLocalSeeded();
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PROFILES_KEY) || '[]') as LocalProfileRecord[];
  } catch {
    return [];
  }
}

function writeLocalProfiles(profiles: LocalProfileRecord[]): void {
  localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
}

function readLocalSeries(): Series[] {
  ensureLocalSeeded();
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SERIES_KEY) || '[]') as Series[];
  } catch {
    return [];
  }
}

function writeLocalSeries(series: Series[]): void {
  localStorage.setItem(LOCAL_SERIES_KEY, JSON.stringify(series));
}

function readLocalHistory(): DrawHistoryItem[] {
  ensureLocalSeeded();
  try {
    return JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]') as DrawHistoryItem[];
  } catch {
    return [];
  }
}

function writeLocalHistory(history: DrawHistoryItem[]): void {
  localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(history));
}

// ============================================================================
// PUBLIC UNIFIED API (Supabase + Local Fallback)
// ============================================================================

export async function listProfiles(): Promise<Profile[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('profiles')
      .select('id, username, display_name, avatar_color, created_at')
      .order('created_at', { ascending: true });
    if (error) throw new Error(`Erro ao carregar perfis no Supabase: ${error.message}`);
    return (data || []) as Profile[];
  }

  return readLocalProfiles().map(({ pinHash: _unused, ...p }) => p);
}

export async function getCurrentSessionProfile(): Promise<Profile | null> {
  const sb = getSupabaseClient();
  if (sb) {
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (!session?.user) return null;
    const { data } = await sb
      .from('profiles')
      .select('id, username, display_name, avatar_color, created_at')
      .eq('id', session.user.id)
      .maybeSingle();
    return (data as Profile | null) || null;
  }

  ensureLocalSeeded();
  const activeId = localStorage.getItem(LOCAL_SESSION_KEY);
  if (!activeId) return null;
  const found = readLocalProfiles().find((p) => p.id === activeId);
  if (!found) return null;
  const { pinHash: _unused, ...profile } = found;
  return profile;
}

export async function signInProfile(username: string, pin: string): Promise<Profile> {
  const norm = normalizeUsername(username);
  if (!norm) throw new Error('Informe um nome de usuário válido.');
  if (pin.trim().length < 4) throw new Error('A senha/PIN deve ter pelo menos 4 caracteres.');

  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({
      email: usernameToAuthEmail(norm),
      password: normalizeAuthPassword(pin),
    });
    if (error || !data.user) {
      throw new Error('Usuário ou Senha/PIN incorretos.');
    }
    const { data: profile, error: profErr } = await sb
      .from('profiles')
      .select('id, username, display_name, avatar_color, created_at')
      .eq('id', data.user.id)
      .single();
    if (profErr || !profile) {
      throw new Error('Perfil não encontrado no banco de dados.');
    }
    return profile as Profile;
  }

  const profiles = readLocalProfiles();
  const match = profiles.find((p) => p.username === norm);
  if (!match || match.pinHash !== hashLocalPin(pin)) {
    throw new Error('Usuário ou Senha/PIN incorretos.');
  }
  localStorage.setItem(LOCAL_SESSION_KEY, match.id);
  const { pinHash: _unused, ...profile } = match;
  return profile;
}

export async function createProfile(input: {
  displayName: string;
  username: string;
  pin: string;
  avatarColor: string;
  seedJessicaCatalog?: boolean;
}): Promise<Profile> {
  const displayName = input.displayName.trim();
  const norm = normalizeUsername(input.username);
  const pin = input.pin.trim();

  if (!displayName) throw new Error('Informe o nome do perfil.');
  if (norm.length < 2) throw new Error('O usuário deve ter pelo menos 2 letras ou números.');
  if (pin.length < 4) throw new Error('A senha/PIN deve ter no mínimo 4 caracteres.');

  const existing = await listProfiles();
  if (existing.length >= MAX_PROFILES) {
    throw new Error(`Limite máximo de ${MAX_PROFILES} perfis atingido.`);
  }
  if (existing.some((p) => p.username === norm)) {
    throw new Error('Este nome de usuário já está em uso.');
  }

  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb.auth.signUp({
      email: usernameToAuthEmail(norm),
      password: normalizeAuthPassword(pin),
    });
    if (error) {
      throw new Error(`Erro ao criar perfil no Supabase: ${error.message}`);
    }
    if (!data.user) {
      throw new Error('Não foi possível criar o usuário no Supabase.');
    }
    if (!data.session) {
      throw new Error(
        'Desative "Confirm email" em Authentication -> Providers -> Email no painel do Supabase para permitir login imediato com Usuário e PIN.'
      );
    }

    const { data: created, error: insertErr } = await sb
      .from('profiles')
      .insert({
        id: data.user.id,
        username: norm,
        display_name: displayName,
        avatar_color: input.avatarColor,
      })
      .select('id, username, display_name, avatar_color, created_at')
      .single();

    if (insertErr || !created) {
      throw new Error(`Erro ao salvar perfil: ${insertErr?.message || 'erro desconhecido'}`);
    }

    if (input.seedJessicaCatalog) {
      await seedJessicaInitialCatalog(created.id);
    }
    return created as Profile;
  }

  const newRecord: LocalProfileRecord = {
    id: generateId(),
    username: norm,
    display_name: displayName,
    avatar_color: input.avatarColor,
    created_at: new Date().toISOString(),
    pinHash: hashLocalPin(pin),
  };

  const all = readLocalProfiles();
  writeLocalProfiles([...all, newRecord]);
  localStorage.setItem(LOCAL_SESSION_KEY, newRecord.id);

  if (input.seedJessicaCatalog) {
    await seedJessicaInitialCatalog(newRecord.id);
  }

  const { pinHash: _unused, ...profile } = newRecord;
  return profile;
}

export async function signOut(): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    await sb.auth.signOut();
  }
  localStorage.removeItem(LOCAL_SESSION_KEY);
}

export async function listSeriesByProfile(profileId: string): Promise<Series[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data: seriesRows, error } = await sb
      .from('series')
      .select('*')
      .eq('profile_id', profileId)
      .order('name', { ascending: true });

    if (error) throw new Error(`Erro ao carregar séries: ${error.message}`);
    if (!seriesRows || seriesRows.length === 0) return [];

    const seriesIds = seriesRows.map((s) => s.id as string);

    // Paginação em lotes de 1000 para superar o limite padrão do Supabase PostgREST
    // (as 29 séries têm ~4.900 episódios no total)
    const PAGE_SIZE = 1000;

    const seasonRows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error: sErr } = await sb
        .from('seasons')
        .select('*')
        .in('series_id', seriesIds)
        .order('series_id', { ascending: true })
        .order('season_number', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (sErr) throw new Error(`Erro ao carregar temporadas: ${sErr.message}`);
      if (!data || data.length === 0) break;
      seasonRows.push(...data);
      if (data.length < PAGE_SIZE) break;
    }

    const episodeRows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error: eErr } = await sb
        .from('episodes')
        .select('*')
        .in('series_id', seriesIds)
        .order('series_id', { ascending: true })
        .order('season_number', { ascending: true })
        .order('episode_number', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (eErr) throw new Error(`Erro ao carregar episódios: ${eErr.message}`);
      if (!data || data.length === 0) break;
      episodeRows.push(...data);
      if (data.length < PAGE_SIZE) break;
    }

    const seasonsBySeries = new Map<string, Season[]>();
    seasonRows.forEach((s) => {
      const sid = s.series_id as string;
      const list = seasonsBySeries.get(sid) || [];
      list.push(s as unknown as Season);
      seasonsBySeries.set(sid, list);
    });

    const episodesBySeries = new Map<string, Episode[]>();
    episodeRows.forEach((e) => {
      const sid = e.series_id as string;
      const list = episodesBySeries.get(sid) || [];
      list.push({
        ...(e as unknown as Episode),
        festive_tags: ((e.festive_tags as FestiveTag[]) || []) as FestiveTag[],
        personal_note: (e.personal_note as string) || '',
      });
      episodesBySeries.set(sid, list);
    });

    const assembled: Series[] = seriesRows.map((row) => ({
      id: row.id,
      profile_id: row.profile_id,
      tmdb_id: row.tmdb_id,
      name: row.name,
      original_name: row.original_name || '',
      genres: (row.genres || []) as string[],
      moods: (row.moods || []) as MoodTag[],
      duration_category: row.duration_category === '20' ? '20' : '45',
      avg_runtime: row.avg_runtime || 45,
      streaming_providers: (row.streaming_providers || []) as string[],
      is_active: Boolean(row.is_active),
      total_seasons: row.total_seasons || 1,
      tmdb_synced: Boolean(row.tmdb_synced),
      seasons: seasonsBySeries.get(row.id) || [],
      episodes: episodesBySeries.get(row.id) || [],
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    return sortSeriesAlpha(assembled);
  }

  const all = readLocalSeries().filter((s) => s.profile_id === profileId);
  return sortSeriesAlpha(all);
}

export async function saveSeries(
  seriesInput: Omit<Series, 'id'> & { id?: string }
): Promise<Series> {
  const sb = getSupabaseClient();

  if (sb) {
    let seriesId = seriesInput.id;
    const payload = {
      profile_id: seriesInput.profile_id,
      tmdb_id: seriesInput.tmdb_id,
      name: seriesInput.name.trim(),
      original_name: seriesInput.original_name || seriesInput.name.trim(),
      genres: seriesInput.genres,
      moods: seriesInput.moods,
      duration_category: seriesInput.duration_category,
      avg_runtime: seriesInput.avg_runtime,
      streaming_providers: seriesInput.streaming_providers,
      is_active: seriesInput.is_active,
      total_seasons: seriesInput.total_seasons,
      tmdb_synced: Boolean(seriesInput.tmdb_synced),
    };

    if (seriesId) {
      const { error } = await sb.from('series').update(payload).eq('id', seriesId);
      if (error) throw new Error(`Erro ao atualizar série: ${error.message}`);
    } else {
      const { data, error } = await sb.from('series').insert(payload).select('id').single();
      if (error || !data) throw new Error(`Erro ao criar série: ${error?.message}`);
      seriesId = data.id as string;
    }

    // Recria temporadas e episódios atualizados de forma limpa (deduplicando chaves)
    const uniqueSeasons = Array.from(
      new Map(
        seriesInput.seasons
          .filter((s) => s.season_number >= 1)
          .map((s) => [s.season_number, s])
      ).values()
    );

    await sb.from('seasons').delete().eq('series_id', seriesId);
    if (uniqueSeasons.length > 0) {
      const { error: sErr } = await sb.from('seasons').insert(
        uniqueSeasons.map((s) => ({
          series_id: seriesId,
          season_number: s.season_number,
          episode_count: Math.max(0, s.episode_count),
          name: s.name || `Temporada ${s.season_number}`,
        }))
      );
      if (sErr) throw new Error(`Erro ao salvar temporadas: ${sErr.message}`);
    }

    const uniqueEpisodes = Array.from(
      new Map(
        seriesInput.episodes
          .filter((ep) => ep.season_number >= 1 && ep.episode_number >= 1)
          .map((ep) => [`${ep.season_number}-${ep.episode_number}`, ep])
      ).values()
    );

    await sb.from('episodes').delete().eq('series_id', seriesId);
    if (uniqueEpisodes.length > 0) {
      const BATCH_SIZE = 200;
      for (let i = 0; i < uniqueEpisodes.length; i += BATCH_SIZE) {
        const batch = uniqueEpisodes.slice(i, i + BATCH_SIZE).map((ep) => ({
          series_id: seriesId,
          season_number: ep.season_number,
          episode_number: ep.episode_number,
          title: ep.title,
          title_en: ep.title_en || '',
          synopsis: ep.synopsis || '',
          synopsis_en: ep.synopsis_en || '',
          festive_tags: ep.festive_tags || [],
          is_supreme_comfort: Boolean(ep.is_supreme_comfort),
          personal_note: ep.personal_note || '',
        }));
        const { error: eErr } = await sb.from('episodes').insert(batch);
        if (eErr) throw new Error(`Erro ao salvar episódios: ${eErr.message}`);
      }
    }

    return {
      ...seriesInput,
      id: seriesId,
      seasons: seriesInput.seasons.map((s) => ({ ...s, series_id: seriesId })),
      episodes: seriesInput.episodes.map((e) => ({ ...e, series_id: seriesId })),
    };
  }

  const all = readLocalSeries();
  const id = seriesInput.id || generateId();
  const saved: Series = {
    ...seriesInput,
    id,
    name: seriesInput.name.trim(),
    seasons: seriesInput.seasons.map((s) => ({ ...s, series_id: id })),
    episodes: seriesInput.episodes.map((e) => ({
      ...e,
      id: e.id || generateId(),
      series_id: id,
    })),
    updated_at: new Date().toISOString(),
    created_at: seriesInput.created_at || new Date().toISOString(),
  };

  const idx = all.findIndex((item) => item.id === id);
  if (idx >= 0) {
    all[idx] = saved;
  } else {
    all.push(saved);
  }
  writeLocalSeries(all);
  return saved;
}

export async function toggleSeriesActive(seriesId: string, isActive: boolean): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('series').update({ is_active: isActive }).eq('id', seriesId);
    if (error) throw new Error(`Erro ao atualizar status da série: ${error.message}`);
    return;
  }

  const all = readLocalSeries();
  const updated = all.map((s) => (s.id === seriesId ? { ...s, is_active: isActive } : s));
  writeLocalSeries(updated);
}

export async function deleteSeries(seriesId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('series').delete().eq('id', seriesId);
    if (error) throw new Error(`Erro ao excluir série: ${error.message}`);
    return;
  }

  const all = readLocalSeries().filter((s) => s.id !== seriesId);
  writeLocalSeries(all);
}

export async function updateEpisodeQuick(
  seriesId: string,
  seasonNumber: number,
  episodeNumber: number,
  patch: Partial<Pick<Episode, 'is_supreme_comfort' | 'personal_note' | 'festive_tags'>>
): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb
      .from('episodes')
      .update(patch)
      .eq('series_id', seriesId)
      .eq('season_number', seasonNumber)
      .eq('episode_number', episodeNumber);
    if (error) throw new Error(`Erro ao atualizar episódio: ${error.message}`);
    return;
  }

  const all = readLocalSeries();
  const updated = all.map((s) => {
    if (s.id !== seriesId) return s;
    return {
      ...s,
      episodes: s.episodes.map((ep) =>
        ep.season_number === seasonNumber && ep.episode_number === episodeNumber
          ? { ...ep, ...patch }
          : ep
      ),
    };
  });
  writeLocalSeries(updated);
}

/**
 * Copia uma série inteira de outro perfil para o perfil atual em 1 clique,
 * preservando todas as correções de temporadas, episódios, plataformas e tags festivas.
 */
export async function copySeriesFromProfile(
  sourceSeries: Series,
  targetProfileId: string
): Promise<Series> {
  const sb = getSupabaseClient();
  if (sb) {
    // Tenta RPC atômica primeiro
    const { data: newId, error: rpcError } = await sb.rpc('copy_series_from_profile', {
      p_source_series_id: sourceSeries.id,
    });
    if (!rpcError && newId) {
      const targetCatalog = await listSeriesByProfile(targetProfileId);
      const copied = targetCatalog.find((s) => s.id === newId);
      if (copied) return copied;
    }
    // Fallback direto caso o RPC ainda não tenha sido criado
    return saveSeries({
      profile_id: targetProfileId,
      tmdb_id: sourceSeries.tmdb_id,
      name: sourceSeries.name,
      original_name: sourceSeries.original_name,
      genres: [...sourceSeries.genres],
      moods: [...sourceSeries.moods],
      duration_category: sourceSeries.duration_category,
      avg_runtime: sourceSeries.avg_runtime,
      streaming_providers: [...sourceSeries.streaming_providers],
      is_active: true,
      total_seasons: sourceSeries.total_seasons,
      tmdb_synced: sourceSeries.tmdb_synced,
      seasons: sourceSeries.seasons.map((s) => ({
        season_number: s.season_number,
        episode_count: s.episode_count,
        name: s.name,
      })),
      episodes: sourceSeries.episodes.map((e) => ({
        season_number: e.season_number,
        episode_number: e.episode_number,
        title: e.title,
        title_en: e.title_en,
        synopsis: e.synopsis,
        synopsis_en: e.synopsis_en,
        festive_tags: [...e.festive_tags],
        is_supreme_comfort: false,
        personal_note: '',
      })),
    });
  }

  return saveSeries({
    profile_id: targetProfileId,
    tmdb_id: sourceSeries.tmdb_id,
    name: sourceSeries.name,
    original_name: sourceSeries.original_name,
    genres: [...sourceSeries.genres],
    moods: [...sourceSeries.moods],
    duration_category: sourceSeries.duration_category,
    avg_runtime: sourceSeries.avg_runtime,
    streaming_providers: [...sourceSeries.streaming_providers],
    is_active: true,
    total_seasons: sourceSeries.total_seasons,
    tmdb_synced: sourceSeries.tmdb_synced,
    seasons: sourceSeries.seasons.map((s) => ({
      season_number: s.season_number,
      episode_count: s.episode_count,
      name: s.name,
    })),
    episodes: sourceSeries.episodes.map((e) => ({
      season_number: e.season_number,
      episode_number: e.episode_number,
      title: e.title,
      title_en: e.title_en,
      synopsis: e.synopsis,
      synopsis_en: e.synopsis_en,
      festive_tags: [...e.festive_tags],
      is_supreme_comfort: false,
      personal_note: '',
    })),
  });
}

export async function getDrawHistory(profileId: string): Promise<DrawHistoryItem[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('draw_history')
      .select('*')
      .eq('profile_id', profileId)
      .order('drawn_at', { ascending: false })
      .limit(5);
    if (error) throw new Error(`Erro ao carregar histórico: ${error.message}`);
    return (data || []).map((row) => ({
      ...(row as DrawHistoryItem),
      streaming_providers: (row.streaming_providers || []) as string[],
      festive_tags: (row.festive_tags || []) as FestiveTag[],
    }));
  }

  return readLocalHistory()
    .filter((h) => h.profile_id === profileId)
    .sort((a, b) => new Date(b.drawn_at).getTime() - new Date(a.drawn_at).getTime())
    .slice(0, 5);
}

export async function recordDraw(
  profileId: string,
  item: Omit<DrawHistoryItem, 'id' | 'profile_id' | 'drawn_at'>
): Promise<DrawHistoryItem[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('draw_history').insert({
      profile_id: profileId,
      series_id: item.series_id,
      series_name: item.series_name,
      season_number: item.season_number,
      episode_number: item.episode_number,
      episode_title: item.episode_title,
      synopsis: item.synopsis,
      personal_note: item.personal_note,
      streaming_providers: item.streaming_providers,
      festive_tags: item.festive_tags,
      duration_category: item.duration_category,
      is_supreme_comfort: item.is_supreme_comfort,
      mode_used: item.mode_used,
    });
    if (error) throw new Error(`Erro ao salvar sorteio no histórico: ${error.message}`);
    return getDrawHistory(profileId);
  }

  const all = readLocalHistory();
  const newItem: DrawHistoryItem = {
    ...item,
    id: generateId(),
    profile_id: profileId,
    drawn_at: new Date().toISOString(),
  };

  const others = all.filter((h) => h.profile_id !== profileId);
  const mine = [newItem, ...all.filter((h) => h.profile_id === profileId)].slice(0, 5);
  writeLocalHistory([...others, ...mine]);
  return mine;
}

export async function clearDrawHistory(profileId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('draw_history').delete().eq('profile_id', profileId);
    if (error) throw new Error(`Erro ao limpar histórico: ${error.message}`);
    return;
  }

  const others = readLocalHistory().filter((h) => h.profile_id !== profileId);
  writeLocalHistory(others);
}

/**
 * Popula o catálogo inicial de 29 séries para o perfil da Jéssica.
 * Usa dados base imediatos (instantâneo) — podendo em seguida ser enriquecido ao vivo pelo TMDB.
 */
export async function seedJessicaInitialCatalog(profileId: string): Promise<void> {
  const existing = await listSeriesByProfile(profileId);
  const existingNames = new Set(existing.map((s) => s.name.toLowerCase()));

  for (const seed of JESSICA_INITIAL_SERIES) {
    if (existingNames.has(seed.name.toLowerCase())) continue;
    const { seasons, episodes } = buildSeasonsAndEpisodesFromSeed(seed);
    await saveSeries({
      profile_id: profileId,
      tmdb_id: null,
      name: seed.name,
      original_name: seed.originalName,
      genres: [...seed.genres],
      moods: [...seed.moods],
      duration_category: seed.durationCategory,
      avg_runtime: seed.avgRuntime,
      streaming_providers: [...seed.streamingProviders],
      is_active: true,
      total_seasons: seasons.length,
      tmdb_synced: false,
      seasons,
      episodes,
    });
  }
}

/**
 * Sincroniza ao vivo com a API do TMDB todas as séries do catálogo atual
 * (ou cria/atualiza as 29 séries da Jéssica), preservando favoritos ★, notas pessoais
 * e tags festivas adicionadas manualmente.
 */
export async function syncCatalogWithTmdb(
  profileId: string,
  onProgress?: (progress: SyncProgress) => void
): Promise<{ syncedCount: number; failedNames: string[] }> {
  if (!isTmdbConfigured()) {
    throw new Error('Configure sua chave da API do TMDB nas Configurações antes de sincronizar.');
  }

  const currentSeries = await listSeriesByProfile(profileId);
  const seedByName = new Map(JESSICA_INITIAL_SERIES.map((s) => [s.name.toLowerCase(), s]));

  let syncedCount = 0;
  const failedNames: string[] = [];

  for (let i = 0; i < currentSeries.length; i++) {
    const s = currentSeries[i];
    onProgress?.({
      current: i + 1,
      total: currentSeries.length,
      currentSeriesName: s.name,
      status: `Consultando TMDB e streamings BR para ${s.name}...`,
    });

    try {
      const seedMeta = seedByName.get(s.name.toLowerCase());
      let tmdbId = s.tmdb_id;

      if (!tmdbId) {
        const match = await findBestTmdbMatch(
          seedMeta?.tmdbQuery || s.original_name || s.name,
          seedMeta?.firstAirYear
        );
        if (!match) {
          failedNames.push(s.name);
          continue;
        }
        tmdbId = match.id;
      }

      const imported = await fetchFullSeriesFromTmdb(tmdbId, {
        preferredName: s.name,
        preferredMoods: s.moods.length > 0 ? s.moods : seedMeta?.moods,
      });

      // Preserva favoritos, notas pessoais e tags manuais existentes
      const existingEpMap = new Map(
        s.episodes.map((e) => [`${e.season_number}-${e.episode_number}`, e])
      );

      const mergedEpisodes: Episode[] = imported.episodes.map((ep) => {
        const prev = existingEpMap.get(`${ep.season_number}-${ep.episode_number}`);
        if (!prev) return ep;
        return {
          ...ep,
          festive_tags: Array.from(new Set<FestiveTag>([...ep.festive_tags, ...prev.festive_tags])),
          is_supreme_comfort: prev.is_supreme_comfort,
          personal_note: prev.personal_note,
        };
      });

      await saveSeries({
        ...s,
        tmdb_id: imported.tmdb_id,
        original_name: imported.original_name,
        genres: imported.genres.length > 0 ? imported.genres : s.genres,
        moods: imported.moods,
        duration_category: imported.duration_category,
        avg_runtime: imported.avg_runtime,
        streaming_providers: imported.streaming_providers,
        total_seasons: imported.total_seasons,
        tmdb_synced: true,
        seasons: imported.seasons,
        episodes: mergedEpisodes,
      });

      syncedCount += 1;
    } catch {
      failedNames.push(s.name);
    }
  }

  return { syncedCount, failedNames };
}
