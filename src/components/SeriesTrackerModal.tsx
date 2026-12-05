import { useMemo, useState } from 'react';
import {
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  RotateCcw,
  Globe,
  Star,
  Calendar,
  AlertTriangle,
  Play,
} from 'lucide-react';
import {
  findUniversesForSeries,
  getUniverseRawDataset,
  resolveCanonicalShowKey,
} from '../data/universesRegistry';
import { isPlaceholderTitle } from '../utils/marathonEngine';
import { computeSeriesProgress, formatAirDateBR } from '../utils/universeEngine';
import type { RawUniverseEpisodeTuple, Series, UserTrackingState } from '../types';

interface SeriesTrackerModalProps {
  series: Series;
  trackingState: UserTrackingState;
  onToggleTrackingEnabled: (seriesId: string, enabled: boolean) => void;
  onToggleEpisodeWatched: (canonicalKey: string, label: string) => void;
  onSetSeasonWatched: (canonicalKeys: string[], watched: boolean, seasonLabel: string) => void;
  onResetSeries: (series: Series) => void;
  onOpenUniverse?: (universeId: string) => void;
  onClose: () => void;
}

export function SeriesTrackerModal({
  series,
  trackingState,
  onToggleTrackingEnabled,
  onToggleEpisodeWatched,
  onSetSeasonWatched,
  onResetSeries,
  onOpenUniverse,
  onClose,
}: SeriesTrackerModalProps) {
  const isTracked = trackingState.trackedSeriesIds.includes(series.id);
  const progress = useMemo(
    () => computeSeriesProgress(series, trackingState.watchedCanonical),
    [series, trackingState.watchedCanonical]
  );

  const memberUniverses = useMemo(() => findUniversesForSeries(series), [series]);
  const primaryUniverseId = memberUniverses[0]?.id;
  const canonicalSlug = useMemo(() => resolveCanonicalShowKey(series), [series]);

  // Se a série pertence a um universo verificado, lê imediatamente títulos oficiais e datas de exibição
  const verifiedMetaMap = useMemo(() => {
    const map = new Map<string, RawUniverseEpisodeTuple>();
    if (!primaryUniverseId || canonicalSlug.startsWith('series:')) return map;
    const ds = getUniverseRawDataset(primaryUniverseId);
    const list = ds?.shows[canonicalSlug] || [];
    for (const tuple of list) {
      map.set(`${tuple[0]}-${tuple[1]}`, tuple);
    }
    return map;
  }, [primaryUniverseId, canonicalSlug]);

  const [expandedSeasons, setExpandedSeasons] = useState<Set<number>>(() => {
    const initialSeason =
      progress.nextPending?.seasonNumber || progress.seasons[0]?.seasonNumber || 1;
    return new Set([initialSeason]);
  });

  const [confirmReset, setConfirmReset] = useState(false);

  function toggleSeasonExpand(seasonNumber: number) {
    setExpandedSeasons((prev) => {
      const next = new Set(prev);
      if (next.has(seasonNumber)) {
        next.delete(seasonNumber);
      } else {
        next.add(seasonNumber);
      }
      return next;
    });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet modal-sheet-tall"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Acompanhamento de ${series.name}`}
      >
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <span className="series-draw-selected-eyebrow">Acompanhamento individual</span>
            <h3 className="modal-title" style={{ marginTop: 2 }}>
              {series.name}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Chavinha opcional: ativar ou desativar acompanhamento */}
          <div className="tracker-toggle-banner">
            <button
              id="btn-toggle-series-tracking"
              type="button"
              role="switch"
              aria-checked={isTracked}
              className="marathon-switch-row"
              onClick={() => onToggleTrackingEnabled(series.id, !isTracked)}
            >
              <div style={{ textAlign: 'left' }}>
                <div className="marathon-filter-title">
                  {isTracked ? 'Acompanhamento ativado' : 'Ativar acompanhamento de episódios'}
                </div>
                <div className="marathon-filter-sub">
                  {isTracked
                    ? 'Exibida em "Minhas séries acompanhadas" e "Continuar assistindo".'
                    : 'Opcional — ative para acompanhar progresso e continuar de onde parou.'}
                </div>
              </div>
              <span className={`switch-track ${isTracked ? 'checked' : ''}`}>
                <span className="switch-thumb" />
              </span>
            </button>
          </div>

          {/* Vínculo com universo compartilhado, quando aplicável */}
          {memberUniverses.length > 0 && (
            <div className="tracker-universe-strip">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                <Globe size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--badge-text)', fontWeight: 600 }}>
                  Parte de <strong>{memberUniverses[0].name}</strong> · progresso unificado
                </span>
              </div>
              {onOpenUniverse && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => {
                    onClose();
                    onOpenUniverse(memberUniverses[0].id);
                  }}
                >
                  Abrir universo
                </button>
              )}
            </div>
          )}

          {/* Resumo de progresso total da série */}
          <div className="tracker-summary-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                Progresso total da série
              </strong>
              <strong style={{ fontSize: '1.05rem', color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
                {progress.percent}%
              </strong>
            </div>

            <div className="progress-track" style={{ height: 9 }}>
              <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
            </div>

            <div className="marathon-stats-grid">
              <div className="marathon-stat-tile">
                <span className="marathon-stat-label">Assistidos</span>
                <strong className="marathon-stat-value">{progress.watchedCount}</strong>
              </div>
              <div className="marathon-stat-tile">
                <span className="marathon-stat-label">Pendentes</span>
                <strong className="marathon-stat-value">{progress.pendingCount}</strong>
              </div>
              <div className="marathon-stat-tile">
                <span className="marathon-stat-label">Total</span>
                <strong className="marathon-stat-value">{progress.totalEpisodes}</strong>
              </div>
            </div>

            {/* Último episódio assistido & Próximo pendente */}
            <div className="tracker-highlights">
              <div className="tracker-highlight-row">
                <span className="tracker-highlight-label">Último assistido:</span>
                <span className="tracker-highlight-value">
                  {progress.lastWatched ? (
                    <>
                      <strong>
                        T{String(progress.lastWatched.seasonNumber).padStart(2, '0')}E
                        {String(progress.lastWatched.episodeNumber).padStart(2, '0')}
                      </strong>{' '}
                      —{' '}
                      {!isPlaceholderTitle(progress.lastWatched.title, '')
                        ? progress.lastWatched.title
                        : verifiedMetaMap.get(
                            `${progress.lastWatched.seasonNumber}-${progress.lastWatched.episodeNumber}`
                          )?.[2] || progress.lastWatched.title}
                    </>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>Nenhum episódio assistido ainda</span>
                  )}
                </span>
              </div>

              {progress.nextPending && (
                <div className="tracker-next-box">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <span className="tracker-highlight-label" style={{ display: 'block' }}>
                      Próximo pendente
                    </span>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      T{String(progress.nextPending.seasonNumber).padStart(2, '0')}E
                      {String(progress.nextPending.episodeNumber).padStart(2, '0')} —{' '}
                      {!isPlaceholderTitle(progress.nextPending.title, '')
                        ? progress.nextPending.title
                        : verifiedMetaMap.get(
                            `${progress.nextPending.seasonNumber}-${progress.nextPending.episodeNumber}`
                          )?.[2] || progress.nextPending.title}
                    </span>
                  </div>
                  <button
                    id="btn-series-mark-next"
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const next = progress.nextPending!;
                      const code = `T${String(next.seasonNumber).padStart(2, '0')}E${String(
                        next.episodeNumber
                      ).padStart(2, '0')}`;
                      if (!isTracked) {
                        onToggleTrackingEnabled(series.id, true);
                      }
                      onToggleEpisodeWatched(next.canonicalKey, `${series.name} ${code}`);
                    }}
                  >
                    <Play size={13} />
                    Marcar assistido
                  </button>
                </div>
              )}
            </div>

            {/* Reiniciar série com confirmação explícita */}
            {progress.watchedCount > 0 && (
              <div style={{ paddingTop: 4 }}>
                {confirmReset ? (
                  <div className="reset-confirm-box">
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <AlertTriangle size={17} color="var(--danger-text)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                        <strong>Recomeçar &ldquo;{series.name}&rdquo;?</strong>
                        <p style={{ marginTop: 3 }}>
                          Isso vai desmarcar{' '}
                          <strong>
                            {progress.watchedCount}{' '}
                            {progress.watchedCount === 1 ? 'episódio assistido' : 'episódios assistidos'}
                          </strong>{' '}
                          desta série.
                          {memberUniverses.length > 0 && (
                            <>
                              {' '}
                              Como o progresso é unificado, essas marcações também serão zeradas em{' '}
                              <strong>{memberUniverses.map((u) => u.shortName).join(', ')}</strong>.
                              Outras séries não serão afetadas.
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setConfirmReset(false)}
                      >
                        Cancelar
                      </button>
                      <button
                        id="btn-confirm-reset-series"
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => {
                          onResetSeries(series);
                          setConfirmReset(false);
                        }}
                      >
                        Sim, recomeçar série
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    id="btn-reset-series"
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: '0.78rem', color: 'var(--danger-text)', paddingLeft: 4 }}
                    onClick={() => setConfirmReset(true)}
                  >
                    <RotateCcw size={13} />
                    Recomeçar maratona desta série
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Temporadas expansíveis */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <span className="field-label">
              Temporadas ({progress.seasons.length})
            </span>

            {progress.seasons.map((season) => {
              const isOpen = expandedSeasons.has(season.seasonNumber);
              const allWatched = season.total > 0 && season.watched === season.total;

              return (
                <div key={season.seasonNumber} className="season-accordion">
                  <button
                    id={`tracker-season-btn-${season.seasonNumber}`}
                    type="button"
                    className="season-accordion-header"
                    onClick={() => toggleSeasonExpand(season.seasonNumber)}
                    aria-expanded={isOpen}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                          {season.name}
                        </strong>
                        <span className={`badge ${allWatched ? 'badge-success' : 'badge-soft'}`} style={{ fontSize: '0.7rem' }}>
                          {season.percent}%
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {season.watched} de {season.total} assistidos · {season.pending}{' '}
                        {season.pending === 1 ? 'pendente' : 'pendentes'}
                      </div>
                      <div className="progress-track" style={{ height: 5, marginTop: 6 }}>
                        <div className="progress-fill" style={{ width: `${season.percent}%` }} />
                      </div>
                    </div>

                    <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="season-accordion-body">
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: 28, padding: '4px 10px', fontSize: '0.74rem' }}
                          onClick={() => {
                            if (!isTracked && !allWatched) {
                              onToggleTrackingEnabled(series.id, true);
                            }
                            onSetSeasonWatched(
                              season.episodes.map((e) => e.canonicalKey),
                              !allWatched,
                              `${series.name} · ${season.name}`
                            );
                          }}
                        >
                          {allWatched ? 'Desmarcar temporada' : 'Marcar temporada completa'}
                        </button>
                      </div>

                      <div className="tracker-episode-list">
                        {season.episodes.map(({ episode, canonicalKey, isWatched }) => {
                          const verified = verifiedMetaMap.get(
                            `${episode.season_number}-${episode.episode_number}`
                          );
                          const displayTitle = !isPlaceholderTitle(episode.title, '')
                            ? episode.title
                            : verified?.[2] || episode.title;
                          const displayAirDate = episode.air_date || verified?.[3] || '';
                          const code = `T${String(episode.season_number).padStart(2, '0')}E${String(
                            episode.episode_number
                          ).padStart(2, '0')}`;

                          return (
                            <button
                              key={canonicalKey}
                              id={`tracker-ep-${episode.season_number}-${episode.episode_number}`}
                              type="button"
                              className={`tracker-ep-row ${isWatched ? 'watched' : ''}`}
                              onClick={() => {
                                if (!isTracked && !isWatched) {
                                  onToggleTrackingEnabled(series.id, true);
                                }
                                onToggleEpisodeWatched(canonicalKey, `${series.name} ${code}`);
                              }}
                              aria-pressed={isWatched}
                            >
                              <span className={`track-check-icon ${isWatched ? 'checked' : ''}`}>
                                {isWatched ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                              </span>
                              <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                                <div className="tracker-ep-title">
                                  <span className="marathon-item-code">
                                    E{String(episode.episode_number).padStart(2, '0')}
                                  </span>
                                  <span>{displayTitle}</span>
                                  {episode.is_supreme_comfort && (
                                    <Star size={12} fill="#D69E14" color="#B88408" />
                                  )}
                                </div>
                                {displayAirDate && (
                                  <div className="tracker-ep-date">
                                    <Calendar size={10} />
                                    {formatAirDateBR(displayAirDate)}
                                  </div>
                                )}
                              </div>
                              <span
                                className={`badge ${isWatched ? 'badge-success' : 'badge-soft'}`}
                                style={{ fontSize: '0.68rem', padding: '2px 7px', flexShrink: 0 }}
                              >
                                {isWatched ? 'Assistido' : 'Pendente'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
