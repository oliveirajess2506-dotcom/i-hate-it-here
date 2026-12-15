import {
  getRetroShowPosterAndMeta,
  getVerifiedRetroEpisodeMeta,
  matchRetroShow,
} from '../data/retroTvRegistry';
import {
  makeCanonicalEpisodeKey,
  resolveCanonicalShowKey,
} from '../data/universesRegistry';
import type {
  Episode,
  RetroTvProgramItem,
  RetroTvSession,
  RetroTvShowDefinition,
  Series,
} from '../types';

const PLACEHOLDER_TITLE_RE = /^epis[oó]dio\s+\d+$/i;
const DEFAULT_UPCOMING_COUNT = 9; // 1 No Ar Agora + 9 A seguir = 10 episódios na grade

interface RetroCandidateEntry {
  retroSlug: string;
  def: RetroTvShowDefinition;
  series: Series;
  episode: Episode;
  episodeKey: string;
  canonicalKey: string;
  isWatched: boolean;
  posterUrl: string;
  description: string;
}

export interface RetroCatalogPool {
  bySlug: Map<string, RetroCandidateEntry[]>;
  participatingSeries: { def: RetroTvShowDefinition; series: Series; episodeCount: number }[];
  emptySeriesNames: string[];
  totalEpisodes: number;
  unwatchedEpisodes: number;
}

export function makeRetroEpisodeKey(
  seriesId: string,
  seasonNumber: number,
  episodeNumber: number
): string {
  return `${seriesId}::S${seasonNumber}E${episodeNumber}`;
}

