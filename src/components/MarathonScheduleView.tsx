import { useMemo, useState } from 'react';
import {
  Play,
  RotateCw,
  RefreshCw,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  Clock,
  Tv,
  Sparkles,
  Star,
  StickyNote,
  AlertTriangle,
  PartyPopper,
  Info,
  Pause,
} from 'lucide-react';
import { makeEpisodeWatchKey } from '../services/marathonStorage';
import { formatDurationMinutes } from '../utils/marathonEngine';
import type { Episode, MarathonSession, Series } from '../types';

interface MarathonScheduleViewProps {
  session: MarathonSession;
  seriesList: Series[];
  watchedKeys: Set<string>;
  unsyncedActiveSeriesCount: number;
  swapNotice: string;
  onRerollMarathon: () => void;
  onStartMarathon: () => void;
  onPauseMarathon: () => void;
  onToggleWatched: (episodeKey: string, label: string) => void;
  onSwapItem: (index: number) => void;
  onRemoveItem: (index: number) => void;
  onMoveItem: (index: number, direction: 'up' | 'down') => void;
  onQuickUpdateEpisode: (
    seriesId: string,
    seasonNumber: number,
    episodeNumber: number,
    patch: Partial<Pick<Episode, 'is_supreme_comfort' | 'personal_note'>>
  ) => Promise<void>;
}

