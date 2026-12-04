import type { MarathonSession } from '../types';

const WATCHED_KEY_PREFIX = 'ihih_marathon_watched_v1_';
const SESSION_KEY_PREFIX = 'ihih_marathon_session_v1_';

/**
 * Chave estável de identificação de um episódio dentro do catálogo de um perfil.
 */
export function makeEpisodeWatchKey(
  seriesId: string,
  seasonNumber: number,
  episodeNumber: number
): string {
  return `${seriesId}::S${seasonNumber}E${episodeNumber}`;
}

/**
 * Carrega o conjunto de episódios marcados como assistidos pelo perfil informado.
 * Mantém isolamento total por perfil sem alterar as tabelas existentes.
 */
export function loadWatchedEpisodes(profileId: string): Set<string> {
  if (!profileId) return new Set();
  try {
    const raw = localStorage.getItem(`${WATCHED_KEY_PREFIX}${profileId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

export function saveWatchedEpisodes(profileId: string, watched: Set<string>): void {
  if (!profileId) return;
  try {
    localStorage.setItem(
      `${WATCHED_KEY_PREFIX}${profileId}`,
      JSON.stringify(Array.from(watched))
    );
  } catch {
    // ignora erro de quota do navegador
  }
}

export function toggleWatchedEpisodeInStorage(
  profileId: string,
  episodeKey: string
): { watched: Set<string>; isNowWatched: boolean } {
  const current = loadWatchedEpisodes(profileId);
  const isNowWatched = !current.has(episodeKey);
  if (isNowWatched) {
    current.add(episodeKey);
  } else {
    current.delete(episodeKey);
  }
  saveWatchedEpisodes(profileId, current);
  return { watched: current, isNowWatched };
}

export function clearWatchedEpisodesInStorage(profileId: string): void {
  if (!profileId) return;
  try {
    localStorage.removeItem(`${WATCHED_KEY_PREFIX}${profileId}`);
  } catch {
    // noop
  }
}

/**
 * Carrega a última maratona salva para o perfil atual.
 */
export function loadMarathonSession(profileId: string): MarathonSession | null {
  if (!profileId) return null;
  try {
    const raw = localStorage.getItem(`${SESSION_KEY_PREFIX}${profileId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarathonSession;
    if (!parsed || parsed.profileId !== profileId || !Array.isArray(parsed.items)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveMarathonSession(profileId: string, session: MarathonSession | null): void {
  if (!profileId) return;
  try {
    if (!session) {
      localStorage.removeItem(`${SESSION_KEY_PREFIX}${profileId}`);
    } else {
      localStorage.setItem(`${SESSION_KEY_PREFIX}${profileId}`, JSON.stringify(session));
    }
  } catch {
    // ignora erro de quota
  }
}
