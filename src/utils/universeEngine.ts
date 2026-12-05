import {
  makeCanonicalEpisodeKey,
  resolveCanonicalShowKey,
} from '../data/universesRegistry';
import { isPlaceholderSynopsis, isPlaceholderTitle } from './marathonEngine';
import type {
  CrossoverImportance,
  CrossoverRelationType,
  Episode,
  RawUniverseDataset,
  Series,
  UniverseDefinition,
  UniverseEpisodeCrossoverLink,
  UniverseEpisodeEntry,
  UniverseTimelineBlock,
  UniverseViewingMode,
} from '../types';

export function formatAirDateBR(airDate?: string): string {
  if (!airDate || !/^\d{4}-\d{2}-\d{2}/.test(airDate)) return 'Data indisponível';
  const [y, m, d] = airDate.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function getCrossoverTypeLabel(type: CrossoverRelationType): string {
  switch (type) {
    case 'crossover':
      return 'Crossover';
    case 'shared_event':
      return 'Evento compartilhado';
    case 'two_part_story':
      return 'História em partes';
    case 'direct_continuation':
      return 'Continuação direta';
    case 'guest_appearance':
      return 'Participação especial';
    case 'important_reference':
      return 'Referência importante';
  }
}

export function getCrossoverImportanceLabel(importance: CrossoverImportance): string {
  switch (importance) {
    case 'required':
      return 'Essencial';
    case 'recommended':
      return 'Recomendado';
    case 'optional':
      return 'Opcional';
  }
}

function compareEntriesByRelease(
  a: UniverseEpisodeEntry,
  b: UniverseEpisodeEntry,
  crossoverOrderMap: Map<string, { eventId: string; stepIndex: number }>
): number {
  // Se ambos pertencem ao mesmo evento crossover e estrearam no mesmo dia (ou janela de 2 dias),
  // respeita rigorosamente a ordem oficial das partes do evento!
  const ca = crossoverOrderMap.get(a.canonicalKey);
  const cb = crossoverOrderMap.get(b.canonicalKey);
  if (ca && cb && ca.eventId === cb.eventId) {
    const dayDiff = Math.abs(
      (Date.parse(a.airDate || '1970-01-01') - Date.parse(b.airDate || '1970-01-01')) / 86400000
    );
    if (dayDiff <= 3) {
      return ca.stepIndex - cb.stepIndex;
    }
  }

  const tsA = a.airTimestamp || (a.airDate ? `${a.airDate}T00:00:00Z` : '9999-12-31T00:00:00Z');
  const tsB = b.airTimestamp || (b.airDate ? `${b.airDate}T00:00:00Z` : '9999-12-31T00:00:00Z');
  if (tsA !== tsB) return tsA.localeCompare(tsB);

  if (a.showSlug !== b.showSlug) return a.showSlug.localeCompare(b.showSlug);
  if (a.season !== b.season) return a.season - b.season;
  return a.episode - b.episode;
}

/**
 * Monta a sequência completa e verificada de episódios de um universo compartilhado
 * em uma das 3 modalidades:
 * - 'release' (Ordem de Lançamento)
 * - 'chronological' (Ordem Cronológica dos Acontecimentos)
 * - 'recommended' (Ordem Recomendada de Maratona)
 */
export function buildUniverseSequence(
  universe: UniverseDefinition,
  rawDataset: RawUniverseDataset,
  mode: UniverseViewingMode,
  catalogSeries: Series[] = []
): UniverseEpisodeEntry[] {
  // Mapeia séries do catálogo pessoal do usuário pelo slug canônico (para sobrepor títulos PT-BR, sinopses e streamings)
  const catalogBySlug = new Map<string, Series>();
  const catalogEpMap = new Map<string, Episode>();
  for (const s of catalogSeries) {
    const slug = resolveCanonicalShowKey(s);
    if (!slug.startsWith('series:')) {
      catalogBySlug.set(slug, s);
      for (const ep of s.episodes) {
        catalogEpMap.set(makeCanonicalEpisodeKey(slug, ep.season_number, ep.episode_number), ep);
      }
    }
  }

  // Indexa crossovers por chave canônica do episódio
  const crossoverLinksByKey = new Map<string, UniverseEpisodeCrossoverLink[]>();
  const primaryCrossoverStep = new Map<string, { eventId: string; stepIndex: number }>();

  for (const event of universe.crossovers) {
    event.steps.forEach((step, idx) => {
      const key = makeCanonicalEpisodeKey(step.showSlug, step.season, step.episode);
      const list = crossoverLinksByKey.get(key) || [];
      list.push({
        event,
        stepIndex: idx,
        totalSteps: event.steps.length,
        partLabel: step.partLabel,
        stepNote: step.note,
      });
      crossoverLinksByKey.set(key, list);

      if (
        (event.type === 'crossover' ||
          event.type === 'shared_event' ||
          event.type === 'two_part_story') &&
        !primaryCrossoverStep.has(key)
      ) {
        primaryCrossoverStep.set(key, { eventId: event.id, stepIndex: idx });
      }
    });
  }

  // Constrói o pool completo de episódios reais verificados
  const allEntriesMap = new Map<string, UniverseEpisodeEntry>();
  const byShowSeason = new Map<string, UniverseEpisodeEntry[]>();

  for (const showDef of universe.shows) {
    const rawList = rawDataset.shows[showDef.slug] || [];
    const userSeries = catalogBySlug.get(showDef.slug);

    for (const tuple of rawList) {
      const [season, episode, verifiedTitle, airDate, airTimestamp, runtime] = tuple;
      const canonicalKey = makeCanonicalEpisodeKey(showDef.slug, season, episode);
      const userEp = catalogEpMap.get(canonicalKey);

      const title =
        userEp && !isPlaceholderTitle(userEp.title, '')
          ? userEp.title
          : verifiedTitle;

      const synopsis =
        userEp && !isPlaceholderSynopsis(userEp.synopsis)
          ? userEp.synopsis
          : undefined;

      const entry: UniverseEpisodeEntry = {
        canonicalKey,
        showSlug: showDef.slug,
        showName: userSeries?.name || showDef.name,
        season,
        episode,
        title,
        synopsis,
        airDate,
        airTimestamp: airTimestamp || (airDate ? `${airDate}T00:00:00+00:00` : ''),
        runtime: runtime || showDef.avgRuntime,
        orderIndex: 0,
        crossoverLinks: crossoverLinksByKey.get(canonicalKey) || [],
        catalogSeriesId: userSeries?.id,
        streamingProviders:
          userSeries && userSeries.streaming_providers.length > 0
            ? userSeries.streaming_providers
            : showDef.defaultStreamingBR,
      };

      allEntriesMap.set(canonicalKey, entry);

      const ssKey = `${showDef.slug}::${season}`;
      const arr = byShowSeason.get(ssKey) || [];
      arr.push(entry);
      byShowSeason.set(ssKey, arr);
    }
  }

  // Garante ordenação por número de episódio dentro de cada temporada
  byShowSeason.forEach((arr) => arr.sort((a, b) => a.episode - b.episode));

  // Modalidade A: Ordem de Lançamento (intercalação exata por data e hora de exibição)
  if (mode === 'release') {
    const sorted = Array.from(allEntriesMap.values()).sort((a, b) =>
      compareEntriesByRelease(a, b, primaryCrossoverStep)
    );
    return sorted.map((entry, idx) => ({
      ...entry,
      orderIndex: idx,
      eraLabel: entry.airDate ? entry.airDate.slice(0, 4) : 'Sem data',
      blockLabel: entry.airDate ? `Exibidos em ${entry.airDate.slice(0, 4)}` : 'Data não informada',
    }));
  }

  // Modalidades B e C: Ordem Cronológica ou Ordem Recomendada (baseadas nos blocos verificados)
  const blocks: UniverseTimelineBlock[] =
    mode === 'chronological' ? universe.chronologicalBlocks : universe.recommendedBlocks;

  const placedKeys = new Set<string>();
  const result: UniverseEpisodeEntry[] = [];

  for (const block of blocks) {
    const blockEntries: UniverseEpisodeEntry[] = [];

    for (const slice of block.slices) {
      const seasonList = byShowSeason.get(`${slice.showSlug}::${slice.season}`) || [];
      for (const ep of seasonList) {
        if (slice.fromEpisode && ep.episode < slice.fromEpisode) continue;
        if (slice.toEpisode && ep.episode > slice.toEpisode) continue;
        if (placedKeys.has(ep.canonicalKey)) continue;
        placedKeys.add(ep.canonicalKey);
        blockEntries.push(ep);
      }
    }

    if (block.ordering === 'interleave') {
      blockEntries.sort((a, b) => compareEntriesByRelease(a, b, primaryCrossoverStep));
    }

    // Na ordem recomendada (e cronológica), garante que eventos essenciais com partes consecutivas
    // dentro do mesmo bloco fiquem juntas na ordem exata (ex: Black Lightning S03E09 antes da Parte 3 da Crise)
    const finalBlockEntries =
      mode === 'recommended' ? alignRequiredCrossoversInBlock(blockEntries, universe) : blockEntries;

    for (const ep of finalBlockEntries) {
      result.push({
        ...ep,
        blockId: block.id,
        blockLabel: block.label,
        eraLabel: block.eraLabel,
        isApproximate: block.isApproximate,
        approximateReason: block.approximateReason,
      });
    }
  }

  // Qualquer episódio real adicional que eventualmente não estava coberto pelos blocos
  // (ex: temporada recém-lançada no dataset) entra ao final sinalizado de forma transparente.
  const remaining = Array.from(allEntriesMap.values())
    .filter((ep) => !placedKeys.has(ep.canonicalKey))
    .sort((a, b) => compareEntriesByRelease(a, b, primaryCrossoverStep));

  for (const ep of remaining) {
    result.push({
      ...ep,
      blockId: 'extra-recent',
      blockLabel: 'Episódios adicionais (ordem de lançamento)',
      eraLabel: ep.airDate ? ep.airDate.slice(0, 4) : 'Recentes',
      isApproximate: mode === 'chronological',
      approximateReason:
        mode === 'chronological'
          ? 'Episódio recente ordenado pela data de lançamento por ainda não possuir posicionamento cronológico fechado.'
          : undefined,
    });
  }

  return result.map((entry, idx) => ({
    ...entry,
    orderIndex: idx,
  }));
}

/**
 * Alinha eventos crossover essenciais cujos episódios estejam no mesmo bloco da Ordem Recomendada,
 * garantindo que todas as partes do evento fiquem na sequência narrativa exata sem interrupções.
 */
function alignRequiredCrossoversInBlock(
  entries: UniverseEpisodeEntry[],
  universe: UniverseDefinition
): UniverseEpisodeEntry[] {
  let list = [...entries];

  for (const event of universe.crossovers) {
    if (event.importance !== 'required' || event.steps.length < 2) continue;
    if (
      event.type !== 'crossover' &&
      event.type !== 'shared_event' &&
      event.type !== 'two_part_story'
    ) {
      continue;
    }

    const stepKeys = event.steps.map((st) =>
      makeCanonicalEpisodeKey(st.showSlug, st.season, st.episode)
    );
    const presentSet = new Set(stepKeys.filter((k) => list.some((e) => e.canonicalKey === k)));
    if (presentSet.size < 2) continue;

    // Encontra a posição da primeira parte presente (âncora)
    const firstKey = stepKeys.find((k) => presentSet.has(k))!;
    const anchorIndex = list.findIndex((e) => e.canonicalKey === firstKey);
    if (anchorIndex < 0) continue;

    const eventEntriesInOrder = stepKeys
      .map((k) => list.find((e) => e.canonicalKey === k))
      .filter((e): e is UniverseEpisodeEntry => Boolean(e));

    // Remove as partes espalhadas e reinsere em bloco contínuo na posição âncora
    const beforeAnchor = list
      .slice(0, anchorIndex)
      .filter((e) => !presentSet.has(e.canonicalKey));
    const afterAnchor = list
      .slice(anchorIndex)
      .filter((e) => !presentSet.has(e.canonicalKey));

    list = [...beforeAnchor, ...eventEntriesInOrder, ...afterAnchor];
  }

  return list;
}

export interface UniverseProgressSummary {
  totalEpisodes: number;
  watchedCount: number;
  pendingCount: number;
  percent: number;
  nextPendingEntry: UniverseEpisodeEntry | null;
  upcomingEntry: UniverseEpisodeEntry | null;
  lastWatchedEntry: UniverseEpisodeEntry | null;
  perShow: Record<string, { total: number; watched: number; pending: number; percent: number }>;
}

export function computeUniverseProgress(
  entries: UniverseEpisodeEntry[],
  watchedCanonical: Record<string, string>
): UniverseProgressSummary {
  const totalEpisodes = entries.length;
  let watchedCount = 0;
  let nextPendingIndex = -1;
  let lastWatchedEntry: UniverseEpisodeEntry | null = null;
  let lastWatchedTimestamp = '';

  const perShow: Record<
    string,
    { total: number; watched: number; pending: number; percent: number }
  > = {};

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (!perShow[entry.showSlug]) {
      perShow[entry.showSlug] = { total: 0, watched: 0, pending: 0, percent: 0 };
    }
    perShow[entry.showSlug].total += 1;

    const watchedAt = watchedCanonical[entry.canonicalKey];
    if (watchedAt) {
      watchedCount += 1;
      perShow[entry.showSlug].watched += 1;
      if (watchedAt >= lastWatchedTimestamp) {
        lastWatchedTimestamp = watchedAt;
        lastWatchedEntry = entry;
      }
    } else if (nextPendingIndex === -1) {
      nextPendingIndex = i;
    }
  }

  Object.values(perShow).forEach((st) => {
    st.pending = st.total - st.watched;
    st.percent = st.total > 0 ? Math.round((st.watched / st.total) * 100) : 0;
  });

  const pendingCount = totalEpisodes - watchedCount;
  const percent = totalEpisodes > 0 ? Math.round((watchedCount / totalEpisodes) * 100) : 0;
  const nextPendingEntry = nextPendingIndex >= 0 ? entries[nextPendingIndex] : null;
  const upcomingEntry =
    nextPendingIndex >= 0 && nextPendingIndex + 1 < entries.length
      ? entries[nextPendingIndex + 1]
      : null;

  return {
    totalEpisodes,
    watchedCount,
    pendingCount,
    percent,
    nextPendingEntry,
    upcomingEntry,
    lastWatchedEntry,
    perShow,
  };
}

