import {
  getRetroShowRawData,
  matchRetroShow,
  RETRO_TV_SHOWS,
} from '../data/retroTvRegistry';
import { saveSeries } from './storage';
import { fetchShowEpisodesByTvmazeId } from './tvmaze';
import {
  clearDismissedRetroSlugs,
  loadDismissedRetroSlugs,
  saveRetroSyncReport,
} from './retroTvStorage';
import { detectFestiveTags } from '../utils/festiveDetector';
import type {
  Episode,
  RawRetroShowData,
  RetroSyncReport,
  RetroSyncShowAudit,
  RetroTvShowDefinition,
  Season,
  Series,
} from '../types';

export interface RetroSyncResult {
  report: RetroSyncReport;
  updatedSeriesList: Series[];
  changed: boolean;
}

const inFlightSyncByProfile = new Map<string, Promise<RetroSyncResult>>();

function buildSeasonsAndEpisodesFromRaw(
  raw: RawRetroShowData,
  fallbackRuntime: number
): { seasons: Season[]; episodes: Episode[] } {
  const seasonCountMap = new Map<number, number>();
  const seen = new Set<string>();
  const episodes: Episode[] = [];

  for (const [seasonNum, epNum, title, airDate, runtime, summary] of raw.episodes) {
    if (seasonNum < 1 || epNum < 1 || !title) continue;
    const key = `${seasonNum}-${epNum}`;
    if (seen.has(key)) continue;
    seen.add(key);

    seasonCountMap.set(seasonNum, Math.max(seasonCountMap.get(seasonNum) || 0, epNum));
    episodes.push({
      season_number: seasonNum,
      episode_number: epNum,
      title,
      title_en: title,
      synopsis: summary || '',
      synopsis_en: summary || '',
      festive_tags: detectFestiveTags(title, summary || '', title, summary || ''),
      is_supreme_comfort: false,
      personal_note: '',
      runtime: runtime || raw.avgRuntime || fallbackRuntime,
      air_date: airDate || undefined,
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

  return { seasons, episodes };
}

async function resolveRealEpisodesForDef(
  def: RetroTvShowDefinition,
  logs: string[]
): Promise<{ seasons: Season[]; episodes: Episode[]; avgRuntime: number } | null> {
  const raw = getRetroShowRawData(def.slug);
  if (raw && raw.episodes.length > 0) {
    const built = buildSeasonsAndEpisodesFromRaw(raw, def.avgRuntime);
    if (built.episodes.length > 0) {
      return {
        seasons: built.seasons,
        episodes: built.episodes,
        avgRuntime: raw.avgRuntime || def.avgRuntime,
      };
    }
  }

  // Fallback automático na TVMaze API caso o dataset local não contenha episódios
  logs.push(
    `Buscando episódios reais de "${def.originalName}" automaticamente via TVMaze...`
  );
  const fetched = await fetchShowEpisodesByTvmazeId(def.tvmazeId);
  if (fetched && fetched.episodes.length > 0) {
    return {
      seasons: fetched.seasons,
      episodes: fetched.episodes,
      avgRuntime: fetched.avgRuntime || def.avgRuntime,
    };
  }

  logs.push(
    `Aviso: não foi possível carregar episódios reais para "${def.originalName}". Nenhum episódio foi inventado.`
  );
  return null;
}

async function runRetroSyncInternal(
  profileId: string,
  currentSeriesList: Series[],
  options?: { forceIncludeDismissed?: boolean }
): Promise<RetroSyncResult> {
  const logs: string[] = [];
  const items: RetroSyncShowAudit[] = [];

  if (options?.forceIncludeDismissed) {
    clearDismissedRetroSlugs(profileId);
  }
  const dismissedSlugs = options?.forceIncludeDismissed
    ? new Set<string>()
    : loadDismissedRetroSlugs(profileId);

  // 1. Consulta primeiro todas as séries já existentes na biblioteca do usuário
  const workingList: Series[] = [...currentSeriesList];
  const existingBySlug = new Map<string, Series>();

  for (const s of workingList) {
    const matched = matchRetroShow(s);
    if (!matched) continue;
    const prev = existingBySlug.get(matched.slug);
    if (!prev || s.episodes.length > prev.episodes.length) {
      existingBySlug.set(matched.slug, s);
    }
  }

  let alreadyExistedCount = 0;
  let addedCount = 0;
  let repairedCount = 0;
  let missingEpisodesCount = 0;
  let changed = false;

  // 2. Percorre todas as 20 séries oficiais do Modo TV Retrô
  for (const def of RETRO_TV_SHOWS) {
    const existing = existingBySlug.get(def.slug);

    if (existing) {
      // Já existe na biblioteca: preserva 100% dos dados, favoritos, anotações e histórico!
      if (existing.episodes.length > 0) {
        alreadyExistedCount += 1;
        const seasonsCount =
          existing.seasons.length > 0
            ? existing.seasons.length
            : new Set(existing.episodes.map((e) => e.season_number)).size;
        items.push({
          slug: def.slug,
          originalName: def.originalName,
          displayName: def.displayName,
          status: 'already_existed',
          catalogSeriesId: existing.id,
          catalogName: existing.name,
          episodeCount: existing.episodes.length,
          seasonsCount,
          note: 'Já existia no catálogo — preservada sem duplicação.',
        });
        continue;
      }

      // Série já existia mas estava sem episódios carregados -> registra e tenta buscar dados reais
      logs.push(
        `"${existing.name}" já estava cadastrada, porém sem episódios carregados. Tentando buscar dados reais automaticamente.`
      );
      const resolved = await resolveRealEpisodesForDef(def, logs);
      if (resolved && resolved.episodes.length > 0) {
        try {
          const updated = await saveSeries({
            ...existing,
            original_name: existing.original_name || def.originalName,
            avg_runtime: existing.avg_runtime || resolved.avgRuntime,
            total_seasons: Math.max(1, resolved.seasons.length),
            seasons: resolved.seasons,
            episodes: resolved.episodes,
          });
          const idx = workingList.findIndex((s) => s.id === existing.id);
          if (idx >= 0) workingList[idx] = updated;
          existingBySlug.set(def.slug, updated);
          repairedCount += 1;
          changed = true;
          items.push({
            slug: def.slug,
            originalName: def.originalName,
            displayName: def.displayName,
            status: 'repaired',
            catalogSeriesId: updated.id,
            catalogName: updated.name,
            episodeCount: updated.episodes.length,
            seasonsCount: updated.seasons.length,
            note: 'Estava sem episódios; temporadas e episódios reais carregados automaticamente.',
          });
        } catch (err) {
          missingEpisodesCount += 1;
          const msg = err instanceof Error ? err.message : 'erro desconhecido';
          logs.push(`Falha ao salvar episódios recuperados de "${existing.name}": ${msg}`);
          items.push({
            slug: def.slug,
            originalName: def.originalName,
            displayName: def.displayName,
            status: 'missing_episodes',
            catalogSeriesId: existing.id,
            catalogName: existing.name,
            episodeCount: 0,
            seasonsCount: existing.seasons.length,
            note: 'Sem episódios carregados; falha temporária ao salvar.',
          });
        }
      } else {
        missingEpisodesCount += 1;
        items.push({
          slug: def.slug,
          originalName: def.originalName,
          displayName: def.displayName,
          status: 'missing_episodes',
          catalogSeriesId: existing.id,
          catalogName: existing.name,
          episodeCount: 0,
          seasonsCount: existing.seasons.length,
          note: 'Sem episódios disponíveis na fonte consultada.',
        });
      }
      continue;
    }

    // Se o usuário removeu manualmente a série depois da importação automática, respeita até clicar em sincronizar
    if (dismissedSlugs.has(def.slug)) {
      items.push({
        slug: def.slug,
        originalName: def.originalName,
        displayName: def.displayName,
        status: 'missing_episodes',
        episodeCount: 0,
        seasonsCount: 0,
        note: 'Removida manualmente do catálogo. Use "Sincronizar 20 séries" para readicionar.',
      });
      continue;
    }

    // Guarda extra anti-duplicação antes de criar
    const doubleCheck = workingList.find((s) => matchRetroShow(s)?.slug === def.slug);
    if (doubleCheck) {
      alreadyExistedCount += 1;
      existingBySlug.set(def.slug, doubleCheck);
      items.push({
        slug: def.slug,
        originalName: def.originalName,
        displayName: def.displayName,
        status: 'already_existed',
        catalogSeriesId: doubleCheck.id,
        catalogName: doubleCheck.name,
        episodeCount: doubleCheck.episodes.length,
        seasonsCount: doubleCheck.seasons.length,
        note: 'Já existia no catálogo — preservada sem duplicação.',
      });
      continue;
    }

    // 3. Série ausente -> adiciona automaticamente com dados reais verificados
    const resolved = await resolveRealEpisodesForDef(def, logs);
    const seasons = resolved?.seasons || [];
    const episodes = resolved?.episodes || [];
    const avgRuntime = resolved?.avgRuntime || def.avgRuntime;

    try {
      const created = await saveSeries({
        profile_id: profileId,
        tmdb_id: null,
        name: def.displayName,
        original_name: def.originalName,
        genres: [...def.genres],
        moods: [...def.moods],
        duration_category: '20',
        avg_runtime: avgRuntime,
        streaming_providers: [...def.defaultStreamingBR],
        is_active: true,
        total_seasons: Math.max(1, seasons.length),
        tmdb_synced: false,
        seasons,
        episodes,
      });

      workingList.push(created);
      existingBySlug.set(def.slug, created);
      changed = true;

      if (episodes.length > 0) {
        addedCount += 1;
        items.push({
          slug: def.slug,
          originalName: def.originalName,
          displayName: def.displayName,
          status: 'added',
          catalogSeriesId: created.id,
          catalogName: created.name,
          episodeCount: created.episodes.length,
          seasonsCount: created.seasons.length,
          note: 'Adicionada automaticamente com temporadas e episódios reais.',
        });
      } else {
        missingEpisodesCount += 1;
        items.push({
          slug: def.slug,
          originalName: def.originalName,
          displayName: def.displayName,
          status: 'missing_episodes',
          catalogSeriesId: created.id,
          catalogName: created.name,
          episodeCount: 0,
          seasonsCount: 0,
          note: 'Adicionada sem episódios disponíveis no momento.',
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'erro desconhecido';
      logs.push(`Erro ao adicionar "${def.originalName}": ${msg}`);
      missingEpisodesCount += 1;
      items.push({
        slug: def.slug,
        originalName: def.originalName,
        displayName: def.displayName,
        status: 'missing_episodes',
        episodeCount: 0,
        seasonsCount: 0,
        note: `Erro ao cadastrar: ${msg}`,
      });
    }
  }

  workingList.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const report: RetroSyncReport = {
    checkedAt: new Date().toISOString(),
    alreadyExistedCount,
    addedCount,
    repairedCount,
    missingEpisodesCount,
    items,
    logs,
  };

  saveRetroSyncReport(profileId, report);

  return {
    report,
    updatedSeriesList: workingList,
    changed,
  };
}

/**
 * Garante que todas as 20 séries do Modo TV Retrô estejam presentes no catálogo do perfil,
 * sem criar duplicatas e preservando todos os dados/históricos das séries que já existiam.
 * Protegido contra execuções simultâneas (StrictMode / cliques rápidos).
 */
export function ensureRetroTvSeriesInCatalog(
  profileId: string,
  currentSeriesList: Series[],
  options?: { forceIncludeDismissed?: boolean }
): Promise<RetroSyncResult> {
  const existingPromise = inFlightSyncByProfile.get(profileId);
  if (existingPromise) return existingPromise;

  const promise = runRetroSyncInternal(profileId, currentSeriesList, options).finally(() => {
    inFlightSyncByProfile.delete(profileId);
  });
  inFlightSyncByProfile.set(profileId, promise);
  return promise;
}
