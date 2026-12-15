import { useMemo, useState } from 'react';
import {
  Tv,
  Shuffle,
  SkipForward,
  Check,
  CheckCircle2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  History,
  Clock,
  Sparkles,
  Radio,
  Trash2,
  AlertCircle,
  ListVideo,
  Play,
} from 'lucide-react';
import { RETRO_TV_SHOWS } from '../data/retroTvRegistry';
import {
  advanceRetroEpisode,
  buildRetroTvSchedule,
  changeRetroChannel,
  collectRetroCatalogPool,
  jumpToQueuedRetroEpisode,
  makeRetroEpisodeKey,
} from '../utils/retroTvEngine';
import {
  appendRetroTvHistoryEntry,
  clearRetroTvHistory,
  loadRetroTvHistory,
  loadRetroTvSession,
  removeRetroTvHistoryByCanonicalKey,
  saveRetroTvSession,
} from '../services/retroTvStorage';
import type {
  RetroSyncReport,
  RetroTvHistoryEntry,
  RetroTvProgramItem,
  RetroTvSession,
  Series,
  UserTrackingState,
} from '../types';

interface RetroTvViewProps {
  profileId: string;
  seriesList: Series[];
  trackingState: UserTrackingState;
  syncReport: RetroSyncReport | null;
  syncingRetro: boolean;
  onResyncRetroShows: () => Promise<void>;
  onToggleCanonicalWatched: (canonicalKey: string, label: string) => void;
  onNotify?: (message: string) => void;
}

function formatCode(season: number, episode: number): string {
  return `T${String(season).padStart(2, '0')} · E${String(episode).padStart(2, '0')}`;
}

function formatShortDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function RetroTvView({
  profileId,
  seriesList,
  trackingState,
  syncReport,
  syncingRetro,
  onResyncRetroShows,
  onToggleCanonicalWatched,
  onNotify,
}: RetroTvViewProps) {
  const pool = useMemo(
    () => collectRetroCatalogPool(seriesList, trackingState.watchedCanonical),
    [seriesList, trackingState.watchedCanonical]
  );

  const [session, setSession] = useState<RetroTvSession | null>(() => {
    const saved = loadRetroTvSession(profileId);
    if (saved && saved.currentItem) {
      const stillExists = seriesList.some((s) => s.id === saved.currentItem?.seriesId);
      if (stillExists) return saved;
    }
    if (pool.totalEpisodes > 0) {
      const fresh = buildRetroTvSchedule(profileId, seriesList, trackingState.watchedCanonical);
      saveRetroTvSession(profileId, fresh);
      return fresh;
    }
    return null;
  });

  const [retroHistory, setRetroHistory] = useState<RetroTvHistoryEntry[]>(() =>
    loadRetroTvHistory(profileId)
  );
  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [failedPosters, setFailedPosters] = useState<Set<string>>(() => new Set());
  const [confirmClearLog, setConfirmClearLog] = useState(false);

  const watchedCountInRetro = pool.totalEpisodes - pool.unwatchedEpisodes;
  const currentItem = session?.currentItem || null;
  const isCurrentWatched = currentItem
    ? Boolean(trackingState.watchedCanonical[currentItem.canonicalKey])
    : false;

  function persistSession(next: RetroTvSession) {
    setSession(next);
    saveRetroTvSession(profileId, next);
  }

  function handleGenerateNewSchedule() {
    if (pool.totalEpisodes === 0) return;
    const prevKey = currentItem
      ? makeRetroEpisodeKey(
          currentItem.seriesId,
          currentItem.seasonNumber,
          currentItem.episodeNumber
        )
      : undefined;
    const fresh = buildRetroTvSchedule(profileId, seriesList, trackingState.watchedCanonical, {
      avoidInitialEpisodeKey: prevKey,
      avoidInitialSlug: currentItem?.retroSlug,
    });
    persistSession(fresh);
    setSynopsisOpen(false);
    onNotify?.('Nova programação do Modo TV Retrô gerada!');
  }

  function handleChangeChannel() {
    if (!session) {
      handleGenerateNewSchedule();
      return;
    }
    const next = changeRetroChannel(session, seriesList, trackingState.watchedCanonical);
    persistSession(next);
    setSynopsisOpen(false);
    if (next.currentItem) {
      onNotify?.(`Canal trocado para ${next.currentItem.seriesName}!`);
    }
  }

  function handleAdvanceEpisode() {
    if (!session) {
      handleGenerateNewSchedule();
      return;
    }
    const next = advanceRetroEpisode(session, seriesList, trackingState.watchedCanonical);
    persistSession(next);
    setSynopsisOpen(false);
  }

  function handleToggleWatchedCurrent() {
    if (!currentItem) return;
    const label = `${currentItem.seriesName} ${formatCode(
      currentItem.seasonNumber,
      currentItem.episodeNumber
    )}`;
    const wasWatched = Boolean(trackingState.watchedCanonical[currentItem.canonicalKey]);
    onToggleCanonicalWatched(currentItem.canonicalKey, label);

    if (!wasWatched) {
      const nextHist = appendRetroTvHistoryEntry(profileId, retroHistory, {
        seriesId: currentItem.seriesId,
        retroSlug: currentItem.retroSlug,
        seriesName: currentItem.seriesName,
        posterUrl: currentItem.posterUrl,
        seasonNumber: currentItem.seasonNumber,
        episodeNumber: currentItem.episodeNumber,
        episodeTitle: currentItem.episodeTitle,
        canonicalKey: currentItem.canonicalKey,
      });
      setRetroHistory(nextHist);
    } else {
      const nextHist = removeRetroTvHistoryByCanonicalKey(
        profileId,
        retroHistory,
        currentItem.canonicalKey
      );
      setRetroHistory(nextHist);
    }
  }

  function handleMarkWatchedAndAdvance() {
    if (!currentItem || !session) return;
    const wasWatched = Boolean(trackingState.watchedCanonical[currentItem.canonicalKey]);
    const nextWatchedMap = { ...trackingState.watchedCanonical };

    if (!wasWatched) {
      const label = `${currentItem.seriesName} ${formatCode(
        currentItem.seasonNumber,
        currentItem.episodeNumber
      )}`;
      onToggleCanonicalWatched(currentItem.canonicalKey, label);
      nextWatchedMap[currentItem.canonicalKey] = new Date().toISOString();

      const nextHist = appendRetroTvHistoryEntry(profileId, retroHistory, {
        seriesId: currentItem.seriesId,
        retroSlug: currentItem.retroSlug,
        seriesName: currentItem.seriesName,
        posterUrl: currentItem.posterUrl,
        seasonNumber: currentItem.seasonNumber,
        episodeNumber: currentItem.episodeNumber,
        episodeTitle: currentItem.episodeTitle,
        canonicalKey: currentItem.canonicalKey,
      });
      setRetroHistory(nextHist);
    }

    const next = advanceRetroEpisode(session, seriesList, nextWatchedMap);
    persistSession(next);
    setSynopsisOpen(false);
  }

  function handleTuneQueued(item: RetroTvProgramItem) {
    if (!session) return;
    const next = jumpToQueuedRetroEpisode(
      session,
      item.itemId,
      seriesList,
      trackingState.watchedCanonical
    );
    persistSession(next);
    setSynopsisOpen(false);
  }

  function handlePosterError(url: string) {
    if (!url) return;
    setFailedPosters((prev) => {
      if (prev.has(url)) return prev;
      const copy = new Set(prev);
      copy.add(url);
      return copy;
    });
  }

  function handleClearRetroHistory() {
    clearRetroTvHistory(profileId);
    setRetroHistory([]);
    setConfirmClearLog(false);
    onNotify?.('Histórico da TV Retrô limpo.');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Cabeçalho informativo da programação retrô */}
      <section className="card retro-banner-card" aria-label="Modo TV Retrô">
        <div className="retro-banner-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="retro-live-pill">
              <span className="retro-live-dot" aria-hidden="true" />
              TV RETRÔ NO AR
            </span>
            <span className="badge badge-soft">
              {pool.participatingSeries.length} de {RETRO_TV_SHOWS.length} séries
            </span>
          </div>

          <button
            id="btn-retro-new-schedule"
            type="button"
            className="btn btn-secondary"
            style={{ padding: '7px 12px', fontSize: '0.78rem' }}
            onClick={handleGenerateNewSchedule}
            disabled={pool.totalEpisodes === 0 || syncingRetro}
          >
            <RefreshCw size={14} className={syncingRetro ? 'spin' : ''} />
            Nova programação
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          Ligue a TV e aproveite uma programação aleatória alternando entre seus clássicos — com
          preferência por episódios que você ainda não assistiu e sem repetir na mesma grade.
        </p>

        <div className="retro-stats-row">
          <span className="retro-stat-pill">
            <Tv size={13} />
            {pool.totalEpisodes} episódios reais
          </span>
          <span className="retro-stat-pill">
            <Sparkles size={13} />
            {pool.unwatchedEpisodes} não assistidos
          </span>
          <span className="retro-stat-pill">
            <CheckCircle2 size={13} />
            {watchedCountInRetro} assistidos
          </span>
        </div>

        {session && session.warnings.length > 0 && (
          <div className="notice-box" role="status">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{session.warnings[0]}</span>
          </div>
        )}
      </section>

      {/* Card Principal "NO AR AGORA" */}
      {!currentItem ? (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center', padding: '28px 18px' }}>
          <Radio size={32} color="var(--primary)" />
          <strong style={{ fontSize: '1rem' }}>
            {syncingRetro
              ? 'Sintonizando as 20 séries do Modo TV Retrô...'
              : 'Ligue a TV Retrô para começar a programação'}
          </strong>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', maxWidth: 340 }}>
            {pool.totalEpisodes === 0
              ? 'Nenhuma das 20 séries do Modo TV Retrô está carregada com episódios ainda. Clique abaixo para sincronizar automaticamente.'
              : 'Pronto! Clique para gerar sua primeira programação aleatória.'}
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {pool.totalEpisodes > 0 ? (
              <button
                id="btn-retro-start-now"
                type="button"
                className="btn btn-primary"
                onClick={handleGenerateNewSchedule}
              >
                <Play size={16} />
                Ligar TV Retrô
              </button>
            ) : (
              <button
                id="btn-retro-sync-empty"
                type="button"
                className="btn btn-primary"
                onClick={() => void onResyncRetroShows()}
                disabled={syncingRetro}
              >
                <RefreshCw size={16} className={syncingRetro ? 'spin' : ''} />
                Sincronizar 20 séries agora
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="card result-card retro-stage-card" aria-label="Episódio no ar agora">
          <div className="retro-stage-layout">
            {/* Capa oficial da série */}
            <div className="retro-poster-frame">
              {currentItem.posterUrl && !failedPosters.has(currentItem.posterUrl) ? (
                <img
                  src={currentItem.posterUrl}
                  alt={`Capa de ${currentItem.seriesName}`}
                  className="retro-poster-img"
                  loading="eager"
                  onError={() => handlePosterError(currentItem.posterUrl)}
                />
              ) : (
                <div className="retro-poster-fallback" aria-label={currentItem.seriesName}>
                  <Tv size={30} color="var(--primary)" />
                  <span>{currentItem.originalName}</span>
                </div>
              )}
              <span className="retro-poster-badge">NO AR</span>
            </div>

            {/* Informações do episódio atual */}
            <div className="retro-stage-info">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <span className="badge badge-primary">
                  {formatCode(currentItem.seasonNumber, currentItem.episodeNumber)}
                </span>
                <span className="badge badge-soft">
                  <Clock size={11} />~{currentItem.runtimeMinutes} min
                </span>
                {isCurrentWatched ? (
                  <span className="badge retro-badge-watched">
                    <Check size={11} />
                    Assistido
                  </span>
                ) : (
                  <span className="badge retro-badge-unwatched">
                    <Sparkles size={11} />
                    Ainda não assistido
                  </span>
                )}
              </div>

              <h3 className="retro-series-name" data-testid="retro-current-series">
                {currentItem.seriesName}
              </h3>

              {currentItem.originalName &&
                currentItem.originalName.toLowerCase() !==
                  currentItem.seriesName.toLowerCase() && (
                  <p className="retro-original-name">Título original: {currentItem.originalName}</p>
                )}

              <p className="retro-episode-title" data-testid="retro-current-episode">
                {currentItem.episodeTitle}
              </p>

              {currentItem.streamingProviders.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
                  {currentItem.streamingProviders.map((prov) => (
                    <span key={prov} className="streaming-pill">
                      {prov}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sinopse expansível (se disponível) */}
          {(currentItem.synopsis || currentItem.description) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{
                  alignSelf: 'flex-start',
                  padding: '5px 8px',
                  fontSize: '0.8rem',
                }}
                onClick={() => setSynopsisOpen((v) => !v)}
              >
                {synopsisOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                {synopsisOpen ? 'Ocultar sinopse' : 'Ver sinopse do episódio'}
              </button>

              {synopsisOpen && (
                <div className="retro-synopsis-box">
                  {currentItem.synopsis ? (
                    <p>{currentItem.synopsis}</p>
                  ) : (
                    <p>
                      <em>Sinopse específica indisponível. Sobre a série:</em>{' '}
                      {currentItem.description}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Controles principais da TV Retrô */}
          <div className="retro-controls-grid">
            <button
              id="btn-retro-change-channel"
              type="button"
              className="btn btn-secondary"
              onClick={handleChangeChannel}
              disabled={pool.participatingSeries.length < 2}
              title="Sortear episódio de outra série"
            >
              <Shuffle size={16} />
              Trocar de canal
            </button>

            <button
              id="btn-retro-next-episode"
              type="button"
              className="btn btn-secondary"
              onClick={handleAdvanceEpisode}
            >
              <SkipForward size={16} />
              Avançar episódio
            </button>

            <button
              id="btn-retro-toggle-watched"
              type="button"
              className={`btn ${isCurrentWatched ? 'btn-soft' : 'btn-ghost'}`}
              style={{
                border: '1px solid var(--border-strong)',
              }}
              onClick={handleToggleWatchedCurrent}
            >
              <Check size={16} />
              {isCurrentWatched ? 'Assistido ✓' : 'Marcar assistido'}
            </button>

            <button
              id="btn-retro-watch-and-advance"
              type="button"
              className="btn btn-primary"
              onClick={handleMarkWatchedAndAdvance}
            >
              <CheckCircle2 size={16} />
              {isCurrentWatched ? 'Ir para o próximo' : 'Assistido e avançar'}
            </button>
          </div>
        </section>
      )}

      {/* A seguir na programação */}
      {session && session.upcomingQueue.length > 0 && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <ListVideo size={16} color="var(--primary)" />
              <h3 style={{ fontSize: '0.96rem' }}>A seguir na programação</h3>
            </div>
            <span className="badge badge-soft">{session.upcomingQueue.length} episódios</span>
          </div>

          <div className="retro-queue-list" data-testid="retro-upcoming-queue">
            {session.upcomingQueue.map((item, idx) => {
              const watched = Boolean(trackingState.watchedCanonical[item.canonicalKey]);
              return (
                <div key={item.itemId} className="retro-queue-row">
                  <span className="retro-queue-index">#{idx + 1}</span>

                  {item.posterUrl && !failedPosters.has(item.posterUrl) ? (
                    <img
                      src={item.posterUrl}
                      alt={item.seriesName}
                      className="retro-mini-poster"
                      loading="lazy"
                      onError={() => handlePosterError(item.posterUrl)}
                    />
                  ) : (
                    <div className="retro-mini-poster retro-mini-poster-fallback">
                      <Tv size={14} color="var(--primary)" />
                    </div>
                  )}

                  <div className="retro-queue-meta">
                    <div className="retro-queue-series">{item.seriesName}</div>
                    <div className="retro-queue-ep">
                      <span className="retro-queue-code">
                        {formatCode(item.seasonNumber, item.episodeNumber)}
                      </span>
                      <span>{item.episodeTitle}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {watched && (
                      <span className="badge retro-badge-watched" style={{ padding: '2px 7px' }}>
                        <Check size={11} />
                      </span>
                    )}
                    <button
                      type="button"
                      className="btn btn-soft"
                      style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                      onClick={() => handleTuneQueued(item)}
                      title="Assistir este episódio agora"
                    >
                      <Play size={12} />
                      Ver agora
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Histórico de episódios assistidos na TV Retrô */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <History size={16} color="var(--primary)" />
            <h3 style={{ fontSize: '0.96rem' }}>Histórico da TV Retrô</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="badge badge-soft">{retroHistory.length}</span>
            {retroHistory.length > 0 && !confirmClearLog && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 8px', fontSize: '0.74rem', color: 'var(--danger-text)' }}
                onClick={() => setConfirmClearLog(true)}
              >
                <Trash2 size={13} />
                Limpar
              </button>
            )}
          </div>
        </div>

        {confirmClearLog && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '9px 11px',
              borderRadius: 12,
              background: 'var(--danger-bg)',
              color: 'var(--danger-text)',
              fontSize: '0.8rem',
            }}
          >
            <span>Limpar apenas o registro recente da TV Retrô?</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                onClick={() => setConfirmClearLog(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-danger"
                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                onClick={handleClearRetroHistory}
              >
                Confirmar
              </button>
            </div>
          </div>
        )}

        {retroHistory.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Os episódios que você marcar como assistidos no Modo TV Retrô aparecem aqui e ficam
            sincronizados com seu progresso geral.
          </p>
        ) : (
          <div className="retro-history-list" data-testid="retro-history-list">
            {retroHistory.slice(0, 15).map((entry) => (
              <div key={entry.id} className="retro-history-row">
                {entry.posterUrl && !failedPosters.has(entry.posterUrl) ? (
                  <img
                    src={entry.posterUrl}
                    alt={entry.seriesName}
                    className="retro-mini-poster"
                    loading="lazy"
                    onError={() => handlePosterError(entry.posterUrl)}
                  />
                ) : (
                  <div className="retro-mini-poster retro-mini-poster-fallback">
                    <Tv size={13} color="var(--primary)" />
                  </div>
                )}
                <div className="retro-queue-meta">
                  <div className="retro-queue-series">{entry.seriesName}</div>
                  <div className="retro-queue-ep">
                    <span className="retro-queue-code">
                      {formatCode(entry.seasonNumber, entry.episodeNumber)}
                    </span>
                    <span>{entry.episodeTitle}</span>
                  </div>
                </div>
                <span className="retro-history-time">{formatShortDateTime(entry.watchedAt)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Auditoria / Grade das 20 séries do Modo TV Retrô */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          id="btn-retro-toggle-audit"
          type="button"
          className="marathon-accordion-btn"
          onClick={() => setAuditOpen((v) => !v)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
            <Tv size={16} color="var(--primary)" />
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                Grade do Modo TV Retrô ({pool.participatingSeries.length}/{RETRO_TV_SHOWS.length}{' '}
                séries)
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {syncReport
                  ? `${syncReport.alreadyExistedCount} já existiam · ${syncReport.addedCount} adicionadas automaticamente`
                  : 'Conferir status de cadastro e episódios das 20 séries'}
              </div>
            </div>
          </div>
          {auditOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {auditOpen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Títulos originais e alternativos em PT-BR vinculados sem duplicatas.
              </span>
              <button
                id="btn-retro-resync-all"
                type="button"
                className="btn btn-secondary"
                style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                onClick={() => void onResyncRetroShows()}
                disabled={syncingRetro}
              >
                <RefreshCw size={13} className={syncingRetro ? 'spin' : ''} />
                {syncingRetro ? 'Verificando...' : 'Sincronizar 20 séries'}
              </button>
            </div>

            {syncReport && syncReport.logs.length > 0 && (
              <div className="notice-box" style={{ flexDirection: 'column', gap: 4 }}>
                {syncReport.logs.map((log, i) => (
                  <div key={i} style={{ fontSize: '0.76rem' }}>
                    • {log}
                  </div>
                ))}
              </div>
            )}

            <div className="retro-audit-grid">
              {RETRO_TV_SHOWS.map((def) => {
                const auditItem = syncReport?.items.find((it) => it.slug === def.slug);
                const inPool = pool.participatingSeries.find((p) => p.def.slug === def.slug);
                const epCount = inPool?.episodeCount ?? auditItem?.episodeCount ?? 0;
                const status = auditItem?.status || (inPool ? 'already_existed' : 'missing_episodes');

                const statusLabel =
                  status === 'added'
                    ? 'Adicionada'
                    : status === 'repaired'
                      ? 'Episódios recuperados'
                      : status === 'already_existed'
                        ? 'Já existia'
                        : 'Sem episódios';

                return (
                  <div key={def.slug} className="retro-audit-item">
                    <div style={{ minWidth: 0 }}>
                      <div className="retro-audit-title">{def.displayName}</div>
                      <div className="retro-audit-sub">
                        {epCount > 0 ? `${epCount} episódios reais` : 'Sem episódios carregados'}
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        status === 'missing_episodes'
                          ? 'retro-badge-warn'
                          : status === 'added'
                            ? 'badge-primary'
                            : 'badge-soft'
                      }`}
                      style={{ flexShrink: 0 }}
                    >
                      {statusLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