export interface SeriesSeasonProgress {
  seasonNumber: number;
  name: string;
  total: number;
  watched: number;
  pending: number;
  percent: number;
  episodes: {
    episode: Episode;
    canonicalKey: string;
    isWatched: boolean;
    watchedAt?: string;
  }[];
}

export interface SeriesProgressSummary {
  canonicalShowKey: string;
  totalEpisodes: number;
  watchedCount: number;
  pendingCount: number;
  percent: number;
  lastWatched: {
    seasonNumber: number;
    episodeNumber: number;
    title: string;
    watchedAt: string;
  } | null;
  nextPending: {
    seasonNumber: number;
    episodeNumber: number;
    title: string;
    canonicalKey: string;
  } | null;
  seasons: SeriesSeasonProgress[];
}

export function computeSeriesProgress(
  series: Series,
  watchedCanonical: Record<string, string>
): SeriesProgressSummary {
  const canonicalShowKey = resolveCanonicalShowKey(series);
  const seasonNameMap = new Map<number, string>();
  series.seasons.forEach((s) => {
    seasonNameMap.set(s.season_number, s.name || `Temporada ${s.season_number}`);
  });

  const bySeason = new Map<number, Episode[]>();
  for (const ep of series.episodes) {
    const arr = bySeason.get(ep.season_number) || [];
    arr.push(ep);
    bySeason.set(ep.season_number, arr);
  }

  const seasonNumbers = Array.from(bySeason.keys()).sort((a, b) => a - b);
  const seasons: SeriesSeasonProgress[] = [];

  let totalEpisodes = 0;
  let watchedCount = 0;
  let lastWatched: SeriesProgressSummary['lastWatched'] = null;
  let nextPending: SeriesProgressSummary['nextPending'] = null;

  for (const sNum of seasonNumbers) {
    const eps = (bySeason.get(sNum) || []).sort((a, b) => a.episode_number - b.episode_number);
    let seasonWatched = 0;

    const mappedEps = eps.map((ep) => {
      totalEpisodes += 1;
      const canonicalKey = makeCanonicalEpisodeKey(
        canonicalShowKey,
        ep.season_number,
        ep.episode_number
      );
      const watchedAt = watchedCanonical[canonicalKey];
      const isWatched = Boolean(watchedAt);

      if (isWatched) {
        watchedCount += 1;
        seasonWatched += 1;
        if (
          !lastWatched ||
          watchedAt > lastWatched.watchedAt ||
          (watchedAt === lastWatched.watchedAt &&
            (ep.season_number > lastWatched.seasonNumber ||
              (ep.season_number === lastWatched.seasonNumber &&
                ep.episode_number > lastWatched.episodeNumber)))
        ) {
          lastWatched = {
            seasonNumber: ep.season_number,
            episodeNumber: ep.episode_number,
            title: ep.title,
            watchedAt,
          };
        }
      } else if (!nextPending) {
        nextPending = {
          seasonNumber: ep.season_number,
          episodeNumber: ep.episode_number,
          title: ep.title,
          canonicalKey,
        };
      }

      return { episode: ep, canonicalKey, isWatched, watchedAt };
    });

    const total = mappedEps.length;
    const pending = total - seasonWatched;
    const percent = total > 0 ? Math.round((seasonWatched / total) * 100) : 0;

    seasons.push({
      seasonNumber: sNum,
      name: seasonNameMap.get(sNum) || `Temporada ${sNum}`,
      total,
      watched: seasonWatched,
      pending,
      percent,
      episodes: mappedEps,
    });
  }

  const pendingCount = totalEpisodes - watchedCount;
  const percent = totalEpisodes > 0 ? Math.round((watchedCount / totalEpisodes) * 100) : 0;

  return {
    canonicalShowKey,
    totalEpisodes,
    watchedCount,
    pendingCount,
    percent,
    lastWatched,
    nextPending,
    seasons,
  };
}