function makeItemId(): string {
  return `rtv-item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Reúne todas as séries do Modo TV Retrô presentes no catálogo do usuário,
 * usando apenas temporadas e episódios reais cadastrados (sem inventar dados).
 */
export function collectRetroCatalogPool(
  seriesList: Series[],
  watchedCanonical: Record<string, string>
): RetroCatalogPool {
  const bestSeriesBySlug = new Map<string, { def: RetroTvShowDefinition; series: Series }>();

  for (const s of seriesList) {
    const def = matchRetroShow(s);
    if (!def) continue;
    const prev = bestSeriesBySlug.get(def.slug);
    if (!prev || s.episodes.length > prev.series.episodes.length) {
      bestSeriesBySlug.set(def.slug, { def, series: s });
    }
  }

  const bySlug = new Map<string, RetroCandidateEntry[]>();
  const participatingSeries: { def: RetroTvShowDefinition; series: Series; episodeCount: number }[] =
    [];
  const emptySeriesNames: string[] = [];
  let totalEpisodes = 0;
  let unwatchedEpisodes = 0;

  for (const { def, series } of bestSeriesBySlug.values()) {
    if (!series.episodes || series.episodes.length === 0) {
      emptySeriesNames.push(series.name);
      continue;
    }

    const meta = getRetroShowPosterAndMeta(series);
    const posterUrl = meta?.posterUrl || '';
    const description = meta?.description || '';
    const canonicalShowKey = resolveCanonicalShowKey(series);

    const seenInShow = new Set<string>();
    const entries: RetroCandidateEntry[] = [];

    for (const ep of series.episodes) {
      if (ep.season_number < 1 || ep.episode_number < 1) continue;
      const episodeKey = makeRetroEpisodeKey(series.id, ep.season_number, ep.episode_number);
      if (seenInShow.has(episodeKey)) continue;
      seenInShow.add(episodeKey);

      const canonicalKey = makeCanonicalEpisodeKey(
        canonicalShowKey,
        ep.season_number,
        ep.episode_number
      );
      const isWatched = Boolean(watchedCanonical[canonicalKey]);
      totalEpisodes += 1;
      if (!isWatched) unwatchedEpisodes += 1;

      entries.push({
        retroSlug: def.slug,
        def,
        series,
        episode: ep,
        episodeKey,
        canonicalKey,
        isWatched,
        posterUrl,
        description,
      });
    }

    if (entries.length > 0) {
      bySlug.set(def.slug, entries);
      participatingSeries.push({ def, series, episodeCount: entries.length });
    } else {
      emptySeriesNames.push(series.name);
    }
  }

  participatingSeries.sort((a, b) => a.series.name.localeCompare(b.series.name, 'pt-BR'));

  return {
    bySlug,
    participatingSeries,
    emptySeriesNames,
    totalEpisodes,
    unwatchedEpisodes,
  };
}

function candidateToProgramItem(candidate: RetroCandidateEntry): RetroTvProgramItem {
  const { def, series, episode, canonicalKey, isWatched, posterUrl, description } = candidate;
  const verifiedMeta = getVerifiedRetroEpisodeMeta(
    def.slug,
    episode.season_number,
    episode.episode_number
  );

  const rawTitle = (episode.title || '').trim();
  const isPlaceholder = !rawTitle || PLACEHOLDER_TITLE_RE.test(rawTitle);
  const episodeTitle =
    isPlaceholder && verifiedMeta?.title
      ? verifiedMeta.title
      : rawTitle || `Episódio ${episode.episode_number}`;

  const rawSynopsis = (episode.synopsis || '').trim();
  const synopsis = rawSynopsis || verifiedMeta?.synopsis || '';
  const runtimeMinutes =
    episode.runtime || verifiedMeta?.runtime || series.avg_runtime || def.avgRuntime || 23;
  const airDate = episode.air_date || verifiedMeta?.airDate || undefined;

  return {
    itemId: makeItemId(),
    retroSlug: def.slug,
    seriesId: series.id,
    seriesName: series.name,
    originalName: series.original_name || def.originalName,
    posterUrl,
    description,
    seasonNumber: episode.season_number,
    episodeNumber: episode.episode_number,
    episodeTitle,
    synopsis,
    runtimeMinutes,
    airDate,
    streamingProviders:
      series.streaming_providers.length > 0
        ? [...series.streaming_providers]
        : [...def.defaultStreamingBR],
    canonicalKey,
    wasUnwatchedWhenQueued: !isWatched,
    isSupremeComfort: Boolean(episode.is_supreme_comfort),
    personalNote: episode.personal_note || '',
  };
}

/**
 * Seleciona o próximo episódio para a programação seguindo todas as regras do Modo TV Retrô:
 * 1. Não repete episódios já presentes na mesma programação (`usedEpisodeKeys`).
 * 2. Alterna séries (evita `avoidSlug` e prioriza séries fora de `recentSlugs`).
 * 3. Prioriza fortemente episódios ainda não assistidos.
 */
function pickNextCandidate(
  pool: RetroCatalogPool,
  usedEpisodeKeys: Set<string>,
  avoidSlug: string | null,
  recentSlugs: string[]
): RetroCandidateEntry | null {
  const allSlugs = Array.from(pool.bySlug.keys());
  if (allSlugs.length === 0) return null;

  const getAvailableForSlug = (slug: string): RetroCandidateEntry[] => {
    const list = pool.bySlug.get(slug) || [];
    return list.filter((entry) => !usedEpisodeKeys.has(entry.episodeKey));
  };

  // Filtra séries que ainda possuem episódios não repetidos
  const slugsWithAvailable = allSlugs.filter((slug) => getAvailableForSlug(slug).length > 0);
  if (slugsWithAvailable.length === 0) return null;

  // Regra estrita de alternância: evita a série imediatamente anterior sempre que houver outra série disponível
  const alternatingSlugs =
    avoidSlug && slugsWithAvailable.length > 1
      ? slugsWithAvailable.filter((slug) => slug !== avoidSlug)
      : slugsWithAvailable;

  // Diversidade ampliada: prefere séries que não apareceram recentemente na fila
  const cooldownWindow = Math.min(4, Math.max(1, alternatingSlugs.length - 1));
  const recentSet = new Set(recentSlugs.slice(-cooldownWindow));
  const freshSlugs = alternatingSlugs.filter((slug) => !recentSet.has(slug));
  const preferredSlugs = freshSlugs.length > 0 ? freshSlugs : alternatingSlugs;

  // Preferência forte por episódios ainda não assistidos
  const slugsWithUnwatched = preferredSlugs.filter((slug) =>
    getAvailableForSlug(slug).some((e) => !e.isWatched)
  );
  const altSlugsWithUnwatched =
    slugsWithUnwatched.length > 0
      ? slugsWithUnwatched
      : alternatingSlugs.filter((slug) => getAvailableForSlug(slug).some((e) => !e.isWatched));

  const chosenSlugPool =
    altSlugsWithUnwatched.length > 0 ? altSlugsWithUnwatched : preferredSlugs;
  const chosenSlug = pickRandom(chosenSlugPool);

  const candidates = getAvailableForSlug(chosenSlug);
  const unwatched = candidates.filter((e) => !e.isWatched);
  return unwatched.length > 0 ? pickRandom(unwatched) : pickRandom(candidates);
}

/**
 * Gera uma programação completa aleatória para o Modo TV Retrô (1 "No Ar Agora" + 9 "A seguir").
 */
export function buildRetroTvSchedule(
  profileId: string,
  seriesList: Series[],
  watchedCanonical: Record<string, string>,
  options?: {
    queueLength?: number;
    avoidInitialEpisodeKey?: string;
    avoidInitialSlug?: string;
  }
): RetroTvSession {
  const pool = collectRetroCatalogPool(seriesList, watchedCanonical);
  const warnings: string[] = [];

  if (pool.emptySeriesNames.length > 0) {
    warnings.push(
      `Séries sem episódios carregados (ignoradas sem inventar dados): ${pool.emptySeriesNames.join(', ')}.`
    );
  }

  const totalDesired = 1 + (options?.queueLength ?? DEFAULT_UPCOMING_COUNT);
  const usedEpisodeKeys = new Set<string>();
  const pickedItems: RetroTvProgramItem[] = [];
  const recentSlugs: string[] = [];

  for (let i = 0; i < totalDesired; i++) {
    const avoidSlug =
      i === 0
        ? options?.avoidInitialSlug || null
        : pickedItems[pickedItems.length - 1]?.retroSlug || null;

    if (i === 0 && options?.avoidInitialEpisodeKey && pool.totalEpisodes > 1) {
      usedEpisodeKeys.add(options.avoidInitialEpisodeKey);
    }

    const picked = pickNextCandidate(pool, usedEpisodeKeys, avoidSlug, recentSlugs);

    if (i === 0 && options?.avoidInitialEpisodeKey) {
      usedEpisodeKeys.delete(options.avoidInitialEpisodeKey);
    }

    if (!picked) break;

    usedEpisodeKeys.add(picked.episodeKey);
    recentSlugs.push(picked.retroSlug);
    pickedItems.push(candidateToProgramItem(picked));
  }

  const now = new Date().toISOString();
  const [currentItem = null, ...upcomingQueue] = pickedItems;

  return {
    id: `rtv-session-${Date.now()}`,
    profileId,
    currentItem,
    upcomingQueue,
    airedEpisodeKeys: [],
    createdAt: now,
    updatedAt: now,
    warnings,
  };
}

function collectUsedEpisodeKeys(session: RetroTvSession): Set<string> {
  const used = new Set<string>(session.airedEpisodeKeys);
  if (session.currentItem) {
    used.add(
      makeRetroEpisodeKey(
        session.currentItem.seriesId,
        session.currentItem.seasonNumber,
        session.currentItem.episodeNumber
      )
    );
  }
  for (const item of session.upcomingQueue) {
    used.add(makeRetroEpisodeKey(item.seriesId, item.seasonNumber, item.episodeNumber));
  }
  return used;
}

/**
 * "Trocar de canal": sorteia imediatamente um episódio de OUTRA série,
 * preservando a preferência por não assistidos, sem repetir episódios da programação atual
 * e mantendo a alternância com o próximo item da fila.
 */
export function changeRetroChannel(
  session: RetroTvSession,
  seriesList: Series[],
  watchedCanonical: Record<string, string>
): RetroTvSession {
  const pool = collectRetroCatalogPool(seriesList, watchedCanonical);
  if (pool.totalEpisodes === 0) return session;

  const currentSlug = session.currentItem?.retroSlug || null;
  const usedEpisodeKeys = collectUsedEpisodeKeys(session);
  const recentSlugs = [
    ...(currentSlug ? [currentSlug] : []),
    ...session.upcomingQueue.slice(0, 2).map((q) => q.retroSlug),
  ];

  let picked = pickNextCandidate(pool, usedEpisodeKeys, currentSlug, recentSlugs);

  // Se esgotou todos os episódios únicos na programação atual, reinicia apenas o conjunto de exibidos
  let nextAired = [...session.airedEpisodeKeys];
  if (session.currentItem) {
    const prevKey = makeRetroEpisodeKey(
      session.currentItem.seriesId,
      session.currentItem.seasonNumber,
      session.currentItem.episodeNumber
    );
    if (!nextAired.includes(prevKey)) nextAired.push(prevKey);
  }

  if (!picked) {
    nextAired = [];
    const minimalUsed = new Set<string>();
    if (session.currentItem) {
      minimalUsed.add(
        makeRetroEpisodeKey(
          session.currentItem.seriesId,
          session.currentItem.seasonNumber,
          session.currentItem.episodeNumber
        )
      );
    }
    picked = pickNextCandidate(pool, minimalUsed, currentSlug, currentSlug ? [currentSlug] : []);
  }

  if (!picked) return session;

  const nextCurrent = candidateToProgramItem(picked);
  const nextQueue = [...session.upcomingQueue];

  // Garante que o primeiro da fila "A seguir" não seja da mesma série que acabou de entrar no ar
  if (nextQueue.length > 1 && nextQueue[0].retroSlug === nextCurrent.retroSlug) {
    const swapIdx = nextQueue.findIndex((q) => q.retroSlug !== nextCurrent.retroSlug);
    if (swapIdx > 0) {
      const [moved] = nextQueue.splice(swapIdx, 1);
      nextQueue.unshift(moved);
    }
  }

  return {
    ...session,
    currentItem: nextCurrent,
    upcomingQueue: nextQueue,
    airedEpisodeKeys: nextAired,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * "Avançar episódio": avança para o próximo episódio da programação e
 * sorteia um novo episódio não repetido e alternado para o final da fila.
 */
export function advanceRetroEpisode(
  session: RetroTvSession,
  seriesList: Series[],
  watchedCanonical: Record<string, string>
): RetroTvSession {
  const pool = collectRetroCatalogPool(seriesList, watchedCanonical);
  if (pool.totalEpisodes === 0) return session;

  const nextAired = [...session.airedEpisodeKeys];
  if (session.currentItem) {
    const prevKey = makeRetroEpisodeKey(
      session.currentItem.seriesId,
      session.currentItem.seasonNumber,
      session.currentItem.episodeNumber
    );
    if (!nextAired.includes(prevKey)) nextAired.push(prevKey);
  }

  const nextQueue = [...session.upcomingQueue];
  let nextCurrent = nextQueue.shift() || null;

  const usedKeys = new Set<string>(nextAired);
  if (nextCurrent) {
    usedKeys.add(
      makeRetroEpisodeKey(
        nextCurrent.seriesId,
        nextCurrent.seasonNumber,
        nextCurrent.episodeNumber
      )
    );
  }
  for (const item of nextQueue) {
    usedKeys.add(makeRetroEpisodeKey(item.seriesId, item.seasonNumber, item.episodeNumber));
  }

  if (!nextCurrent) {
    const drawn = pickNextCandidate(
      pool,
      usedKeys,
      session.currentItem?.retroSlug || null,
      session.currentItem ? [session.currentItem.retroSlug] : []
    );
    if (drawn) {
      usedKeys.add(drawn.episodeKey);
      nextCurrent = candidateToProgramItem(drawn);
    }
  }

  // Completa a fila até manter 9 episódios "A seguir"
  while (nextQueue.length < DEFAULT_UPCOMING_COUNT) {
    const lastSlug =
      nextQueue[nextQueue.length - 1]?.retroSlug || nextCurrent?.retroSlug || null;
    const recentSlugs = [
      ...(nextCurrent ? [nextCurrent.retroSlug] : []),
      ...nextQueue.map((q) => q.retroSlug),
    ];
    const drawn = pickNextCandidate(pool, usedKeys, lastSlug, recentSlugs);
    if (!drawn) break;
    usedKeys.add(drawn.episodeKey);
    nextQueue.push(candidateToProgramItem(drawn));
  }

  return {
    ...session,
    currentItem: nextCurrent,
    upcomingQueue: nextQueue,
    airedEpisodeKeys: nextAired,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Permite sintonizar diretamente qualquer episódio listado em "A seguir na programação".
 */
export function jumpToQueuedRetroEpisode(
  session: RetroTvSession,
  itemId: string,
  seriesList: Series[],
  watchedCanonical: Record<string, string>
): RetroTvSession {
  const idx = session.upcomingQueue.findIndex((item) => item.itemId === itemId);
  if (idx < 0) return session;

  const nextAired = [...session.airedEpisodeKeys];
  if (session.currentItem) {
    const prevKey = makeRetroEpisodeKey(
      session.currentItem.seriesId,
      session.currentItem.seasonNumber,
      session.currentItem.episodeNumber
    );
    if (!nextAired.includes(prevKey)) nextAired.push(prevKey);
  }

  const nextQueue = [...session.upcomingQueue];
  const [selected] = nextQueue.splice(idx, 1);

  const pool = collectRetroCatalogPool(seriesList, watchedCanonical);
  const usedKeys = new Set<string>(nextAired);
  usedKeys.add(
    makeRetroEpisodeKey(selected.seriesId, selected.seasonNumber, selected.episodeNumber)
  );
  for (const item of nextQueue) {
    usedKeys.add(makeRetroEpisodeKey(item.seriesId, item.seasonNumber, item.episodeNumber));
  }

  while (nextQueue.length < DEFAULT_UPCOMING_COUNT) {
    const lastSlug = nextQueue[nextQueue.length - 1]?.retroSlug || selected.retroSlug;
    const recentSlugs = [selected.retroSlug, ...nextQueue.map((q) => q.retroSlug)];
    const drawn = pickNextCandidate(pool, usedKeys, lastSlug, recentSlugs);
    if (!drawn) break;
    usedKeys.add(drawn.episodeKey);
    nextQueue.push(candidateToProgramItem(drawn));
  }

  return {
    ...session,
    currentItem: selected,
    upcomingQueue: nextQueue,
    airedEpisodeKeys: nextAired,
    updatedAt: new Date().toISOString(),
  };
}
