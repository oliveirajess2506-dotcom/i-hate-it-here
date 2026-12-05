import { getAppConfig } from './config';
import type { DurationCategory, Episode, MoodTag, Season, TmdbSearchResult } from '../types';
import { classifyDuration, detectFestiveTags, inferMoodsFromGenres } from '../utils/festiveDetector';

const TMDB_BASE = 'https://api.themoviedb.org/3';

interface TmdbTvDetails {
  id: number;
  name: string;
  original_name: string;
  first_air_date?: string;
  episode_run_time?: number[];
  last_episode_to_air?: { runtime?: number | null };
  genres?: { id: number; name: string }[];
  number_of_seasons?: number;
  seasons?: {
    season_number: number;
    episode_count: number;
    name: string;
  }[];
}

interface TmdbSeasonResponse {
  season_number: number;
  name?: string;
  episodes?: {
    episode_number: number;
    name?: string;
    overview?: string;
    runtime?: number | null;
    air_date?: string | null;
  }[];
}

interface TmdbWatchProvidersResponse {
  results?: {
    BR?: {
      flatrate?: {
        provider_id: number;
        provider_name: string;
      }[];
    };
  };
}

function normalizeProviderName(raw: string): string {
  const map: Record<string, string> = {
    'Amazon Prime Video': 'Prime Video',
    'Disney Plus': 'Disney+',
    'Paramount Plus': 'Paramount+',
    'Apple TV Plus': 'Apple TV+',
    'HBO Max': 'Max',
    'Max Amazon Channel': 'Max',
    'Paramount+ Amazon Channel': 'Paramount+',
    'Paramount Plus Apple TV Channel ': 'Paramount+',
    'Universal+ Amazon Channel': 'Universal+',
    'MGM+ Apple TV Channel': 'MGM+',
    'Netflix basic with Ads': 'Netflix',
    'Netflix Standard with Ads': 'Netflix',
  };
  const trimmed = raw.trim();
  return map[trimmed] || trimmed;
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const { tmdbApiKey } = getAppConfig();
  if (!tmdbApiKey) {
    throw new Error('Chave da API do TMDB não configurada.');
  }

  const url = new URL(`${TMDB_BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const isBearerToken = tmdbApiKey.length > 50 || tmdbApiKey.startsWith('eyJ');
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (isBearerToken) {
    headers.Authorization = `Bearer ${tmdbApiKey}`;
  } else {
    url.searchParams.set('api_key', tmdbApiKey);
  }

  const response = await fetch(url.toString(), { headers });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Chave do TMDB inválida ou expirada (401). Verifique nas Configurações.');
    }
    throw new Error(`Erro ao consultar TMDB (${response.status}).`);
  }
  return (await response.json()) as T;
}

export async function searchTvShows(query: string): Promise<TmdbSearchResult[]> {
  if (!query.trim()) return [];
  const data = await tmdbFetch<{ results?: TmdbSearchResult[] }>('/search/tv', {
    query: query.trim(),
    language: 'pt-BR',
    include_adult: 'false',
  });
  return data.results || [];
}

export async function findBestTmdbMatch(
  query: string,
  firstAirYear?: number
): Promise<TmdbSearchResult | null> {
  const params: Record<string, string> = {
    query,
    language: 'pt-BR',
    include_adult: 'false',
  };
  if (firstAirYear) {
    params.first_air_date_year = String(firstAirYear);
  }
  let data = await tmdbFetch<{ results?: TmdbSearchResult[] }>('/search/tv', params);
  if (!data.results || data.results.length === 0) {
    // Fallback sem filtro de ano
    data = await tmdbFetch<{ results?: TmdbSearchResult[] }>('/search/tv', {
      query,
      language: 'pt-BR',
      include_adult: 'false',
    });
  }
  if (!data.results || data.results.length === 0) return null;

  if (firstAirYear) {
    const exactYear = data.results.find((r) => r.first_air_date?.startsWith(String(firstAirYear)));
    if (exactYear) return exactYear;
  }
  return data.results[0];
}

export interface TmdbImportedSeriesData {
  tmdb_id: number;
  name: string;
  original_name: string;
  genres: string[];
  moods: MoodTag[];
  duration_category: DurationCategory;
  avg_runtime: number;
  streaming_providers: string[];
  total_seasons: number;
  seasons: Season[];
  episodes: Episode[];
}

export async function fetchFullSeriesFromTmdb(
  tmdbId: number,
  options?: {
    preferredName?: string;
    preferredMoods?: MoodTag[];
    onSeasonProgress?: (done: number, total: number) => void;
  }
): Promise<TmdbImportedSeriesData> {
  const [details, providersRes] = await Promise.all([
    tmdbFetch<TmdbTvDetails>(`/tv/${tmdbId}`, { language: 'pt-BR' }),
    tmdbFetch<TmdbWatchProvidersResponse>(`/tv/${tmdbId}/watch/providers`),
  ]);

  // Provedores de streaming no Brasil (região "BR", categoria "flatrate")
  const brFlatrate = providersRes.results?.BR?.flatrate || [];
  const streamingProviders = Array.from(
    new Set(brFlatrate.map((p) => normalizeProviderName(p.provider_name)).filter(Boolean))
  );

  // Temporadas regulares (ignora Temporada 0 / Especiais)
  const rawSeasons = (details.seasons || [])
    .filter((s) => s.season_number >= 1 && s.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);

  const seasons: Season[] = [];
  const episodes: Episode[] = [];
  const collectedRuntimes: number[] = [...(details.episode_run_time || [])];
  if (details.last_episode_to_air?.runtime) {
    collectedRuntimes.push(details.last_episode_to_air.runtime);
  }

  // Busca episódios em lotes de 3 temporadas (PT-BR + EN-US para detecção festiva bilíngue)
  const CHUNK_SIZE = 3;
  let completed = 0;

  for (let i = 0; i < rawSeasons.length; i += CHUNK_SIZE) {
    const chunk = rawSeasons.slice(i, i + CHUNK_SIZE);
    const chunkResults = await Promise.all(
      chunk.map(async (s) => {
        const [ptSeason, enSeason] = await Promise.all([
          tmdbFetch<TmdbSeasonResponse>(`/tv/${tmdbId}/season/${s.season_number}`, {
            language: 'pt-BR',
          }).catch(() => ({ season_number: s.season_number, episodes: [] }) as TmdbSeasonResponse),
          tmdbFetch<TmdbSeasonResponse>(`/tv/${tmdbId}/season/${s.season_number}`, {
            language: 'en-US',
          }).catch(() => ({ season_number: s.season_number, episodes: [] }) as TmdbSeasonResponse),
        ]);
        return { seasonMeta: s, ptSeason, enSeason };
      })
    );

    for (const { seasonMeta, ptSeason, enSeason } of chunkResults) {
      const ptEps = ptSeason.episodes || [];
      const enEps = enSeason.episodes || [];
      const enByNum = new Map(enEps.map((e) => [e.episode_number, e]));
      const epList = ptEps.length >= enEps.length ? ptEps : enEps;

      seasons.push({
        season_number: seasonMeta.season_number,
        episode_count: epList.length || seasonMeta.episode_count,
        name: seasonMeta.name || `Temporada ${seasonMeta.season_number}`,
      });

      for (const ep of epList) {
        const ptEp = ptEps.find((e) => e.episode_number === ep.episode_number);
        const enEp = enByNum.get(ep.episode_number);

        const titlePt = (ptEp?.name || '').trim();
        const titleEn = (enEp?.name || '').trim();
        const synopsisPt = (ptEp?.overview || '').trim();
        const synopsisEn = (enEp?.overview || '').trim();

        const runtime = ptEp?.runtime || enEp?.runtime;
        if (runtime && runtime > 0) {
          collectedRuntimes.push(runtime);
        }

        const airDate = (ptEp?.air_date || enEp?.air_date || '').trim();
        const festiveTags = detectFestiveTags(titlePt, synopsisPt, titleEn, synopsisEn);

        episodes.push({
          season_number: seasonMeta.season_number,
          episode_number: ep.episode_number,
          title: titlePt || titleEn || `Episódio ${ep.episode_number}`,
          title_en: titleEn,
          synopsis: synopsisPt || synopsisEn || 'Sinopse indisponível no TMDB.',
          synopsis_en: synopsisEn,
          festive_tags: festiveTags,
          is_supreme_comfort: false,
          personal_note: '',
          runtime: runtime && runtime > 0 ? runtime : undefined,
          air_date: airDate || undefined,
        });
      }

      completed += 1;
      options?.onSeasonProgress?.(completed, rawSeasons.length);
    }
  }

  // Calcula duração média dos episódios
  const validRuntimes = collectedRuntimes.filter((r) => r >= 10 && r <= 120);
  const avgRuntime =
    validRuntimes.length > 0
      ? Math.round(validRuntimes.reduce((acc, v) => acc + v, 0) / validRuntimes.length)
      : 45;
  const durationCategory = classifyDuration(avgRuntime);
  const genres = (details.genres || []).map((g) => g.name);
  const firstYear = details.first_air_date ? Number(details.first_air_date.slice(0, 4)) : undefined;
  const moods = options?.preferredMoods?.length
    ? options.preferredMoods
    : inferMoodsFromGenres(genres, durationCategory, firstYear);

  return {
    tmdb_id: details.id,
    name: options?.preferredName || details.name,
    original_name: details.original_name || details.name,
    genres,
    moods,
    duration_category: durationCategory,
    avg_runtime: avgRuntime,
    streaming_providers: streamingProviders,
    total_seasons: Math.max(1, seasons.length || details.number_of_seasons || 1),
    seasons:
      seasons.length > 0
        ? seasons
        : [{ season_number: 1, episode_count: 1, name: 'Temporada 1' }],
    episodes,
  };
}
