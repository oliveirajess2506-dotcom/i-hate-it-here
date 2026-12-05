import { useMemo, useState } from 'react';
import {
  ListChecks,
  Play,
  Globe,
  CheckCircle2,
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Tv,
  Check,
} from 'lucide-react';
import {
  SHARED_UNIVERSES,
  getUniverseRawDataset,
} from '../data/universesRegistry';
import { countWatchedForUniverse } from '../services/trackingStorage';
import {
  buildUniverseSequence,
  computeSeriesProgress,
  computeUniverseProgress,
} from '../utils/universeEngine';
import type {
  Series,
  UniverseViewingMode,
  UserTrackingState,
} from '../types';

interface TrackingHubViewProps {
  seriesList: Series[];
  trackingState: UserTrackingState;
  onToggleSeriesTracking: (seriesId: string, enabled: boolean) => void;
  onOpenSeriesTracker: (series: Series) => void;
  onToggleEpisodeWatched: (canonicalKey: string, label: string) => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenAllUniverses: () => void;
}

const MODE_LABELS: Record<UniverseViewingMode, string> = {
  release: 'Lançamento',
  chronological: 'Cronológica',
  recommended: 'Recomendada',
};

export function TrackingHubView({
  seriesList,
  trackingState,
  onToggleSeriesTracking,
  onOpenSeriesTracker,
  onToggleEpisodeWatched,
  onOpenUniverse,
  onOpenAllUniverses,
}: TrackingHubViewProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const trackedIdSet = useMemo(
    () => new Set(trackingState.trackedSeriesIds),
    [trackingState.trackedSeriesIds]
  );

  // Séries com acompanhamento ativado
  const trackedSeriesWithProgress = useMemo(() => {
    return seriesList
      .filter((s) => trackedIdSet.has(s.id))
      .map((series) => ({
        series,
        progress: computeSeriesProgress(series, trackingState.watchedCanonical),
      }))
      .sort((a, b) => {
        // Prioriza séries com progresso recente / em andamento
        const aTs = a.progress.lastWatched?.watchedAt || '';
        const bTs = b.progress.lastWatched?.watchedAt || '';
        if (aTs !== bTs) return bTs.localeCompare(aTs);
        return a.series.name.localeCompare(b.series.name, 'pt-BR');
      });
  }, [seriesList, trackedIdSet, trackingState.watchedCanonical]);

  // Maratonas de universos em andamento
  const activeUniverseMarathons = useMemo(() => {
    return SHARED_UNIVERSES.filter(
      (u) => trackingState.universeMarathons[u.id]?.started
    ).map((u) => ({
      universe: u,
      marathon: trackingState.universeMarathons[u.id]!,
    }));
  }, [trackingState.universeMarathons]);

  const totalWatchedEpisodes = useMemo(
    () => Object.keys(trackingState.watchedCanonical).length,
    [trackingState.watchedCanonical]
  );

  const filteredPickerSeries = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return [...seriesList]
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          (s.original_name || '').toLowerCase().includes(q)
        );
      });
  }, [seriesList, pickerSearch]);

  const continueWatchingSeries = trackedSeriesWithProgress.filter(
    (item) => item.progress.nextPending !== null
  );

  return (
    <section
      style={{ display: 'flex', flexDirection: 'column', gap: 15 }}
      aria-label="Acompanhamento e Maratonas"
    >
      {/* Progresso Geral */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ListChecks size={19} color="var(--primary)" />
          <h2 style={{ fontSize: '1.05rem' }}>Meu Acompanhamento</h2>
        </div>

        <div className="marathon-stats-grid">
          <div className="marathon-stat-tile">
            <span className="marathon-stat-label">Séries</span>
            <strong className="marathon-stat-value">{trackedSeriesWithProgress.length}</strong>
          </div>
          <div className="marathon-stat-tile">
            <span className="marathon-stat-label">Assistidos</span>
            <strong className="marathon-stat-value">{totalWatchedEpisodes}</strong>
          </div>
          <div className="marathon-stat-tile">
            <span className="marathon-stat-label">Maratonas</span>
            <strong className="marathon-stat-value">{activeUniverseMarathons.length}</strong>
          </div>
        </div>
      </div>

      {/* Continuar Assistindo (Maratonas de Universos + Séries Individuais) */}
      {(activeUniverseMarathons.length > 0 || continueWatchingSeries.length > 0) && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h3 style={{ fontSize: '0.96rem' }}>Continuar assistindo</h3>
            <span className="badge badge-soft">Progresso salvo automaticamente</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {/* Maratonas de universos em andamento */}
            {activeUniverseMarathons.map(({ universe, marathon }) => {
              const ds = getUniverseRawDataset(universe.id);
              const seq = ds
                ? buildUniverseSequence(universe, ds, marathon.activeMode, seriesList)
                : [];
              const prog = ds
                ? computeUniverseProgress(seq, trackingState.watchedCanonical)
                : null;
              const fallbackWatched = countWatchedForUniverse(trackingState, universe).total;

              return (
                <div key={universe.id} className="continue-card universe-highlight">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge">
                      <Globe size={11} />
                      Maratona · {MODE_LABELS[marathon.activeMode]}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {prog ? `${prog.percent}%` : `${fallbackWatched} assistidos`}
                    </span>
                  </div>

                  <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                    {universe.name}
                  </strong>

                  {prog?.nextPendingEntry ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--badge-text)', fontWeight: 600 }}>
                      Próximo: {prog.nextPendingEntry.showName} · T
                      {String(prog.nextPendingEntry.season).padStart(2, '0')}E
                      {String(prog.nextPendingEntry.episode).padStart(2, '0')} —{' '}
                      {prog.nextPendingEntry.title}
                    </div>
                  ) : prog ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--success-text)', fontWeight: 600 }}>
                      Todos os episódios concluídos!
                    </div>
                  ) : null}

                  {prog && (
                    <div className="progress-track" style={{ height: 5 }}>
                      <div className="progress-fill" style={{ width: `${prog.percent}%` }} />
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => onOpenUniverse(universe.id)}
                  >
                    <Play size={13} />
                    Continuar maratona
                  </button>
                </div>
              );
            })}

            {/* Séries individuais com próximo episódio */}
            {continueWatchingSeries.slice(0, 5).map(({ series, progress }) => {
              const next = progress.nextPending!;
              const code = `T${String(next.seasonNumber).padStart(2, '0')}E${String(
                next.episodeNumber
              ).padStart(2, '0')}`;
              return (
                <div key={series.id} className="continue-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: '0.93rem', color: 'var(--text-primary)' }}>
                      {series.name}
                    </strong>
                    <span className="badge badge-soft" style={{ fontSize: '0.72rem' }}>
                      {progress.percent}%
                    </span>
                  </div>

                  <div style={{ fontSize: '0.81rem', color: 'var(--badge-text)', fontWeight: 600 }}>
                    Próximo: {code} — {next.title}
                  </div>

                  <div className="progress-track" style={{ height: 5 }}>
                    <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        onToggleEpisodeWatched(next.canonicalKey, `${series.name} ${code}`)
                      }
                    >
                      <CheckCircle2 size={13} />
                      Marcar {code}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onOpenSeriesTracker(series)}
                    >
                      Ver temporadas
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Minhas Séries Acompanhadas */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ fontSize: '0.98rem' }}>Minhas séries acompanhadas</h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Opcional — ative apenas nas séries em que você quer controlar episódios.
            </p>
          </div>
          <button
            id="btn-manage-tracked-series"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPickerOpen((o) => !o)}
          >
            <Plus size={14} />
            {pickerOpen ? 'Fechar lista' : 'Escolher séries'}
            {pickerOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Seletor rápido de séries do catálogo para ativar/desativar acompanhamento */}
        {pickerOpen && (
          <div className="tracker-picker-panel">
            <div className="search-box">
              <Search size={15} className="search-box-icon" />
              <input
                id="tracker-picker-search"
                type="text"
                className="input"
                style={{ padding: '8px 11px 8px 36px', fontSize: '0.84rem' }}
                placeholder="Buscar série da biblioteca..."
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
              />
            </div>

            <div className="series-draw-list" style={{ maxHeight: 210 }}>
              {filteredPickerSeries.map((s) => {
                const enabled = trackedIdSet.has(s.id);
                return (
                  <button
                    key={s.id}
                    id={`picker-track-${s.id}`}
                    type="button"
                    className={`series-draw-option ${enabled ? 'selected' : ''}`}
                    onClick={() => onToggleSeriesTracking(s.id, !enabled)}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="series-draw-option-name">{s.name}</div>
                      <div className="series-draw-option-meta">
                        <span>{s.total_seasons} temp.</span>
                        <span>·</span>
                        <span>{s.episodes.length} eps</span>
                      </div>
                    </div>
                    <span className={`series-draw-check ${enabled ? 'checked' : ''}`}>
                      {enabled && <Check size={14} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {trackedSeriesWithProgress.length === 0 ? (
          <div className="empty-state" style={{ padding: '22px 14px' }}>
            <Tv size={26} color="var(--primary)" />
            <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
              Nenhuma série com acompanhamento ativo
            </strong>
            <p style={{ fontSize: '0.81rem', maxWidth: 320 }}>
              Clique em &ldquo;Escolher séries&rdquo; acima ou ative o acompanhamento em qualquer série do
              seu Catálogo para acompanhar temporadas e episódios.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {trackedSeriesWithProgress.map(({ series, progress }) => (
              <article
                key={series.id}
                id={`tracked-series-card-${series.id}`}
                className="tracked-series-row"
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={{ fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                      {series.name}
                    </strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      {progress.watchedCount} de {progress.totalEpisodes} assistidos ·{' '}
                      {progress.pendingCount} pendentes
                    </div>
                    {progress.lastWatched && (
                      <div style={{ fontSize: '0.73rem', color: 'var(--badge-text)', fontWeight: 600, marginTop: 3 }}>
                        Último assistido: T{String(progress.lastWatched.seasonNumber).padStart(2, '0')}E
                        {String(progress.lastWatched.episodeNumber).padStart(2, '0')}
                      </div>
                    )}
                  </div>

                  <span
                    className={`badge ${progress.percent === 100 ? 'badge-success' : ''}`}
                    style={{ flexShrink: 0 }}
                  >
                    {progress.percent}%
                  </span>
                </div>

                <div className="progress-track" style={{ height: 6 }}>
                  <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    id={`btn-open-tracker-${series.id}`}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenSeriesTracker(series)}
                  >
                    Abrir temporadas e episódios
                    <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Atalho rápido para Universos Compartilhados */}
      <div className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Globe size={17} color="var(--primary)" />
            <h3 style={{ fontSize: '0.95rem' }}>Universos Compartilhados</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ fontSize: '0.78rem' }}
            onClick={onOpenAllUniverses}
          >
            Ver todos
            <ArrowRight size={13} />
          </button>
        </div>
        <div className="chip-list">
          {SHARED_UNIVERSES.map((u) => (
            <button
              key={u.id}
              type="button"
              className="chip"
              onClick={() => onOpenUniverse(u.id)}
            >
              <Globe size={12} />
              {u.shortName}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