export function MarathonScheduleView({
  session,
  seriesList,
  watchedKeys,
  unsyncedActiveSeriesCount,
  swapNotice,
  onRerollMarathon,
  onStartMarathon,
  onPauseMarathon,
  onToggleWatched,
  onSwapItem,
  onRemoveItem,
  onMoveItem,
  onQuickUpdateEpisode,
}: MarathonScheduleViewProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const seriesById = useMemo(() => {
    const map = new Map<string, Series>();
    seriesList.forEach((s) => map.set(s.id, s));
    return map;
  }, [seriesList]);

  const totalEpisodes = session.items.length;
  const distinctSeriesCount = useMemo(
    () => new Set(session.items.map((item) => item.seriesId)).size,
    [session.items]
  );
  const totalMinutes = useMemo(
    () => session.items.reduce((sum, item) => sum + item.runtimeMinutes, 0),
    [session.items]
  );

  const watchedInSessionCount = useMemo(() => {
    return session.items.reduce((acc, item) => {
      const key = makeEpisodeWatchKey(item.seriesId, item.seasonNumber, item.episodeNumber);
      return acc + (watchedKeys.has(key) ? 1 : 0);
    }, 0);
  }, [session.items, watchedKeys]);

  const firstUnwatchedIndex = useMemo(() => {
    return session.items.findIndex((item) => {
      const key = makeEpisodeWatchKey(item.seriesId, item.seasonNumber, item.episodeNumber);
      return !watchedKeys.has(key);
    });
  }, [session.items, watchedKeys]);

  const progressPct =
    totalEpisodes > 0 ? Math.round((watchedInSessionCount / totalEpisodes) * 100) : 0;
  const isCompleted = session.started && totalEpisodes > 0 && watchedInSessionCount === totalEpisodes;

  const allExpanded =
    session.items.length > 0 && session.items.every((item) => expandedIds.has(item.itemId));

  function toggleExpandOne(itemId: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  }

  function handleToggleExpandAll() {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(session.items.map((item) => item.itemId)));
    }
  }

  return (
    <section
      key={session.id}
      className="result-card marathon-result-card"
      aria-label="Programação da Maratona"
    >
      {/* Cabeçalho */}
      <div className="result-eyebrow">
        <span className="result-episode-code">Modo 5 · Maratona</span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-festive">
            <Sparkles size={12} />
            {session.themeLabel}
          </span>
          {session.started && (
            <span className={`badge ${isCompleted ? 'badge-success' : ''}`}>
              {isCompleted ? 'Maratona concluída!' : 'Em andamento'}
            </span>
          )}
        </div>
      </div>

      <div>
        <h2 className="result-series-name" style={{ fontSize: '1.24rem' }}>
          Sua Programação Temática
        </h2>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 3 }}>
          Meta desejada: {formatDurationMinutes(session.targetMinutes)} ·{' '}
          {session.totalAvailableMatches}{' '}
          {session.totalAvailableMatches === 1 ? 'opção encontrada' : 'opções encontradas'} em{' '}
          {session.totalAvailableSeries}{' '}
          {session.totalAvailableSeries === 1 ? 'série ativa' : 'séries ativas'}
        </p>
      </div>

      {/* Resumo quantitativo (Séries, Episódios, Duração total) */}
      <div className="marathon-stats-grid">
        <div className="marathon-stat-tile">
          <span className="marathon-stat-label">Séries</span>
          <strong className="marathon-stat-value">{distinctSeriesCount}</strong>
        </div>
        <div className="marathon-stat-tile">
          <span className="marathon-stat-label">Episódios</span>
          <strong className="marathon-stat-value">{totalEpisodes}</strong>
        </div>
        <div className="marathon-stat-tile">
          <span className="marathon-stat-label">Duração total</span>
          <strong className="marathon-stat-value">{formatDurationMinutes(totalMinutes)}</strong>
        </div>
      </div>

      {/* Aviso transparente caso não haja episódios suficientes para o tema */}
      {session.insufficientWarning && (
        <div className="alert alert-warn" role="status">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{session.insufficientWarning}</span>
        </div>
      )}

      {session.insufficientWarning && unsyncedActiveSeriesCount > 0 && (
        <div className="alert alert-info">
          <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Dica: {unsyncedActiveSeriesCount}{' '}
            {unsyncedActiveSeriesCount === 1
              ? 'série ativa ainda não foi sincronizada'
              : 'séries ativas ainda não foram sincronizadas'}{' '}
            com o TMDB. Sincronize nas Configurações para liberar todas as sinopses oficiais.
          </span>
        </div>
      )}

      {/* Barra de progresso quando a maratona é iniciada */}
      {session.started && totalEpisodes > 0 && (
        <div className="marathon-progress-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--badge-text)' }}>
              {isCompleted ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--success-text)' }}>
                  <PartyPopper size={15} />
                  Parabéns! Você concluiu todos os episódios desta maratona!
                </span>
              ) : (
                `Progresso: ${watchedInSessionCount} de ${totalEpisodes} assistidos`
              )}
            </span>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)' }}>
              {progressPct}%
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {/* Controles principais da maratona */}
      <div className="marathon-actions-bar">
        {!session.started ? (
          <button
            id="btn-start-marathon"
            type="button"
            className="btn btn-primary"
            disabled={totalEpisodes === 0}
            onClick={onStartMarathon}
            style={{ flex: 1 }}
          >
            <Play size={16} />
            Iniciar Maratona
          </button>
        ) : (
          <button
            id="btn-pause-marathon"
            type="button"
            className="btn btn-secondary"
            onClick={onPauseMarathon}
            style={{ flex: 1 }}
          >
            <Pause size={16} />
            {isCompleted ? 'Encerrar sessão' : 'Pausar sessão'}
          </button>
        )}

        <button
          id="btn-reroll-marathon"
          type="button"
          className="btn btn-outline"
          onClick={onRerollMarathon}
          style={{ flex: 1 }}
        >
          <RotateCw size={15} />
          Sortear outra
        </button>
      </div>

      {swapNotice && <div className="alert alert-info">{swapNotice}</div>}

      {/* Sub-barra da lista */}
      {totalEpisodes > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Sequência da maratona
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ minHeight: 28, padding: '4px 8px', fontSize: '0.76rem' }}
            onClick={handleToggleExpandAll}
          >
            {allExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {allExpanded ? 'Ocultar sinopses' : 'Ver todas sinopses'}
          </button>
        </div>
      )}

      {/* Lista de episódios */}
      {totalEpisodes === 0 ? (
        <div className="empty-state" style={{ padding: '22px 14px' }}>
          <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
            Todos os episódios foram removidos desta programação
          </strong>
          <p style={{ fontSize: '0.82rem' }}>
            Clique em &ldquo;Sortear outra&rdquo; para gerar uma nova sequência temática.
          </p>
        </div>
      ) : (
        <div className="marathon-list">
          {session.items.map((item, idx) => {
            const watchKey = makeEpisodeWatchKey(
              item.seriesId,
              item.seasonNumber,
              item.episodeNumber
            );
            const isWatched = watchedKeys.has(watchKey);
            const isNextUp = session.started && idx === firstUnwatchedIndex;
            const isExpanded = expandedIds.has(item.itemId);

            // Sincroniza dados vivos do catálogo (streamings, estrela ★, anotação pessoal)
            const liveSeries = seriesById.get(item.seriesId);
            const liveEpisode = liveSeries?.episodes.find(
              (ep) =>
                ep.season_number === item.seasonNumber &&
                ep.episode_number === item.episodeNumber
            );
            const providers = liveSeries ? liveSeries.streaming_providers : item.streamingProviders;
            const isSupreme = liveEpisode ? liveEpisode.is_supreme_comfort : item.isSupremeComfort;
            const personalNote = liveEpisode ? liveEpisode.personal_note : item.personalNote;

            const epCode = `T${String(item.seasonNumber).padStart(2, '0')}E${String(
              item.episodeNumber
            ).padStart(2, '0')}`;

            return (
              <article
                key={item.itemId}
                className={`marathon-item-card ${isWatched ? 'watched' : ''} ${
                  isNextUp ? 'next-up' : ''
                }`}
              >
                <div className="marathon-item-top">
                  <div className="marathon-item-index-col">
                    <span className={`marathon-order-badge ${isWatched ? 'done' : ''}`}>
                      {isWatched ? <CheckCircle2 size={15} /> : idx + 1}
                    </span>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="marathon-item-header-line">
                      <span className="marathon-item-series">{item.seriesName}</span>
                      {isNextUp && <span className="badge">Próximo</span>}
                    </div>

                    <div className="marathon-item-ep-title">
                      <span className="marathon-item-code">{epCode}</span>
                      <span>{item.episodeTitle}</span>
                    </div>

                    <div className="marathon-item-meta">
                      <span className="badge badge-soft">
                        Temporada {item.seasonNumber} · Episódio {item.episodeNumber}
                      </span>
                      <span className="badge badge-soft">
                        <Clock size={11} />~{item.runtimeMinutes} min
                      </span>
                    </div>
                  </div>
                </div>

                {/* Motivo / temática real pela qual foi selecionado */}
                <div className="marathon-reason-row">
                  <Sparkles size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span>{item.matchReason}</span>
                </div>

                {/* Plataformas de streaming no Brasil (quando cadastradas) */}
                {providers.length > 0 && (
                  <div className="marathon-providers-row">
                    <span className="marathon-providers-label">
                      <Tv size={12} />
                      BR:
                    </span>
                    <div className="chip-list" style={{ gap: 5 }}>
                      {providers.map((provider) => (
                        <span
                          key={provider}
                          className="badge"
                          style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                        >
                          {provider}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Detalhes e sinopse expansíveis */}
                <div>
                  <button
                    type="button"
                    className="synopsis-toggle"
                    style={{ fontSize: '0.8rem' }}
                    onClick={() => toggleExpandOne(item.itemId)}
                  >
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    {isExpanded ? 'Ocultar detalhes e sinopse' : 'Ver detalhes e sinopse'}
                  </button>

                  {isExpanded && (
                    <div className="marathon-details-panel">
                      <p className="synopsis-body" style={{ fontSize: '0.84rem' }}>
                        {item.synopsis}
                      </p>

                      {personalNote && (
                        <div className="result-note-box" style={{ padding: '8px 11px', fontSize: '0.82rem' }}>
                          <StickyNote size={14} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{personalNote}</span>
                        </div>
                      )}

                      {liveSeries && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                          <button
                            type="button"
                            className={`star-btn ${isSupreme ? 'active' : ''}`}
                            onClick={() =>
                              onQuickUpdateEpisode(
                                item.seriesId,
                                item.seasonNumber,
                                item.episodeNumber,
                                { is_supreme_comfort: !isSupreme }
                              )
                            }
                          >
                            <Star
                              size={12}
                              fill={isSupreme ? '#D69E14' : 'none'}
                              color={isSupreme ? '#B88408' : 'currentColor'}
                            />
                            {isSupreme ? 'Conforto Supremo' : 'Estrelar favorito'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Controles individuais do episódio */}
                <div className="marathon-item-controls">
                  <button
                    type="button"
                    className={`marathon-watch-btn ${isWatched ? 'checked' : ''}`}
                    onClick={() =>
                      onToggleWatched(watchKey, `${item.seriesName} ${epCode}`)
                    }
                    aria-pressed={isWatched}
                  >
                    {isWatched ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                    <span>{isWatched ? 'Assistido' : 'Marcar assistido'}</span>
                  </button>

                  <div className="marathon-item-right-actions">
                    <button
                      type="button"
                      className="marathon-ctrl-btn"
                      onClick={() => onMoveItem(idx, 'up')}
                      disabled={idx === 0}
                      title="Mover episódio para cima"
                      aria-label={`Subir ${item.seriesName} ${epCode}`}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="marathon-ctrl-btn"
                      onClick={() => onMoveItem(idx, 'down')}
                      disabled={idx === session.items.length - 1}
                      title="Mover episódio para baixo"
                      aria-label={`Descer ${item.seriesName} ${epCode}`}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="marathon-ctrl-btn marathon-ctrl-text"
                      onClick={() => onSwapItem(idx)}
                      title="Trocar apenas este episódio"
                      aria-label={`Trocar episódio ${item.seriesName} ${epCode}`}
                    >
                      <RefreshCw size={13} />
                      <span>Trocar</span>
                    </button>
                    <button
                      type="button"
                      className="marathon-ctrl-btn danger"
                      onClick={() => onRemoveItem(idx)}
                      title="Remover episódio da maratona"
                      aria-label={`Remover ${item.seriesName} ${epCode}`}
                    >
                      <Trash2 size={14} />
                    </button>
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
