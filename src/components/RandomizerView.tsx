import { useMemo, useState } from 'react';
import {
  Shuffle,
  Heart,
  Sparkles,
  Star,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Clock,
  StickyNote,
  History,
  Tv,
  Check,
  Trash2,
  Clapperboard,
  Radio,
} from 'lucide-react';
import { FESTIVE_THEMES, MOOD_OPTIONS } from '../constants/catalog';
import { MarathonModePanel } from './MarathonModePanel';
import { MarathonScheduleView } from './MarathonScheduleView';
import { SeriesDrawPanel } from './SeriesDrawPanel';
import {
  SeriesDrawResultCard,
  type SeriesDrawResult,
} from './SeriesDrawResultCard';
import { RetroTvView } from './RetroTvView';
import {
  loadMarathonSession,
  makeEpisodeWatchKey,
  saveMarathonSession,
} from '../services/marathonStorage';
import {
  buildCatalogWatchedKeySet,
  catalogWatchKeyToCanonical,
} from '../services/trackingStorage';
import {
  buildMarathonSession,
  findMarathonCandidates,
  findReplacementForMarathonSlot,
  getEpisodeRuntimeMinutes,
} from '../utils/marathonEngine';
import { collectRetroCatalogPool } from '../utils/retroTvEngine';
import type {
  DrawHistoryItem,
  DrawMode,
  DurationFilter,
  Episode,
  FestiveTag,
  MarathonDurationPreset,
  MarathonSession,
  MarathonThemeId,
  MoodTag,
  RetroSyncReport,
  Series,
  UserTrackingState,
} from '../types';

interface RandomizerViewProps {
  profileId: string;
  seriesList: Series[];
  history: DrawHistoryItem[];
  trackingState: UserTrackingState;
  retroSyncReport: RetroSyncReport | null;
  syncingRetro: boolean;
  onResyncRetroShows: () => Promise<void>;
  onToggleCanonicalWatched: (canonicalKey: string, label: string) => void;
  onClearAllWatched: () => void;
  onRecordDraw: (
    item: Omit<DrawHistoryItem, 'id' | 'profile_id' | 'drawn_at'>
  ) => Promise<void>;
  onClearHistory: () => Promise<void>;
  onQuickUpdateEpisode: (
    seriesId: string,
    seasonNumber: number,
    episodeNumber: number,
    patch: Partial<Pick<Episode, 'is_supreme_comfort' | 'personal_note'>>
  ) => Promise<void>;
  onNotify?: (message: string) => void;
}

interface Candidate {
  series: Series;
  episode: Episode;
}

interface DisplayedResult {
  seriesId: string | null;
  seriesName: string;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  synopsis: string;
  personalNote: string;
  streamingProviders: string[];
  festiveTags: FestiveTag[];
  durationCategory: '20' | '45';
  isSupremeComfort: boolean;
  modeUsed: string;
  drawKey: number;
}

function formatTimeShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function RandomizerView({
  profileId,
  seriesList,
  history,
  trackingState,
  retroSyncReport,
  syncingRetro,
  onResyncRetroShows,
  onToggleCanonicalWatched,
  onClearAllWatched,
  onRecordDraw,
  onClearHistory,
  onQuickUpdateEpisode,
  onNotify,
}: RandomizerViewProps) {
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');
  const [mode, setMode] = useState<DrawMode>('random');
  const [selectedMood, setSelectedMood] = useState<MoodTag>('Conforto & Leveza');
  const [themeOrGenreType, setThemeOrGenreType] = useState<'festive' | 'genre'>('festive');
  const [selectedFestive, setSelectedFestive] = useState<FestiveTag>('Natal');
  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);

  // Estado do Modo 5 — Modo Maratona (isolado por perfil)
  const [marathonThemeId, setMarathonThemeId] = useState<MarathonThemeId>('natal');
  const [marathonCustomQuery, setMarathonCustomQuery] = useState('');
  const [marathonDurationPreset, setMarathonDurationPreset] =
    useState<MarathonDurationPreset>(120);
  const [marathonCustomHours, setMarathonCustomHours] = useState(1);
  const [marathonCustomMinutes, setMarathonCustomMinutes] = useState(30);
  const [marathonExcludeWatched, setMarathonExcludeWatched] = useState(true);
  const [marathonExcludedSeriesIds, setMarathonExcludedSeriesIds] = useState<Set<string>>(
    () => new Set()
  );
  // Progresso unificado entre Sorteador (Modos 5/6), Acompanhamento Individual e Universos
  const watchedKeys = useMemo(
    () => buildCatalogWatchedKeySet(trackingState.watchedCanonical, seriesList),
    [trackingState.watchedCanonical, seriesList]
  );
  const [marathonSession, setMarathonSession] = useState<MarathonSession | null>(() =>
    loadMarathonSession(profileId)
  );
  const [marathonError, setMarathonError] = useState('');
  const [marathonSwapNotice, setMarathonSwapNotice] = useState('');

  // Estado do Modo 6 — Sorteio por Série Específica (isolado por perfil)
  const [seriesDrawSelectedId, setSeriesDrawSelectedId] = useState('');
  const [seriesDrawSeason, setSeriesDrawSeason] = useState<'all' | number>('all');
  const [seriesDrawExcludeWatched, setSeriesDrawExcludeWatched] = useState(false);
  const [seriesDrawOnlyFavorites, setSeriesDrawOnlyFavorites] = useState(false);
  const [seriesDrawResult, setSeriesDrawResult] = useState<SeriesDrawResult | null>(null);
  const [seriesDrawNotice, setSeriesDrawNotice] = useState('');

  const [result, setResult] = useState<DisplayedResult | null>(() => {
    if (history.length === 0) return null;
    const latest = history[0];
    return {
      seriesId: latest.series_id,
      seriesName: latest.series_name,
      seasonNumber: latest.season_number,
      episodeNumber: latest.episode_number,
      episodeTitle: latest.episode_title,
      synopsis: latest.synopsis,
      personalNote: latest.personal_note,
      streamingProviders: latest.streaming_providers,
      festiveTags: latest.festive_tags,
      durationCategory: latest.duration_category,
      isSupremeComfort: latest.is_supreme_comfort,
      modeUsed: latest.mode_used,
      drawKey: 0,
    };
  });

  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [emptyNotice, setEmptyNotice] = useState('');

  // Todas as séries ativas do catálogo (usadas pelos Modos 5 e 6 independente do filtro ~20/~45 min)
  const allActiveSeries = useMemo(() => {
    return seriesList
      .filter((s) => s.is_active && s.episodes.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [seriesList]);

  const retroPoolSummary = useMemo(
    () => collectRetroCatalogPool(seriesList, trackingState.watchedCanonical),
    [seriesList, trackingState.watchedCanonical]
  );

  // Considera apenas séries com a chavinha "Ativa no sorteio" ligada (Modos 1 a 4)
  const activeSeries = useMemo(() => {
    return seriesList.filter((s) => {
      if (!s.is_active) return false;
      if (durationFilter !== 'all' && s.duration_category !== durationFilter) return false;
      return s.episodes.length > 0;
    });
  }, [seriesList, durationFilter]);

  const effectiveMarathonTargetMinutes = useMemo(() => {
    if (marathonDurationPreset !== 'custom') return marathonDurationPreset;
    return Math.max(15, marathonCustomHours * 60 + marathonCustomMinutes);
  }, [marathonDurationPreset, marathonCustomHours, marathonCustomMinutes]);

  const marathonCandidatePool = useMemo(() => {
    return findMarathonCandidates({
      seriesList,
      themeId: marathonThemeId,
      customThemeQuery: marathonCustomQuery,
      excludeWatched: marathonExcludeWatched,
      watchedKeys,
      excludedSeriesIds: marathonExcludedSeriesIds,
    });
  }, [
    seriesList,
    marathonThemeId,
    marathonCustomQuery,
    marathonExcludeWatched,
    watchedKeys,
    marathonExcludedSeriesIds,
  ]);

  // Série ativa selecionada e episódios elegíveis do Modo 6 (sem exigir continuidade)
  const selectedSeriesForDraw = useMemo(() => {
    if (!seriesDrawSelectedId) return null;
    return allActiveSeries.find((s) => s.id === seriesDrawSelectedId) || null;
  }, [allActiveSeries, seriesDrawSelectedId]);

  const seriesDrawEligibleEpisodes = useMemo(() => {
    if (!selectedSeriesForDraw) return [];
    return selectedSeriesForDraw.episodes.filter((ep) => {
      if (seriesDrawSeason !== 'all' && ep.season_number !== seriesDrawSeason) {
        return false;
      }
      if (seriesDrawOnlyFavorites && !ep.is_supreme_comfort) {
        return false;
      }
      if (seriesDrawExcludeWatched) {
        const key = makeEpisodeWatchKey(
          selectedSeriesForDraw.id,
          ep.season_number,
          ep.episode_number
        );
        if (watchedKeys.has(key)) return false;
      }
      return true;
    });
  }, [
    selectedSeriesForDraw,
    seriesDrawSeason,
    seriesDrawOnlyFavorites,
    seriesDrawExcludeWatched,
    watchedKeys,
  ]);

  // Lista dinâmica de gêneros disponíveis nas séries ativas
  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    activeSeries.forEach((s) => s.genres.forEach((g) => set.add(g)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [activeSeries]);

  const effectiveGenre =
    selectedGenre && availableGenres.includes(selectedGenre)
      ? selectedGenre
      : availableGenres[0] || '';

  // Calcula os candidatos elegíveis para o modo + filtro de duração atual
  const eligibleCandidates = useMemo((): { bySeries: Map<string, Candidate[]>; flat: Candidate[] } => {
    const bySeries = new Map<string, Candidate[]>();
    const flat: Candidate[] = [];

    for (const s of activeSeries) {
      if (mode === 'mood' && !s.moods.includes(selectedMood)) {
        continue;
      }
      if (mode === 'genre_or_theme' && themeOrGenreType === 'genre') {
        if (!effectiveGenre || !s.genres.includes(effectiveGenre)) continue;
      }

      const matchingEps = s.episodes.filter((ep) => {
        if (mode === 'supreme') return ep.is_supreme_comfort;
        if (mode === 'genre_or_theme' && themeOrGenreType === 'festive') {
          return ep.festive_tags.includes(selectedFestive);
        }
        return true;
      });

      if (matchingEps.length > 0) {
        const list = matchingEps.map((episode) => ({ series: s, episode }));
        bySeries.set(s.id, list);
        flat.push(...list);
      }
    }

    return { bySeries, flat };
  }, [activeSeries, mode, selectedMood, themeOrGenreType, selectedFestive, effectiveGenre]);

  function getModeLabel(): string {
    if (mode === 'random') return 'Aleatório Total';
    if (mode === 'mood') return `Humor: ${selectedMood}`;
    if (mode === 'genre_or_theme') {
      return themeOrGenreType === 'festive'
        ? `Especial: ${selectedFestive}`
        : `Gênero: ${effectiveGenre}`;
    }
    return 'Só Conforto Supremo ★';
  }

  async function handleDraw() {
    setEmptyNotice('');
    setEditingNote(false);

    const { bySeries, flat } = eligibleCandidates;
    if (flat.length === 0) {
      if (mode === 'supreme') {
        setEmptyNotice(
          'Nenhum episódio marcado com ★ Conforto Supremo corresponde aos filtros ativos. Abra "Editar Série" no Catálogo para estrelar seus favoritos!'
        );
      } else if (mode === 'genre_or_theme' && themeOrGenreType === 'festive') {
        setEmptyNotice(
          `Nenhum episódio de "${selectedFestive}" encontrado para as séries ativas e duração selecionada.`
        );
      } else {
        setEmptyNotice(
          'Nenhuma série ativa encontrada com esses filtros. Verifique a duração ou ative mais séries no Catálogo.'
        );
      }
      return;
    }

    const isSameAsCurrent = (c: Candidate) =>
      result &&
      c.series.id === result.seriesId &&
      c.episode.season_number === result.seasonNumber &&
      c.episode.episode_number === result.episodeNumber;

    let picked: Candidate;

    // Para Aleatório Total, Humor e Gênero: sorteia primeiro a série (equilibrado) e depois o episódio
    if (mode === 'random' || mode === 'mood' || (mode === 'genre_or_theme' && themeOrGenreType === 'genre')) {
      const seriesKeys = Array.from(bySeries.keys());
      let attempts = 0;
      do {
        const randomSeriesKey = seriesKeys[Math.floor(Math.random() * seriesKeys.length)];
        const eps = bySeries.get(randomSeriesKey) || [];
        picked = eps[Math.floor(Math.random() * eps.length)];
        attempts += 1;
      } while (flat.length > 1 && isSameAsCurrent(picked) && attempts < 8);
    } else {
      // Para Especiais Festivos e Conforto Supremo: sorteio uniforme entre os episódios elegíveis
      const pool = flat.length > 1 ? flat.filter((c) => !isSameAsCurrent(c)) : flat;
      picked = pool[Math.floor(Math.random() * pool.length)];
    }

    const modeUsed = getModeLabel();
    const nextResult: DisplayedResult = {
      seriesId: picked.series.id,
      seriesName: picked.series.name,
      seasonNumber: picked.episode.season_number,
      episodeNumber: picked.episode.episode_number,
      episodeTitle: picked.episode.title,
      synopsis: picked.episode.synopsis || 'Sinopse não cadastrada para este episódio.',
      personalNote: picked.episode.personal_note || '',
      streamingProviders: picked.series.streaming_providers,
      festiveTags: picked.episode.festive_tags,
      durationCategory: picked.series.duration_category,
      isSupremeComfort: picked.episode.is_supreme_comfort,
      modeUsed,
      drawKey: Date.now(),
    };

    setResult(nextResult);
    setSynopsisOpen(false);

    await onRecordDraw({
      series_id: nextResult.seriesId,
      series_name: nextResult.seriesName,
      season_number: nextResult.seasonNumber,
      episode_number: nextResult.episodeNumber,
      episode_title: nextResult.episodeTitle,
      synopsis: nextResult.synopsis,
      personal_note: nextResult.personalNote,
      streaming_providers: nextResult.streamingProviders,
      festive_tags: nextResult.festiveTags,
      duration_category: nextResult.durationCategory,
      is_supreme_comfort: nextResult.isSupremeComfort,
      mode_used: modeUsed,
    });
  }

  function handleRestoreFromHistory(item: DrawHistoryItem) {
    setResult({
      seriesId: item.series_id,
      seriesName: item.series_name,
      seasonNumber: item.season_number,
      episodeNumber: item.episode_number,
      episodeTitle: item.episode_title,
      synopsis: item.synopsis || 'Sinopse não cadastrada.',
      personalNote: item.personal_note || '',
      streamingProviders: item.streaming_providers,
      festiveTags: item.festive_tags,
      durationCategory: item.duration_category,
      isSupremeComfort: item.is_supreme_comfort,
      modeUsed: item.mode_used,
      drawKey: Date.now(),
    });
    setSynopsisOpen(false);
    setEditingNote(false);
    if (mode === 'marathon' || mode === 'by_series') {
      setMode('random');
    }
  }

  async function handleToggleResultStar() {
    if (!result || !result.seriesId) return;
    const nextVal = !result.isSupremeComfort;
    setResult({ ...result, isSupremeComfort: nextVal });
    await onQuickUpdateEpisode(result.seriesId, result.seasonNumber, result.episodeNumber, {
      is_supreme_comfort: nextVal,
    });
  }

  async function handleSaveQuickNote() {
    if (!result || !result.seriesId) return;
    const clean = noteDraft.trim();
    setResult({ ...result, personalNote: clean });
    setEditingNote(false);
    await onQuickUpdateEpisode(result.seriesId, result.seasonNumber, result.episodeNumber, {
      personal_note: clean,
    });
  }

  // ============================================================================
  // Ações do Modo 5 — Modo Maratona
  // ============================================================================

  function persistMarathonSession(next: MarathonSession | null) {
    setMarathonSession(next);
    saveMarathonSession(profileId, next);
  }

  function handleGenerateMarathon() {
    setMarathonError('');
    setMarathonSwapNotice('');

    const previousKeys = marathonSession
      ? new Set(
          marathonSession.items.map((item) =>
            makeEpisodeWatchKey(item.seriesId, item.seasonNumber, item.episodeNumber)
          )
        )
      : undefined;

    const { session, errorMessage } = buildMarathonSession({
      profileId,
      seriesList,
      themeId: marathonThemeId,
      customThemeQuery: marathonCustomQuery,
      targetMinutes: effectiveMarathonTargetMinutes,
      excludeWatched: marathonExcludeWatched,
      watchedKeys,
      excludedSeriesIds: marathonExcludedSeriesIds,
      previousEpisodeKeys: previousKeys,
    });

    if (!session) {
      persistMarathonSession(null);
      setMarathonError(errorMessage || 'Não foi possível montar a maratona com os filtros atuais.');
      return;
    }

    persistMarathonSession(session);
  }

  function handleStartMarathon() {
    if (!marathonSession) return;
    const updated: MarathonSession = {
      ...marathonSession,
      started: true,
      startedAt: marathonSession.startedAt || new Date().toISOString(),
    };
    persistMarathonSession(updated);
    onNotify?.('Maratona iniciada! Marque cada episódio conforme assistir.');
  }

  function handlePauseMarathon() {
    if (!marathonSession) return;
    const updated: MarathonSession = {
      ...marathonSession,
      started: false,
    };
    persistMarathonSession(updated);
  }

  function handleToggleWatchedEpisode(episodeKey: string, label: string) {
    const canonical = catalogWatchKeyToCanonical(episodeKey, seriesList);
    if (!canonical) return;
    onToggleCanonicalWatched(canonical, label);
  }

  function handleClearWatchedEpisodes() {
    onClearAllWatched();
  }

  function handleToggleExcludeSeries(seriesId: string) {
    setMarathonExcludedSeriesIds((prev) => {
      const next = new Set(prev);
      if (next.has(seriesId)) {
        next.delete(seriesId);
      } else {
        next.add(seriesId);
      }
      return next;
    });
  }

  function handleSwapMarathonItem(index: number) {
    if (!marathonSession) return;
    setMarathonSwapNotice('');

    const { replacement, reason } = findReplacementForMarathonSlot({
      session: marathonSession,
      slotIndex: index,
      seriesList,
      excludeWatched: marathonExcludeWatched,
      watchedKeys,
      excludedSeriesIds: marathonExcludedSeriesIds,
    });

    if (!replacement) {
      setMarathonSwapNotice(
        reason || 'Não há outro episódio compatível disponível para trocar neste momento.'
      );
      return;
    }

    const nextItems = [...marathonSession.items];
    nextItems[index] = replacement;
    persistMarathonSession({
      ...marathonSession,
      items: nextItems,
    });
    onNotify?.(
      `Episódio trocado por ${replacement.seriesName} T${String(replacement.seasonNumber).padStart(
        2,
        '0'
      )}E${String(replacement.episodeNumber).padStart(2, '0')}!`
    );
  }

  function handleRemoveMarathonItem(index: number) {
    if (!marathonSession) return;
    setMarathonSwapNotice('');
    const removed = marathonSession.items[index];
    const nextItems = marathonSession.items.filter((_, idx) => idx !== index);
    persistMarathonSession({
      ...marathonSession,
      items: nextItems,
    });
    if (removed) {
      onNotify?.(`"${removed.episodeTitle}" removido da maratona.`);
    }
  }

  function handleMoveMarathonItem(index: number, direction: 'up' | 'down') {
    if (!marathonSession) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= marathonSession.items.length) return;
    const nextItems = [...marathonSession.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(targetIndex, 0, moved);
    persistMarathonSession({
      ...marathonSession,
      items: nextItems,
    });
  }

  // ============================================================================
  // Ações do Modo 6 — Sorteio por Série Específica
  // ============================================================================

  function handleSelectSeriesForDraw(seriesId: string) {
    setSeriesDrawSelectedId(seriesId);
    setSeriesDrawSeason('all');
    setSeriesDrawNotice('');
    // Se trocar de série e a nova série não tiver favoritos, desliga o filtro de favoritos automaticamente
    const target = allActiveSeries.find((s) => s.id === seriesId);
    if (target && !target.episodes.some((ep) => ep.is_supreme_comfort)) {
      setSeriesDrawOnlyFavorites(false);
    }
  }

  async function handleDrawFromSeries() {
    setSeriesDrawNotice('');

    if (!selectedSeriesForDraw) {
      setSeriesDrawNotice('Escolha primeiro uma série ativa do seu catálogo para sortear.');
      return;
    }

    if (seriesDrawEligibleEpisodes.length === 0) {
      if (seriesDrawOnlyFavorites && seriesDrawSeason !== 'all') {
        setSeriesDrawNotice(
          `Nenhum episódio favorito ★ encontrado na Temporada ${seriesDrawSeason} de "${selectedSeriesForDraw.name}" com os filtros ativos.`
        );
      } else if (seriesDrawOnlyFavorites) {
        setSeriesDrawNotice(
          `Nenhum episódio marcado como favorito ★ disponível em "${selectedSeriesForDraw.name}" com os filtros atuais.`
        );
      } else if (seriesDrawExcludeWatched) {
        setSeriesDrawNotice(
          'Todos os episódios disponíveis nesse filtro já estão marcados como assistidos. Desative "Excluir já assistidos" ou escolha outra temporada.'
        );
      } else {
        setSeriesDrawNotice('Nenhum episódio disponível para os filtros selecionados.');
      }
      return;
    }

    const isSameAsPrevious = (ep: Episode) =>
      seriesDrawResult &&
      seriesDrawResult.seriesId === selectedSeriesForDraw.id &&
      seriesDrawResult.seasonNumber === ep.season_number &&
      seriesDrawResult.episodeNumber === ep.episode_number;

    // Evita repetir imediatamente o episódio anterior sempre que houver outras opções
    const pool =
      seriesDrawEligibleEpisodes.length > 1
        ? seriesDrawEligibleEpisodes.filter((ep) => !isSameAsPrevious(ep))
        : seriesDrawEligibleEpisodes;

    const picked = pool[Math.floor(Math.random() * pool.length)];
    const runtimeMinutes = getEpisodeRuntimeMinutes(selectedSeriesForDraw, picked);

    const filterParts: string[] = ['Sorteio por Série'];
    if (seriesDrawSeason !== 'all') filterParts.push(`Temp. ${seriesDrawSeason}`);
    if (seriesDrawOnlyFavorites) filterParts.push('★ Favoritos');
    const filterSummary = filterParts.join(' · ');

    const nextResult: SeriesDrawResult = {
      seriesId: selectedSeriesForDraw.id,
      seriesName: selectedSeriesForDraw.name,
      seasonNumber: picked.season_number,
      episodeNumber: picked.episode_number,
      episodeTitle: picked.title,
      synopsis: picked.synopsis || 'Sinopse não cadastrada para este episódio.',
      personalNote: picked.personal_note || '',
      streamingProviders: [...selectedSeriesForDraw.streaming_providers],
      festiveTags: [...picked.festive_tags],
      runtimeMinutes,
      isSupremeComfort: picked.is_supreme_comfort,
      filterSummary,
      drawKey: Date.now(),
    };

    setSeriesDrawResult(nextResult);

    await onRecordDraw({
      series_id: nextResult.seriesId,
      series_name: nextResult.seriesName,
      season_number: nextResult.seasonNumber,
      episode_number: nextResult.episodeNumber,
      episode_title: nextResult.episodeTitle,
      synopsis: nextResult.synopsis,
      personal_note: nextResult.personalNote,
      streaming_providers: nextResult.streamingProviders,
      festive_tags: nextResult.festiveTags,
      duration_category: selectedSeriesForDraw.duration_category,
      is_supreme_comfort: nextResult.isSupremeComfort,
      mode_used: filterSummary,
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Filtro rápido de duração no topo do sorteador (Modos 1 a 4) */}
      {mode !== 'marathon' && mode !== 'by_series' && mode !== 'retro_tv' && (
        <div className="duration-bar" role="group" aria-label="Filtro rápido de duração">
          <button
            id="dur-all"
            type="button"
            className={`duration-pill ${durationFilter === 'all' ? 'active' : ''}`}
            onClick={() => setDurationFilter('all')}
          >
            Qualquer duração
          </button>
          <button
            id="dur-20"
            type="button"
            className={`duration-pill ${durationFilter === '20' ? 'active' : ''}`}
            onClick={() => setDurationFilter('20')}
          >
            Tenho ~20 min
          </button>
          <button
            id="dur-45"
            type="button"
            className={`duration-pill ${durationFilter === '45' ? 'active' : ''}`}
            onClick={() => setDurationFilter('45')}
          >
            Tenho ~45 min
          </button>
        </div>
      )}

      {/* Modos de Sorteio */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 style={{ fontSize: '1.02rem' }}>Escolha o modo de sorteio</h2>
          {mode === 'marathon' ? (
            <span className="badge badge-soft">
              {marathonCandidatePool.bySeries.size}{' '}
              {marathonCandidatePool.bySeries.size === 1 ? 'série' : 'séries'} ·{' '}
              {marathonCandidatePool.candidates.length} eps
            </span>
          ) : mode === 'by_series' ? (
            <span className="badge badge-soft">
              {selectedSeriesForDraw
                ? `${seriesDrawEligibleEpisodes.length} ${
                    seriesDrawEligibleEpisodes.length === 1 ? 'ep' : 'eps'
                  }`
                : `${allActiveSeries.length} ${
                    allActiveSeries.length === 1 ? 'série ativa' : 'séries ativas'
                  }`}
            </span>
          ) : mode === 'retro_tv' ? (
            <span className="badge badge-soft">
              {retroPoolSummary.participatingSeries.length}{' '}
              {retroPoolSummary.participatingSeries.length === 1 ? 'série' : 'séries'} ·{' '}
              {retroPoolSummary.totalEpisodes} eps
            </span>
          ) : (
            <span className="badge badge-soft">
              {eligibleCandidates.bySeries.size}{' '}
              {eligibleCandidates.bySeries.size === 1 ? 'série' : 'séries'} ·{' '}
              {eligibleCandidates.flat.length} eps
            </span>
          )}
        </div>

        <div className="modes-grid">
          <button
            id="mode-random"
            type="button"
            className={`mode-card ${mode === 'random' ? 'active' : ''}`}
            onClick={() => setMode('random')}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Shuffle size={16} />
              </span>
              <span className="mode-number">Modo 1</span>
            </div>
            <div className="mode-title">Aleatório Total</div>
            <div className="mode-desc">Qualquer série e episódio ativo</div>
          </button>

          <button
            id="mode-mood"
            type="button"
            className={`mode-card ${mode === 'mood' ? 'active' : ''}`}
            onClick={() => setMode('mood')}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Heart size={16} />
              </span>
              <span className="mode-number">Modo 2</span>
            </div>
            <div className="mode-title">Por Humor do Dia</div>
            <div className="mode-desc">Leveza, risada, ação ou nostalgia</div>
          </button>

          <button
            id="mode-theme"
            type="button"
            className={`mode-card ${mode === 'genre_or_theme' ? 'active' : ''}`}
            onClick={() => setMode('genre_or_theme')}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Sparkles size={16} />
              </span>
              <span className="mode-number">Modo 3</span>
            </div>
            <div className="mode-title">Gênero ou Tema</div>
            <div className="mode-desc">Natal, Halloween, Ação de Graças</div>
          </button>

          <button
            id="mode-supreme"
            type="button"
            className={`mode-card ${mode === 'supreme' ? 'active' : ''}`}
            onClick={() => setMode('supreme')}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Star size={16} />
              </span>
              <span className="mode-number">Modo 4</span>
            </div>
            <div className="mode-title">Conforto Supremo</div>
            <div className="mode-desc">Só favoritos com estrela ★</div>
          </button>

          <button
            id="mode-marathon"
            type="button"
            className={`mode-card ${mode === 'marathon' ? 'active' : ''}`}
            onClick={() => {
              setMode('marathon');
              setMarathonError('');
            }}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Clapperboard size={16} />
              </span>
              <span className="mode-number">Modo 5</span>
            </div>
            <div className="mode-title">Modo Maratona</div>
            <div className="mode-desc">
              Monte uma sequência de episódios de diferentes séries que tenham uma temática em comum.
            </div>
          </button>

          <button
            id="mode-by-series"
            type="button"
            className={`mode-card ${mode === 'by_series' ? 'active' : ''}`}
            onClick={() => {
              setMode('by_series');
              setSeriesDrawNotice('');
            }}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Tv size={16} />
              </span>
              <span className="mode-number">Modo 6</span>
            </div>
            <div className="mode-title">Sorteio por Série</div>
            <div className="mode-desc">
              Escolha uma série específica e sorteie um episódio aleatório dela.
            </div>
          </button>

          <button
            id="mode-retro-tv"
            type="button"
            className={`mode-card mode-card-wide ${mode === 'retro_tv' ? 'active' : ''}`}
            onClick={() => setMode('retro_tv')}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Radio size={16} />
              </span>
              <span className="mode-number">Modo TV Retrô</span>
            </div>
            <div className="mode-title">Modo TV Retrô</div>
            <div className="mode-desc">
              Ligue a TV e assista a episódios aleatórios alternando entre 20 clássicos nostálgicos, troque de canal e acompanhe o histórico.
            </div>
          </button>
        </div>

        {/* Sub-opções do Modo 2 — Por Humor do Dia */}
        {mode === 'mood' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="field-label">Como você está se sentindo hoje?</span>
            <div className="chip-list">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip ${selectedMood === m.id ? 'selected' : ''}`}
                  onClick={() => setSelectedMood(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sub-opções do Modo 3 — Por Gênero ou Tema Especial */}
        {mode === 'genre_or_theme' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="tabs-bar">
              <button
                type="button"
                className={`tab-btn ${themeOrGenreType === 'festive' ? 'active' : ''}`}
                onClick={() => setThemeOrGenreType('festive')}
              >
                Temas Especiais
              </button>
              <button
                type="button"
                className={`tab-btn ${themeOrGenreType === 'genre' ? 'active' : ''}`}
                onClick={() => setThemeOrGenreType('genre')}
              >
                Por Gênero
              </button>
            </div>

            {themeOrGenreType === 'festive' ? (
              <div className="chip-list">
                {FESTIVE_THEMES.map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    className={`chip ${selectedFestive === theme ? 'selected' : ''}`}
                    onClick={() => setSelectedFestive(theme)}
                  >
                    <Sparkles size={13} />
                    {theme}
                  </button>
                ))}
              </div>
            ) : (
              <div className="chip-list">
                {availableGenres.length === 0 ? (
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Nenhum gênero disponível para o filtro atual.
                  </span>
                ) : (
                  availableGenres.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      className={`chip ${effectiveGenre === genre ? 'selected' : ''}`}
                      onClick={() => setSelectedGenre(genre)}
                    >
                      {genre}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Sub-opções e CTA do Modo 5 — Modo Maratona */}
        {mode === 'marathon' ? (
          <MarathonModePanel
            activeSeries={allActiveSeries}
            themeId={marathonThemeId}
            onSelectTheme={(t) => {
              setMarathonThemeId(t);
              setMarathonError('');
            }}
            customThemeQuery={marathonCustomQuery}
            onChangeCustomThemeQuery={(v) => {
              setMarathonCustomQuery(v);
              setMarathonError('');
            }}
            durationPreset={marathonDurationPreset}
            onSelectDurationPreset={setMarathonDurationPreset}
            customHours={marathonCustomHours}
            customMinutes={marathonCustomMinutes}
            onChangeCustomHours={setMarathonCustomHours}
            onChangeCustomMinutes={setMarathonCustomMinutes}
            effectiveTargetMinutes={effectiveMarathonTargetMinutes}
            excludeWatched={marathonExcludeWatched}
            onToggleExcludeWatched={() => setMarathonExcludeWatched((v) => !v)}
            watchedCount={watchedKeys.size}
            onClearWatched={handleClearWatchedEpisodes}
            excludedSeriesIds={marathonExcludedSeriesIds}
            onToggleExcludeSeries={handleToggleExcludeSeries}
            onClearExcludedSeries={() => setMarathonExcludedSeriesIds(new Set())}
            candidatePool={marathonCandidatePool}
            errorNotice={marathonError}
            onGenerateMarathon={handleGenerateMarathon}
          />
        ) : mode === 'by_series' ? (
          <SeriesDrawPanel
            activeSeries={allActiveSeries}
            selectedSeriesId={seriesDrawSelectedId}
            onSelectSeries={handleSelectSeriesForDraw}
            selectedSeason={seriesDrawSeason}
            onSelectSeason={(s) => {
              setSeriesDrawSeason(s);
              setSeriesDrawNotice('');
            }}
            excludeWatched={seriesDrawExcludeWatched}
            onToggleExcludeWatched={() => {
              setSeriesDrawExcludeWatched((v) => !v);
              setSeriesDrawNotice('');
            }}
            onlyFavorites={seriesDrawOnlyFavorites}
            onToggleOnlyFavorites={() => {
              setSeriesDrawOnlyFavorites((v) => !v);
              setSeriesDrawNotice('');
            }}
            onResetEpisodeFilters={() => {
              setSeriesDrawExcludeWatched(false);
              setSeriesDrawOnlyFavorites(false);
              setSeriesDrawNotice('');
            }}
            watchedKeys={watchedKeys}
            eligibleEpisodes={seriesDrawEligibleEpisodes}
            notice={seriesDrawNotice}
            onDraw={() => {
              void handleDrawFromSeries();
            }}
          />
        ) : mode === 'retro_tv' ? null : (
          <>
            {emptyNotice && <div className="alert alert-warn">{emptyNotice}</div>}

            <button
              id="btn-draw-episode"
              type="button"
              className="btn btn-primary btn-primary-lg"
              onClick={handleDraw}
            >
              <Shuffle size={19} />
              Sortear Episódio de Conforto
            </button>
          </>
        )}
      </section>

      {/* Modo TV Retrô — Experiência independente de TV aleatória */}
      {mode === 'retro_tv' && (
        <RetroTvView
          key={`${profileId}-${retroPoolSummary.participatingSeries.length > 0 ? 'ready' : 'empty'}`}
          profileId={profileId}
          seriesList={seriesList}
          trackingState={trackingState}
          syncReport={retroSyncReport}
          syncingRetro={syncingRetro}
          onResyncRetroShows={onResyncRetroShows}
          onToggleCanonicalWatched={onToggleCanonicalWatched}
          onNotify={onNotify}
        />
      )}

      {/* Card da Programação do Modo 5 — Modo Maratona */}
      {mode === 'marathon' && marathonSession && (
        <MarathonScheduleView
          session={marathonSession}
          seriesList={seriesList}
          watchedKeys={watchedKeys}
          unsyncedActiveSeriesCount={marathonCandidatePool.unsyncedActiveSeriesCount}
          swapNotice={marathonSwapNotice}
          onRerollMarathon={handleGenerateMarathon}
          onStartMarathon={handleStartMarathon}
          onPauseMarathon={handlePauseMarathon}
          onToggleWatched={handleToggleWatchedEpisode}
          onSwapItem={handleSwapMarathonItem}
          onRemoveItem={handleRemoveMarathonItem}
          onMoveItem={handleMoveMarathonItem}
          onQuickUpdateEpisode={onQuickUpdateEpisode}
        />
      )}

      {/* Card do Resultado do Modo 6 — Sorteio por Série */}
      {mode === 'by_series' && seriesDrawResult && (
        <SeriesDrawResultCard
          result={seriesDrawResult}
          liveSeries={seriesList.find((s) => s.id === seriesDrawResult.seriesId) || null}
          watchedKeys={watchedKeys}
          canDrawAnother={
            seriesDrawResult.seriesId === selectedSeriesForDraw?.id
              ? seriesDrawEligibleEpisodes.length > 1
              : true
          }
          onDrawAgain={() => {
            void handleDrawFromSeries();
          }}
          onToggleWatched={handleToggleWatchedEpisode}
          onQuickUpdateEpisode={onQuickUpdateEpisode}
        />
      )}

      {/* Card do Resultado Sorteado (Modos 1 a 4) */}
      {mode !== 'marathon' && mode !== 'by_series' && mode !== 'retro_tv' && result && (
        <section key={result.drawKey} className="result-card" aria-label="Resultado sorteado">
          <div className="result-eyebrow">
            <span className="result-episode-code">
              Temporada {result.seasonNumber} · Episódio {result.episodeNumber}
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className="badge badge-soft">
                <Clock size={12} />~{result.durationCategory} min
              </span>
              <span className="badge">{result.modeUsed}</span>
            </div>
          </div>

          <div>
            <h2 className="result-series-name">{result.seriesName}</h2>
            <p className="result-ep-title">
              T{String(result.seasonNumber).padStart(2, '0')}E
              {String(result.episodeNumber).padStart(2, '0')} — {result.episodeTitle}
            </p>
          </div>

          {/* Tags festivas & botão rápido de estrela */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
            {result.festiveTags.map((tag) => (
              <span key={tag} className="badge badge-festive">
                <Sparkles size={12} />
                {tag}
              </span>
            ))}

            {result.seriesId && (
              <button
                type="button"
                className={`star-btn ${result.isSupremeComfort ? 'active' : ''}`}
                onClick={handleToggleResultStar}
              >
                <Star
                  size={13}
                  fill={result.isSupremeComfort ? '#D69E14' : 'none'}
                  color={result.isSupremeComfort ? '#B88408' : 'currentColor'}
                />
                {result.isSupremeComfort ? 'Conforto Supremo' : 'Estrelar favorito'}
              </button>
            )}
          </div>

          {/* Anotação Pessoal do usuário */}
          {editingNote ? (
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                style={{ padding: '8px 11px', fontSize: '0.86rem' }}
                placeholder="Ex: Episódio musical, Muito engraçado..."
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                autoFocus
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveQuickNote}>
                <Check size={15} />
              </button>
            </div>
          ) : result.personalNote ? (
            <div className="result-note-box">
              <StickyNote size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: '0.78rem', color: 'var(--badge-text)', display: 'block' }}>
                  Sua anotação pessoal
                </strong>
                <span>{result.personalNote}</span>
              </div>
              {result.seriesId && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: '0.74rem', padding: '4px 8px' }}
                  onClick={() => {
                    setNoteDraft(result.personalNote);
                    setEditingNote(true);
                  }}
                >
                  Editar
                </button>
              )}
            </div>
          ) : result.seriesId ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'flex-start', paddingLeft: 0, fontSize: '0.8rem' }}
              onClick={() => {
                setNoteDraft('');
                setEditingNote(true);
              }}
            >
              <StickyNote size={14} />+ Adicionar anotação pessoal neste episódio
            </button>
          ) : null}

          {/* Sinopse expansível */}
          <div>
            <button
              id="btn-toggle-synopsis"
              type="button"
              className="synopsis-toggle"
              onClick={() => setSynopsisOpen((o) => !o)}
            >
              {synopsisOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              {synopsisOpen ? 'Ocultar sinopse' : 'Ver sinopse do episódio'}
            </button>
            {synopsisOpen && <div className="synopsis-body">{result.synopsis}</div>}
          </div>

          {/* Onde assistir (Badges de streaming no Brasil) */}
          <div className="streaming-section">
            <span className="streaming-label">
              <Tv size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
              Onde assistir no Brasil
            </span>
            {result.streamingProviders.length > 0 ? (
              <div className="chip-list">
                {result.streamingProviders.map((provider) => (
                  <span key={provider} className="badge">
                    {provider}
                  </span>
                ))}
              </div>
            ) : (
              <span className="streaming-missing">Onde assistir não encontrado</span>
            )}
          </div>

          <button
            id="btn-draw-again"
            type="button"
            className="btn btn-primary"
            onClick={handleDraw}
            style={{ width: '100%' }}
          >
            <RotateCw size={17} />
            Sortear Novamente
          </button>
        </section>
      )}

      {/* Histórico discreto dos últimos 5 sorteios no rodapé */}
      <section className="history-section" aria-label="Histórico dos últimos 5 sorteios">
        <div className="history-header">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <History size={15} color="var(--primary)" />
            Últimos 5 sorteios
          </span>

          {history.length === 0 ? (
            <span style={{ fontSize: '0.73rem', fontWeight: 500, color: 'var(--text-muted)' }}>
              Salvo no seu perfil
            </span>
          ) : confirmClearHistory ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                style={{ minHeight: 28, padding: '4px 10px', fontSize: '0.74rem' }}
                disabled={clearingHistory}
                onClick={async () => {
                  setClearingHistory(true);
                  try {
                    await onClearHistory();
                    setConfirmClearHistory(false);
                  } finally {
                    setClearingHistory(false);
                  }
                }}
              >
                Confirmar
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ minHeight: 28, padding: '4px 8px', fontSize: '0.74rem' }}
                disabled={clearingHistory}
                onClick={() => setConfirmClearHistory(false)}
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              id="btn-clear-history"
              type="button"
              className="btn btn-ghost btn-sm"
              style={{
                minHeight: 28,
                padding: '4px 9px',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
              }}
              onClick={() => setConfirmClearHistory(true)}
            >
              <Trash2 size={13} />
              Limpar
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Seus últimos 5 episódios sorteados aparecerão aqui para você nunca perder o resultado.
          </p>
        ) : (
          <div className="history-list">
            {history.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                className="history-row"
                onClick={() => handleRestoreFromHistory(item)}
                title="Toque para reabrir este sorteio"
              >
                <div className="history-row-main">
                  <div className="history-series">
                    {item.series_name} · T{String(item.season_number).padStart(2, '0')}E
                    {String(item.episode_number).padStart(2, '0')}
                  </div>
                  <div className="history-ep">{item.episode_title}</div>
                </div>
                <span className="history-time">{formatTimeShort(item.drawn_at)}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
