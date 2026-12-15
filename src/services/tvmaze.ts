import type { Episode, Season } from '../types';
import { detectFestiveTags } from '../utils/festiveDetector';

const TVMAZE_BASE = 'https://api.tvmaze.com';

interface TvmazeShowResponse {
  id: number;
  name: string;
  premiered?: string;
  averageRuntime?: number;
  runtime?: number;
  summary?: string;
  image?: {
    medium?: string;
    original?: string;
  };
}

interface TvmazeEpisodeResponse {
  season: number;
  number: number;
  name: string;
  airdate?: string;
  runtime?: number;
  summary?: string;
}

function stripHtml(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface TvmazeFetchedShowData {
  tvmazeId: number;
  name: string;
  posterUrl: string;
  description: string;
  avgRuntime: number;
  seasons: Season[];
  episodes: Episode[];
}

/**
 * Busca automaticamente temporadas, episódios reais, capa e sinopse na TVMaze API (sem chave).
 * Usado como fallback automático caso alguma série esteja sem episódios carregados no catálogo.
 * Nunca inventa temporadas nem episódios quando a API não retorna dados válidos.
 */
export async function fetchShowEpisodesByTvmazeId(
  tvmazeId: number
): Promise<TvmazeFetchedShowData | null> {
  try {
    const [showRes, epsRes] = await Promise.all([
      fetch(`${TVMAZE_BASE}/shows/${tvmazeId}`),
      fetch(`${TVMAZE_BASE}/shows/${tvmazeId}/episodes`),
    ]);

    if (!showRes.ok || !epsRes.ok) {
      return null;
    }

    const show = (await showRes.json()) as TvmazeShowResponse;
    const rawEps = (await epsRes.json()) as TvmazeEpisodeResponse[];
    if (!Array.isArray(rawEps) || rawEps.length === 0) {
      return null;
    }

    const avgRuntime = Number(show.averageRuntime) || Number(show.runtime) || 23;
    const seen = new Set<string>();
    const seasonCountMap = new Map<number, number>();
    const episodes: Episode[] = [];

    for (const ep of rawEps) {
      const season = Number(ep.season);
      const number = Number(ep.number);
      const title = (ep.name || '').trim();
      if (!Number.isFinite(season) || season < 1 || !Number.isFinite(number) || number < 1 || !title) {
        continue;
      }
      const key = `${season}-${number}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const summary = stripHtml(ep.summary);
      seasonCountMap.set(season, Math.max(seasonCountMap.get(season) || 0, number));
      episodes.push({
        season_number: season,
        episode_number: number,
        title,
        title_en: title,
        synopsis: summary,
        synopsis_en: summary,
        festive_tags: detectFestiveTags(title, summary, title, summary),
        is_supreme_comfort: false,
        personal_note: '',
        runtime: Number(ep.runtime) || avgRuntime,
        air_date: ep.airdate || undefined,
      });
    }

    episodes.sort(
      (a, b) => a.season_number - b.season_number || a.episode_number - b.episode_number
    );

    const seasons: Season[] = Array.from(seasonCountMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([seasonNumber, episodeCount]) => ({
        season_number: seasonNumber,
        episode_count: episodeCount,
        name: `Temporada ${seasonNumber}`,
      }));

    return {
      tvmazeId: show.id,
      name: show.name,
      posterUrl: show.image?.medium || show.image?.original || '',
      description: stripHtml(show.summary),
      avgRuntime,
      seasons,
      episodes,
    };
  } catch {
    return null;
  }
}
