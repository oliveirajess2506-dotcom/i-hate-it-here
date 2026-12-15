import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Copy,
  Pencil,
  Trash2,
  Star,
  Sparkles,
  Clock,
  Tv,
  PauseCircle,
  ListChecks,
} from 'lucide-react';
import { resolveCanonicalShowKey } from '../data/universesRegistry';
import { matchesRetroAliasSearch } from '../data/retroTvRegistry';
import { countWatchedForShowKey } from '../services/trackingStorage';
import type { Series, UserTrackingState } from '../types';

interface CatalogViewProps {
  seriesList: Series[];
  trackingState?: UserTrackingState;
  onToggleActive: (seriesId: string, nextActive: boolean) => Promise<void>;
  onEditSeries: (series: Series) => void;
  onOpenSeriesTracker?: (series: Series) => void;
  onDeleteSeries: (series: Series) => Promise<void>;
  onOpenAddSeries: () => void;
  onOpenCopyFromProfile: () => void;
}

export function CatalogView({
  seriesList,
  trackingState,
  onToggleActive,
  onEditSeries,
  onOpenSeriesTracker,
  onDeleteSeries,
  onOpenAddSeries,
  onOpenCopyFromProfile,
}: CatalogViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedAndFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...seriesList]
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .filter((s) => {
        if (statusFilter === 'active' && !s.is_active) return false;
        if (statusFilter === 'paused' && s.is_active) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          (s.original_name || '').toLowerCase().includes(q) ||
          matchesRetroAliasSearch(s, q) ||
          s.streaming_providers.some((p) => p.toLowerCase().includes(q)) ||
          s.genres.some((g) => g.toLowerCase().includes(q))
        );
      });
  }, [seriesList, search, statusFilter]);

  const activeCount = seriesList.filter((s) => s.is_active).length;
  const pausedCount = seriesList.length - activeCount;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-label="Catálogo de Séries">
      <div className="catalog-toolbar">
        <div className="catalog-actions-row">
          <button
            id="btn-add-series"
            type="button"
            className="btn btn-primary"
            onClick={onOpenAddSeries}
          >
            <Plus size={17} />
            Adicionar Série
          </button>
          <button
            id="btn-copy-from-profile"
            type="button"
            className="btn btn-secondary"
            onClick={onOpenCopyFromProfile}
          >
            <Copy size={16} />
            Copiar de perfil
          </button>
        </div>

        <div className="search-box">
          <Search size={17} className="search-box-icon" />
          <input
            id="catalog-search-input"
            className="input"
            placeholder="Buscar série, gênero ou streaming (A–Z)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills-row">
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`chip ${statusFilter === 'all' ? 'selected' : 'chip-outline'}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setStatusFilter('all')}
            >
              Todas ({seriesList.length})
            </button>
            <button
              type="button"
              className={`chip ${statusFilter === 'active' ? 'selected' : 'chip-outline'}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setStatusFilter('active')}
            >
              Ativas ({activeCount})
            </button>
            <button
              type="button"
              className={`chip ${statusFilter === 'paused' ? 'selected' : 'chip-outline'}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setStatusFilter('paused')}
            >
              Pausadas ({pausedCount})
            </button>
          </div>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Ordem alfabética A–Z
          </span>
        </div>
      </div>

      {sortedAndFiltered.length === 0 ? (
        <div className="empty-state">
          <Tv size={30} color="var(--primary)" />
          <strong style={{ color: 'var(--text-primary)' }}>
            {seriesList.length === 0
              ? 'Seu catálogo ainda está vazio'
              : 'Nenhuma série encontrada nesta busca'}
          </strong>
          <p style={{ fontSize: '0.84rem', maxWidth: 320 }}>
            {seriesList.length === 0
              ? 'Adicione suas séries favoritas pelo TMDB, cadastro manual ou copie direto de outro perfil!'
              : 'Tente outro termo ou altere o filtro de status acima.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {sortedAndFiltered.map((series) => {
            const supremeCount = series.episodes.filter((e) => e.is_supreme_comfort).length;
            const festiveCount = series.episodes.filter((e) => e.festive_tags.length > 0).length;
            const isTracked = Boolean(trackingState?.trackedSeriesIds.includes(series.id));
            const watchedCount = trackingState
              ? countWatchedForShowKey(trackingState, resolveCanonicalShowKey(series))
              : 0;
            const watchedPct =
              series.episodes.length > 0
                ? Math.round((watchedCount / series.episodes.length) * 100)
                : 0;

            return (
              <article
                key={series.id}
                className={`series-card ${series.is_active ? '' : 'paused'}`}
              >
                <div className="series-card-top">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="series-card-title">{series.name}</h3>
                    <div className="series-meta-row">
                      <span className="badge badge-soft">
                        <Clock size={12} />~{series.duration_category} min
                      </span>
                      <span className="badge badge-soft">
                        {series.total_seasons}{' '}
                        {series.total_seasons === 1 ? 'temporada' : 'temporadas'} ·{' '}
                        {series.episodes.length} eps
                      </span>
                      {(isTracked || watchedCount > 0) && (
                        <span className="badge badge-success">
                          <ListChecks size={11} />
                          {watchedCount}/{series.episodes.length} ({watchedPct}%)
                        </span>
                      )}
                      {supremeCount > 0 && (
                        <span className="badge badge-gold">
                          <Star size={11} fill="#D69E14" color="#B88408" />
                          {supremeCount}
                        </span>
                      )}
                      {festiveCount > 0 && (
                        <span className="badge badge-festive">
                          <Sparkles size={11} />
                          {festiveCount} {festiveCount === 1 ? 'festivo' : 'festivos'}
                        </span>
                      )}
                      {!series.is_active && (
                        <span className="badge badge-muted">
                          <PauseCircle size={12} />
                          Pausada
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Chavinha Ativa no sorteio */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={series.is_active}
                    aria-label={`Ativa no sorteio: ${series.name}`}
                    className="switch-wrap"
                    onClick={() => onToggleActive(series.id, !series.is_active)}
                    title={
                      series.is_active
                        ? 'Ativa no sorteio (clique para pausar)'
                        : 'Pausada no sorteio (clique para ativar)'
                    }
                  >
                    <span className={`switch-track ${series.is_active ? 'checked' : ''}`}>
                      <span className="switch-thumb" />
                    </span>
                  </button>
                </div>

                {/* Plataformas de streaming no Brasil */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  {series.streaming_providers.length > 0 ? (
                    series.streaming_providers.map((provider) => (
                      <span key={provider} className="badge">
                        {provider}
                      </span>
                    ))
                  ) : (
                    <span className="streaming-missing">Onde assistir não encontrado</span>
                  )}
                </div>

                <div className="series-card-footer">
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                    {series.is_active ? 'Ativa no sorteio' : 'Pausada no sorteio'}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {onOpenSeriesTracker && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onOpenSeriesTracker(series)}
                      >
                        <ListChecks size={14} />
                        {isTracked ? 'Episódios' : 'Acompanhar'}
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEditSeries(series)}
                    >
                      <Pencil size={14} />
                      Editar Série
                    </button>

                    {confirmDeleteId === series.id ? (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={async () => {
                            await onDeleteSeries(series);
                            setConfirmDeleteId(null);
                          }}
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 34, height: 34 }}
                        onClick={() => setConfirmDeleteId(series.id)}
                        title="Excluir série"
                        aria-label={`Excluir ${series.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
