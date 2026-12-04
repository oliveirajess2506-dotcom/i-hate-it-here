import { useMemo, useState } from 'react';
import {
  Search,
  Check,
  Clock,
  Star,
  EyeOff,
  Shuffle,
  Tv,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { makeEpisodeWatchKey } from '../services/marathonStorage';
import type { Episode, Series } from '../types';

interface SeriesDrawPanelProps {
  activeSeries: Series[];
  selectedSeriesId: string;
  onSelectSeries: (seriesId: string) => void;
  selectedSeason: 'all' | number;
  onSelectSeason: (season: 'all' | number) => void;
  excludeWatched: boolean;
  onToggleExcludeWatched: () => void;
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  onResetEpisodeFilters: () => void;
  watchedKeys: Set<string>;
  eligibleEpisodes: Episode[];
  notice: string;
  onDraw: () => void;
}

export function SeriesDrawPanel({
  activeSeries,
  selectedSeriesId,
  onSelectSeries,
  selectedSeason,
  onSelectSeason,
  excludeWatched,
  onToggleExcludeWatched,
  onlyFavorites,
  onToggleOnlyFavorites,
  onResetEpisodeFilters,
  watchedKeys,
  eligibleEpisodes,
  notice,
  onDraw,
}: SeriesDrawPanelProps) {
  const [search, setSearch] = useState('');

  const selectedSeries = useMemo(
    () => activeSeries.find((s) => s.id === selectedSeriesId) || null,
    [activeSeries, selectedSeriesId]
  );

  const filteredSeries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeSeries;
    return activeSeries.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.original_name || '').toLowerCase().includes(q)
    );
  }, [activeSeries, search]);

  const seasonOptions = useMemo(() => {
    if (!selectedSeries) return [];
    const counts = new Map<number, number>();
    selectedSeries.episodes.forEach((ep) => {
      counts.set(ep.season_number, (counts.get(ep.season_number) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([seasonNumber, count]) => ({ seasonNumber, count }));
  }, [selectedSeries]);

  const seriesFavoritesCount = useMemo(() => {
    if (!selectedSeries) return 0;
    return selectedSeries.episodes.filter((ep) => ep.is_supreme_comfort).length;
  }, [selectedSeries]);

  const seriesWatchedCount = useMemo(() => {
    if (!selectedSeries) return 0;
    return selectedSeries.episodes.reduce((acc, ep) => {
      const key = makeEpisodeWatchKey(selectedSeries.id, ep.season_number, ep.episode_number);
      return acc + (watchedKeys.has(key) ? 1 : 0);
    }, 0);
  }, [selectedSeries, watchedKeys]);

  const anyEpisodeAvailableActive = !excludeWatched && !onlyFavorites;

  return (
    <div className="series-draw-config">
      {/* 1. Escolha da série */}
      <div className="marathon-section">
        <div className="marathon-section-header">
          <span className="field-label">1. Escolha uma série do seu catálogo</span>
          <span className="marathon-mini-meta">
            {activeSeries.length} {activeSeries.length === 1 ? 'série ativa' : 'séries ativas'}
          </span>
        </div>

        <div className="search-box">
          <Search size={16} className="search-box-icon" />
          <input
            id="series-draw-search"
            type="text"
            className="input"
            placeholder="Pesquisar pelo nome da série..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="series-draw-search-clear"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {activeSeries.length === 0 ? (
          <div className="alert alert-warn">
            Nenhuma série ativa no catálogo. Ative ao menos uma série na aba Catálogo para sortear.
          </div>
        ) : filteredSeries.length === 0 ? (
          <div className="series-draw-empty-search">
            Nenhuma série ativa encontrada para &ldquo;{search.trim()}&rdquo;.
          </div>
        ) : (
          <div className="series-draw-list" role="listbox" aria-label="Séries ativas disponíveis">
            {filteredSeries.map((s) => {
              const isSelected = s.id === selectedSeriesId;
              const seasonCount = Math.max(s.total_seasons, s.seasons.length, 1);
              return (
                <button
                  key={s.id}
                  id={`series-pick-${s.id}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`series-draw-option ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectSeries(s.id)}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="series-draw-option-name">{s.name}</div>
                    <div className="series-draw-option-meta">
                      <span>
                        {seasonCount} {seasonCount === 1 ? 'temporada' : 'temporadas'}
                      </span>
                      <span>·</span>
                      <span>
                        {s.episodes.length} {s.episodes.length === 1 ? 'episódio' : 'episódios'}
                      </span>
                      <span>·</span>
                      <span>~{s.avg_runtime || (s.duration_category === '20' ? 22 : 43)} min</span>
                    </div>
                  </div>
                  <span className={`series-draw-check ${isSelected ? 'checked' : ''}`}>
                    {isSelected && <Check size={14} />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Resumo da série selecionada + Filtros opcionais */}
      {selectedSeries && (
        <div className="series-draw-selected-box">
          <div className="series-draw-selected-header">
            <div style={{ minWidth: 0, flex: 1 }}>
              <span className="series-draw-selected-eyebrow">Série selecionada</span>
              <div className="series-draw-selected-title">{selectedSeries.name}</div>
            </div>
            <span className="badge badge-soft">
              <Clock size={12} />~
              {selectedSeries.avg_runtime ||
                (selectedSeries.duration_category === '20' ? 22 : 43)}{' '}
              min
            </span>
          </div>

          <div className="series-draw-selected-stats">
            <span className="badge">
              {seasonOptions.length} {seasonOptions.length === 1 ? 'temporada' : 'temporadas'}
            </span>
            <span className="badge badge-soft">
              {selectedSeries.episodes.length} eps no catálogo
            </span>
            {seriesFavoritesCount > 0 && (
              <span className="badge badge-gold">
                <Star size={11} fill="#D69E14" color="#B88408" />
                {seriesFavoritesCount} {seriesFavoritesCount === 1 ? 'favorito' : 'favoritos'}
              </span>
            )}
            {selectedSeries.streaming_providers.length > 0 && (
              <span className="badge badge-soft">
                <Tv size={11} />
                {selectedSeries.streaming_providers.join(', ')}
              </span>
            )}
          </div>

          <div className="divider" />

          {/* Filtros opcionais */}
          <div className="marathon-section" style={{ gap: 10 }}>
            <div className="marathon-section-header">
              <span
                className="field-label"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <SlidersHorizontal size={13} color="var(--primary)" />
                Filtros opcionais
              </span>
              <span className="marathon-mini-meta">
                {eligibleEpisodes.length}{' '}
                {eligibleEpisodes.length === 1 ? 'ep disponível' : 'eps disponíveis'}
              </span>
            </div>

            {/* Filtro de temporada */}
            <div className="field">
              <label htmlFor="series-draw-season-select" className="field-label">
                Temporada
              </label>
              <select
                id="series-draw-season-select"
                className="select"
                value={selectedSeason === 'all' ? 'all' : String(selectedSeason)}
                onChange={(e) => {
                  const val = e.target.value;
                  onSelectSeason(val === 'all' ? 'all' : Number(val));
                }}
              >
                <option value="all">
                  Qualquer temporada ({selectedSeries.episodes.length} episódios)
                </option>
                {seasonOptions.map((opt) => (
                  <option key={opt.seasonNumber} value={String(opt.seasonNumber)}>
                    Temporada {opt.seasonNumber} ({opt.count}{' '}
                    {opt.count === 1 ? 'episódio' : 'episódios'})
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro de episódios */}
            <div className="field">
              <span className="field-label">Episódios</span>
              <div className="chip-list" role="group" aria-label="Filtros opcionais de episódios">
                <button
                  id="series-filter-any"
                  type="button"
                  className={`chip ${anyEpisodeAvailableActive ? 'selected' : 'chip-outline'}`}
                  onClick={onResetEpisodeFilters}
                >
                  Qualquer episódio disponível
                </button>

                <button
                  id="series-filter-exclude-watched"
                  type="button"
                  className={`chip ${excludeWatched ? 'selected' : 'chip-outline'}`}
                  onClick={onToggleExcludeWatched}
                  aria-pressed={excludeWatched}
                >
                  <EyeOff size={13} />
                  Excluir já assistidos
                  {seriesWatchedCount > 0 ? ` (${seriesWatchedCount})` : ''}
                </button>

                <button
                  id="series-filter-favorites"
                  type="button"
                  className={`chip ${onlyFavorites ? 'selected' : 'chip-outline'}`}
                  disabled={seriesFavoritesCount === 0 && !onlyFavorites}
                  onClick={onToggleOnlyFavorites}
                  aria-pressed={onlyFavorites}
                  title={
                    seriesFavoritesCount === 0
                      ? 'Esta série ainda não possui episódios marcados como favoritos ★'
                      : 'Sortear apenas episódios marcados com estrela ★'
                  }
                >
                  <Star size={13} />
                  Somente favoritos ★
                  {seriesFavoritesCount > 0 ? ` (${seriesFavoritesCount})` : ' (0)'}
                </button>
              </div>
              <p className="marathon-hint-text">
                Sorteio livre: não exige ordem nem acompanhar temporadas anteriores.
              </p>
            </div>
          </div>
        </div>
      )}

      {notice && <div className="alert alert-warn">{notice}</div>}

      <button
        id="btn-draw-series-episode"
        type="button"
        className="btn btn-primary btn-primary-lg"
        disabled={!selectedSeries}
        onClick={onDraw}
      >
        <Shuffle size={19} />
        Sortear episódio
      </button>
    </div>
  );
}
