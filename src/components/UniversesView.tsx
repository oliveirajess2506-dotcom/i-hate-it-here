import { useMemo, useState } from 'react';
import {
  Globe,
  ArrowLeft,
  Play,
  Pause,
  CheckCircle2,
  Circle,
  GitBranch,
  Calendar,
  Clock,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  Search,
  Info,
  Plus,
  Loader2,
  ChevronDown,
  ChevronUp,
  PartyPopper,
  ArrowRight,
  Check,
} from 'lucide-react';
import {
  SHARED_UNIVERSES,
  getUniverseById,
  getUniverseRawDataset,
  resolveCanonicalShowKey,
} from '../data/universesRegistry';
import {
  addUniverseShowToCatalog,
  countWatchedForUniverse,
} from '../services/trackingStorage';
import {
  buildUniverseSequence,
  computeUniverseProgress,
  formatAirDateBR,
  getCrossoverTypeLabel,
} from '../utils/universeEngine';
import { CrossoverDetailModal } from './CrossoverDetailModal';
import type {
  CrossoverEventDefinition,
  Series,
  UniverseDefinition,
  UniverseEpisodeEntry,
  UniverseShowDefinition,
  UniverseViewingMode,
  UserTrackingState,
} from '../types';

interface UniversesViewProps {
  profileId: string;
  seriesList: Series[];
  trackingState: UserTrackingState;
  selectedUniverseId: string | null;
  onSelectUniverseId: (universeId: string | null) => void;
  onToggleEpisodeWatched: (canonicalKey: string, label: string) => void;
  onUpdateUniverseMarathon: (
    universeId: string,
    patch: { activeMode?: UniverseViewingMode; started?: boolean }
  ) => void;
  onResetUniverse: (universe: UniverseDefinition) => void;
  onSeriesAddedToCatalog: (created: Series, enableTracking?: boolean) => void;
  onNotify: (message: string) => void;
}

const VIEW_MODES: { id: UniverseViewingMode; label: string; shortDesc: string }[] = [
  {
    id: 'release',
    label: 'Lançamento',
    shortDesc:
      'Intercala os episódios de todas as séries conforme as datas e horários originais de exibição na TV.',
  },
  {
    id: 'chronological',
    label: 'Cronológica',
    shortDesc:
      'Organiza conforme a linha do tempo interna da história, considerando prequels, derivados e saltos temporais.',
  },
  {
    id: 'recommended',
    label: 'Recomendada',
    shortDesc:
      'Sequência editorial verificada que preserva continuidade narrativa, crossovers em blocos e evita spoilers.',
  },
];

const PAGE_STEP = 60;

export function UniversesView({
  profileId,
  seriesList,
  trackingState,
  selectedUniverseId,
  onSelectUniverseId,
  onToggleEpisodeWatched,
  onUpdateUniverseMarathon,
  onResetUniverse,
  onSeriesAddedToCatalog,
  onNotify,
}: UniversesViewProps) {
  // Filtros da lista de episódios
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'watched' | 'crossovers'>('all');
  const [showFilter, setShowFilter] = useState<string>('all');
  const [epSearch, setEpSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_STEP);
  const [showsStripOpen, setShowsStripOpen] = useState(false);

  // Modais e estados de ação
  const [activeCrossover, setActiveCrossover] = useState<CrossoverEventDefinition | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [addingShowSlug, setAddingShowSlug] = useState<string | null>(null);

  const selectedUniverse = selectedUniverseId ? getUniverseById(selectedUniverseId) || null : null;
  const selectedDataset = selectedUniverse ? getUniverseRawDataset(selectedUniverse.id) : null;
  const loadingDataset = false;

  const catalogSlugs = useMemo(() => {
    const set = new Set<string>();
    seriesList.forEach((s) => {
      const key = resolveCanonicalShowKey(s);
      if (!key.startsWith('series:')) set.add(key);
    });
    return set;
  }, [seriesList]);

  const activeMarathonState = selectedUniverse
    ? trackingState.universeMarathons[selectedUniverse.id]
    : undefined;
  const activeMode: UniverseViewingMode = activeMarathonState?.activeMode || 'release';
  const isMarathonStarted = Boolean(activeMarathonState?.started);

  const sequence = useMemo(() => {
    if (!selectedUniverse || !selectedDataset) return [];
    return buildUniverseSequence(selectedUniverse, selectedDataset, activeMode, seriesList);
  }, [selectedUniverse, selectedDataset, activeMode, seriesList]);

  const entriesByCanonicalKey = useMemo(() => {
    const map = new Map<string, UniverseEpisodeEntry>();
    sequence.forEach((e) => map.set(e.canonicalKey, e));
    return map;
  }, [sequence]);

  const progress = useMemo(
    () => computeUniverseProgress(sequence, trackingState.watchedCanonical),
    [sequence, trackingState.watchedCanonical]
  );

  const filteredSequence = useMemo(() => {
    const q = epSearch.trim().toLowerCase();
    return sequence.filter((entry) => {
      if (showFilter !== 'all' && entry.showSlug !== showFilter) return false;
      const isWatched = Boolean(trackingState.watchedCanonical[entry.canonicalKey]);
      if (statusFilter === 'pending' && isWatched) return false;
      if (statusFilter === 'watched' && !isWatched) return false;
      if (statusFilter === 'crossovers' && entry.crossoverLinks.length === 0) return false;
      if (!q) return true;
      const code = `t${String(entry.season).padStart(2, '0')}e${String(entry.episode).padStart(2, '0')}`;
      const codeEn = `s${String(entry.season).padStart(2, '0')}e${String(entry.episode).padStart(2, '0')}`;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.showName.toLowerCase().includes(q) ||
        code.includes(q) ||
        codeEn.includes(q) ||
        entry.airDate.includes(q)
      );
    });
  }, [sequence, showFilter, statusFilter, epSearch, trackingState.watchedCanonical]);

  const visibleEntries = filteredSequence.slice(0, visibleLimit);

  function handleSelectUniverse(universeId: string) {
    onSelectUniverseId(universeId);
    setStatusFilter('all');
    setShowFilter('all');
    setEpSearch('');
    setVisibleLimit(PAGE_STEP);
    setConfirmResetOpen(false);
    setShowsStripOpen(false);
  }

  function handleChangeMode(nextMode: UniverseViewingMode) {
    if (!selectedUniverse) return;
    onUpdateUniverseMarathon(selectedUniverse.id, { activeMode: nextMode });
    setVisibleLimit(PAGE_STEP);
  }

  function handleJumpToNextPending() {
    if (!progress.nextPendingEntry) return;
    setStatusFilter('pending');
    setShowFilter('all');
    setEpSearch('');
    setVisibleLimit(PAGE_STEP);
  }

  async function handleAddShowToCatalog(showDef: UniverseShowDefinition) {
    if (!selectedUniverse) return;
    setAddingShowSlug(showDef.slug);
    try {
      const created = await addUniverseShowToCatalog(profileId, selectedUniverse.id, showDef);
      onSeriesAddedToCatalog(created, true);
      onNotify(`"${created.name}" adicionada ao catálogo com acompanhamento ativado!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao adicionar série ao catálogo.');
    } finally {
      setAddingShowSlug(null);
    }
  }

  // ============================================================================
  // VISÃO 1: Diretório de Universos Compartilhados
  // ============================================================================
  if (!selectedUniverse) {
    return (
      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-label="Universos Compartilhados">
        <div className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={18} color="var(--primary)" />
            <h2 style={{ fontSize: '1.05rem' }}>Universos Compartilhados</h2>
          </div>
          <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
            Acompanhe franquias inteiras em ordem de lançamento, cronológica ou recomendada — com
            intercalação real de episódios, crossovers verificados e progresso unificado.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {SHARED_UNIVERSES.map((universe) => {
            const ds = getUniverseRawDataset(universe.id);
            const totalEps = ds
              ? Object.values(ds.shows).reduce((sum, list) => sum + list.length, 0)
              : 0;
            const watchedInfo = countWatchedForUniverse(trackingState, universe);
            const pct = totalEps > 0 ? Math.round((watchedInfo.total / totalEps) * 100) : 0;
            const mState = trackingState.universeMarathons[universe.id];
            const inCatalogCount = universe.shows.filter((s) => catalogSlugs.has(s.slug)).length;

            return (
              <article
                key={universe.id}
                id={`universe-card-${universe.id}`}
                className="card universe-dir-card"
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <span className="series-draw-selected-eyebrow">{universe.franchise}</span>
                    <h3 style={{ fontSize: '1.06rem', fontWeight: 800, marginTop: 2 }}>
                      {universe.name}
                    </h3>
                  </div>
                  {mState?.started && (
                    <span className="badge" style={{ flexShrink: 0 }}>
                      <Play size={11} />
                      Maratona ativa
                    </span>
                  )}
                </div>

                <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {universe.description}
                </p>

                <div className="series-meta-row" style={{ marginTop: 0 }}>
                  <span className="badge badge-soft">
                    {universe.shows.length} séries
                  </span>
                  {totalEps > 0 && (
                    <span className="badge badge-soft">{totalEps} episódios</span>
                  )}
                  <span className="badge badge-festive">
                    <GitBranch size={11} />
                    {universe.crossovers.length} eventos/crossovers
                  </span>
                  {inCatalogCount > 0 && (
                    <span className="badge badge-soft">
                      {inCatalogCount} no seu catálogo
                    </span>
                  )}
                </div>

                {/* Progresso geral unificado */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    <span>
                      {watchedInfo.total} de {totalEps || '…'} assistidos
                    </span>
                    <span style={{ color: 'var(--badge-text)', fontWeight: 700 }}>{pct}%</span>
                  </div>
                  <div className="progress-track" style={{ height: 6 }}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <button
                  id={`btn-open-universe-${universe.id}`}
                  type="button"
                  className={mState?.started ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ width: '100%' }}
                  onClick={() => handleSelectUniverse(universe.id)}
                >
                  {mState?.started ? (
                    <>
                      <Play size={16} />
                      Continuar maratona ({VIEW_MODES.find((v) => v.id === mState.activeMode)?.label})
                    </>
                  ) : (
                    <>
                      <Globe size={16} />
                      Explorar universo e 3 modalidades
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  // ============================================================================
  // VISÃO 2: Detalhe do Universo Compartilhado
  // ============================================================================
  const resetSummary = countWatchedForUniverse(trackingState, selectedUniverse);
  const activeModeInfo = VIEW_MODES.find((m) => m.id === activeMode)!;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-label={selectedUniverse.name}>
      {/* Barra superior */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <button
          id="btn-back-universes"
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onSelectUniverseId(null)}
        >
          <ArrowLeft size={15} />
          Universos
        </button>

        {resetSummary.total > 0 && (
          <button
            id="btn-open-reset-universe"
            type="button"
            className="btn btn-danger-soft btn-sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            <RotateCcw size={14} />
            Recomeçar maratona
          </button>
        )}
      </div>

      {/* Cabeçalho e Progresso Geral Unificado */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <span className="series-draw-selected-eyebrow">{selectedUniverse.franchise}</span>
          <h2 style={{ fontSize: '1.22rem', marginTop: 2 }}>{selectedUniverse.name}</h2>
          <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            {selectedUniverse.description}
          </p>
        </div>

        {/* Progresso compartilhado entre todas as modalidades */}
        <div className="marathon-progress-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--badge-text)' }}>
              Progresso unificado do universo
            </span>
            <strong style={{ fontSize: '0.96rem', color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
              {progress.percent}%
            </strong>
          </div>
          <div className="progress-track" style={{ height: 8 }}>
            <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', flexWrap: 'wrap', gap: 6 }}>
            <span>
              <strong>{progress.watchedCount}</strong> assistidos ·{' '}
              <strong>{progress.pendingCount}</strong> restantes (total: {progress.totalEpisodes})
            </span>
            <span style={{ color: 'var(--text-muted)' }}>Sincronizado entre as 3 modalidades</span>
          </div>
        </div>

        {/* Seletor das 3 Modalidades */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="field-label">Modalidade de visualização</span>
          <div className="universe-modes-bar" role="tablist" aria-label="Modalidades de organização">
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                id={`universe-mode-${m.id}`}
                type="button"
                role="tab"
                aria-selected={activeMode === m.id}
                className={`universe-mode-tab ${activeMode === m.id ? 'active' : ''}`}
                onClick={() => handleChangeMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="marathon-hint-text" style={{ color: 'var(--text-secondary)' }}>
            {activeModeInfo.shortDesc}
          </p>
        </div>

        {/* Séries incluídas neste universo (recolhível para não poluir a tela) */}
        <div>
          <button
            id="btn-toggle-universe-shows"
            type="button"
            className="marathon-accordion-btn"
            style={{
              padding: '8px 11px',
              borderRadius: 12,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
            onClick={() => setShowsStripOpen((o) => !o)}
          >
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Produções do universo ({selectedUniverse.shows.length})
            </span>
            {showsStripOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showsStripOpen && (
            <div className="universe-shows-grid">
              {selectedUniverse.shows.map((show) => {
                const st = progress.perShow[show.slug];
                const inCatalog = catalogSlugs.has(show.slug);
                const isAdding = addingShowSlug === show.slug;
                return (
                  <div key={show.slug} className="universe-show-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                          {show.name}
                        </strong>
                        <span className="badge badge-soft" style={{ fontSize: '0.67rem', padding: '2px 7px' }}>
                          {show.roleLabel}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Estreia: {show.premiereYear} ·{' '}
                        {st ? `${st.watched}/${st.total} assistidos (${st.percent}%)` : 'Carregando...'}
                      </div>
                    </div>

                    {inCatalog ? (
                      <span className="badge badge-success" style={{ fontSize: '0.7rem', flexShrink: 0 }}>
                        <Check size={11} />
                        No catálogo
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ minHeight: 30, padding: '4px 9px', fontSize: '0.74rem' }}
                        disabled={Boolean(addingShowSlug)}
                        onClick={() => void handleAddShowToCatalog(show)}
                      >
                        {isAdding ? <Loader2 size={12} className="spin" /> : <Plus size={12} />}
                        Catálogo
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Card Modo Maratona: Continuar de Onde Parei */}
      {!loadingDataset && sequence.length > 0 && (
        <div className="result-card universe-continue-card" aria-label="Continuar maratona">
          <div className="result-eyebrow">
            <span className="result-episode-code">
              {isMarathonStarted ? 'Continuar de onde parei' : 'Maratona do universo'}
            </span>
            <span className="badge">Ordem {activeModeInfo.label}</span>
          </div>

          {!isMarathonStarted ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                  Pronta(o) para maratonar {selectedUniverse.shortName}?
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                  {progress.watchedCount > 0 && progress.nextPendingEntry
                    ? `Você já assistiu a ${progress.watchedCount} episódios. Ao começar, continuaremos direto de ${progress.nextPendingEntry.showName} T${String(progress.nextPendingEntry.season).padStart(2, '0')}E${String(progress.nextPendingEntry.episode).padStart(2, '0')}.`
                    : `Comece na ordem ${activeModeInfo.label.toLowerCase()} e o app lembrará automaticamente onde você parou.`}
                </p>
              </div>
              <button
                id="btn-start-universe-marathon"
                type="button"
                className="btn btn-primary btn-primary-lg"
                onClick={() => {
                  onUpdateUniverseMarathon(selectedUniverse.id, {
                    activeMode,
                    started: true,
                  });
                  onNotify(`Maratona de ${selectedUniverse.shortName} iniciada!`);
                }}
              >
                <Play size={18} />
                Começar maratona
              </button>
            </div>
          ) : progress.nextPendingEntry ? (
            (() => {
              const cur = progress.nextPendingEntry;
              const curCode = `T${String(cur.season).padStart(2, '0')}E${String(
                cur.episode
              ).padStart(2, '0')}`;
              const nextUp = progress.upcomingEntry;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge badge-soft">
                      Episódio #{cur.orderIndex + 1} de {progress.totalEpisodes}
                    </span>
                    <span className="badge badge-soft">
                      <Calendar size={11} />
                      {formatAirDateBR(cur.airDate)}
                    </span>
                  </div>

                  <div>
                    <div className="result-series-name" style={{ fontSize: '1.22rem' }}>
                      {cur.showName}
                    </div>
                    <div className="result-ep-title">
                      {curCode} — {cur.title}
                    </div>
                  </div>

                  {/* Crossovers relacionados ao episódio atual */}
                  {cur.crossoverLinks.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {cur.crossoverLinks.map((link) => (
                        <button
                          key={link.event.id}
                          type="button"
                          className={`xover-pill xover-${link.event.importance}`}
                          onClick={() => setActiveCrossover(link.event)}
                        >
                          <GitBranch size={12} />
                          {getCrossoverTypeLabel(link.event.type)}: {link.event.title}
                          {link.partLabel ? ` (${link.partLabel})` : ''}
                        </button>
                      ))}
                    </div>
                  )}

                  {cur.isApproximate && cur.approximateReason && (
                    <div className="alert alert-warn" style={{ padding: '8px 11px', fontSize: '0.78rem' }}>
                      <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>
                        <strong>Posição cronológica aproximada:</strong> {cur.approximateReason}
                      </span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      id="btn-universe-advance-next"
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() =>
                        onToggleEpisodeWatched(cur.canonicalKey, `${cur.showName} ${curCode}`)
                      }
                    >
                      <CheckCircle2 size={17} />
                      Marcar assistido e avançar
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        onUpdateUniverseMarathon(selectedUniverse.id, { started: false })
                      }
                      title="Pausar destaque de maratona (seu progresso fica salvo)"
                    >
                      <Pause size={15} />
                    </button>
                  </div>

                  {nextUp && (
                    <div className="universe-upcoming-row">
                      <ArrowRight size={14} color="var(--primary)" style={{ flexShrink: 0 }} />
                      <span>
                        <strong>A seguir:</strong> {nextUp.showName} · T
                        {String(nextUp.season).padStart(2, '0')}E
                        {String(nextUp.episode).padStart(2, '0')} — {nextUp.title}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="alert alert-success" style={{ alignItems: 'center' }}>
              <PartyPopper size={20} style={{ flexShrink: 0 }} />
              <div>
                <strong>Universo 100% concluído!</strong>
                <p style={{ fontSize: '0.82rem', marginTop: 2 }}>
                  Você assistiu a todos os {progress.totalEpisodes} episódios de{' '}
                  {selectedUniverse.shortName}. Use &ldquo;Recomeçar maratona&rdquo; quando quiser rever!
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filtros e Lista de Episódios */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '0.98rem' }}>
            Sequência ({filteredSequence.length}{' '}
            {filteredSequence.length === 1 ? 'episódio' : 'episódios'})
          </h3>
          {progress.nextPendingEntry && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '0.75rem', minHeight: 28, padding: '4px 8px' }}
              onClick={handleJumpToNextPending}
            >
              Ver pendentes
            </button>
          )}
        </div>

        {/* Status pills */}
        <div className="chip-list">
          {(
            [
              ['all', 'Todos'],
              ['pending', `Pendentes (${progress.pendingCount})`],
              ['watched', `Assistidos (${progress.watchedCount})`],
              ['crossovers', 'Só Crossovers'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              id={`universe-filter-${id}`}
              type="button"
              className={`chip ${statusFilter === id ? 'selected' : 'chip-outline'}`}
              style={{ padding: '6px 11px', fontSize: '0.77rem' }}
              onClick={() => {
                setStatusFilter(id);
                setVisibleLimit(PAGE_STEP);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Filtro por série + busca */}
        <div className="universe-filter-inputs">
          <select
            id="universe-show-filter"
            className="select"
            style={{ padding: '9px 11px', fontSize: '0.84rem' }}
            value={showFilter}
            onChange={(e) => {
              setShowFilter(e.target.value);
              setVisibleLimit(PAGE_STEP);
            }}
            aria-label="Filtrar por série do universo"
          >
            <option value="all">Todas as séries ({selectedUniverse.shows.length})</option>
            {selectedUniverse.shows.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="search-box">
            <Search size={15} className="search-box-icon" />
            <input
              id="universe-ep-search"
              type="text"
              className="input"
              style={{ padding: '9px 11px 9px 36px', fontSize: '0.84rem' }}
              placeholder="Buscar título, T01E08 ou data..."
              value={epSearch}
              onChange={(e) => {
                setEpSearch(e.target.value);
                setVisibleLimit(PAGE_STEP);
              }}
            />
          </div>
        </div>

        {loadingDataset ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '28px 12px' }}>
            <Loader2 size={24} className="spin" color="var(--primary)" />
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Carregando sequência verificada do universo...
            </span>
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="series-draw-empty-search">
            Nenhum episódio encontrado para esses filtros.
          </div>
        ) : (
          <div className="universe-ep-list">
            {visibleEntries.map((entry, idx) => {
              const isWatched = Boolean(trackingState.watchedCanonical[entry.canonicalKey]);
              const isNextPending = progress.nextPendingEntry?.canonicalKey === entry.canonicalKey;
              const code = `T${String(entry.season).padStart(2, '0')}E${String(
                entry.episode
              ).padStart(2, '0')}`;

              const prevEntry = idx > 0 ? visibleEntries[idx - 1] : null;
              const blockHeaderKey = `${entry.eraLabel || ''}::${entry.blockLabel || ''}`;
              const prevBlockHeaderKey = prevEntry
                ? `${prevEntry.eraLabel || ''}::${prevEntry.blockLabel || ''}`
                : '';
              const showBlockHeader = blockHeaderKey !== prevBlockHeaderKey;

              return (
                <div key={entry.canonicalKey} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {showBlockHeader && entry.eraLabel && (
                    <div className="universe-era-divider">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                        <span className="universe-era-title">{entry.eraLabel}</span>
                        {entry.isApproximate && (
                          <span className="badge badge-gold" style={{ fontSize: '0.67rem', padding: '2px 7px' }}>
                            Posição aproximada
                          </span>
                        )}
                      </div>
                      {entry.blockLabel && entry.blockLabel !== entry.eraLabel && (
                        <div className="universe-era-sub">{entry.blockLabel}</div>
                      )}
                      {entry.isApproximate && entry.approximateReason && (
                        <div className="universe-era-note">{entry.approximateReason}</div>
                      )}
                    </div>
                  )}

                  <article
                    className={`universe-ep-card ${isWatched ? 'watched' : ''} ${
                      isNextPending ? 'next-up' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className={`track-check-btn ${isWatched ? 'checked' : ''}`}
                      onClick={() =>
                        onToggleEpisodeWatched(entry.canonicalKey, `${entry.showName} ${code}`)
                      }
                      aria-pressed={isWatched}
                      aria-label={`${isWatched ? 'Desmarcar' : 'Marcar como assistido'} ${entry.showName} ${code}`}
                    >
                      {isWatched ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                    </button>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="universe-ep-top-row">
                        <span className="universe-ep-order">#{entry.orderIndex + 1}</span>
                        <span className="universe-ep-show">{entry.showName}</span>
                        <span className="marathon-item-code">{code}</span>
                        {isNextPending && (
                          <span className="badge" style={{ fontSize: '0.66rem', padding: '1px 7px' }}>
                            Próximo
                          </span>
                        )}
                      </div>

                      <div className="universe-ep-title">{entry.title}</div>

                      <div className="universe-ep-meta">
                        <span className="universe-ep-meta-item">
                          <Calendar size={11} />
                          {formatAirDateBR(entry.airDate)}
                        </span>
                        <span className="universe-ep-meta-item">
                          <Clock size={11} />~{entry.runtime} min
                        </span>
                        <span
                          className={`badge ${isWatched ? 'badge-success' : 'badge-soft'}`}
                          style={{ fontSize: '0.66rem', padding: '1px 7px' }}
                        >
                          {isWatched ? 'Assistido' : 'Pendente'}
                        </span>
                      </div>

                      {entry.crossoverLinks.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                          {entry.crossoverLinks.map((link) => (
                            <button
                              key={`${entry.canonicalKey}-${link.event.id}`}
                              type="button"
                              className={`xover-pill xover-${link.event.importance}`}
                              onClick={() => setActiveCrossover(link.event)}
                              title="Clique para ver todos os episódios e a ordem deste evento"
                            >
                              <GitBranch size={11} />
                              <span>
                                {getCrossoverTypeLabel(link.event.type)}:{' '}
                                {link.event.title}
                                {link.partLabel ? ` · ${link.partLabel}` : ''}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              );
            })}

            {filteredSequence.length > visibleLimit && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
              >
                Mostrar mais episódios ({filteredSequence.length - visibleLimit} restantes)
              </button>
            )}
          </div>
        )}

        {/* Nota de fontes verificadas */}
        <div className="universe-source-footer">
          <Sparkles size={13} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{selectedUniverse.sourcesNote}</span>
        </div>
      </div>

      {/* Modal de Detalhes do Crossover */}
      {activeCrossover && (
        <CrossoverDetailModal
          event={activeCrossover}
          entriesByCanonicalKey={entriesByCanonicalKey}
          watchedCanonical={trackingState.watchedCanonical}
          onToggleWatched={onToggleEpisodeWatched}
          onClose={() => setActiveCrossover(null)}
        />
      )}

      {/* Modal de Confirmação: Recomeçar Maratona do Universo */}
      {confirmResetOpen && (
        <div className="modal-backdrop" onClick={() => setConfirmResetOpen(false)}>
          <div
            className="modal-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar reinício de maratona"
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={19} color="var(--danger-text)" />
                <h3 className="modal-title">Recomeçar maratona</h3>
              </div>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                Tem certeza que deseja zerar o acompanhamento de{' '}
                <strong>{selectedUniverse.name}</strong>?
              </p>

              <div className="alert alert-warn">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>
                    {resetSummary.total}{' '}
                    {resetSummary.total === 1
                      ? 'episódio marcado será desmarcado'
                      : 'episódios marcados serão desmarcados'}
                  </strong>{' '}
                  em todas as modalidades (Lançamento, Cronológica e Recomendada) e no
                  acompanhamento individual destas séries:
                  <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                    {resetSummary.affectedShows.map((sh) => (
                      <li key={sh.slug} style={{ fontSize: '0.8rem' }}>
                        {sh.name}: {sh.count}{' '}
                        {sh.count === 1 ? 'episódio' : 'episódios'}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="alert alert-info">
                <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Outros universos e séries fora de <strong>{selectedUniverse.shortName}</strong>{' '}
                  não serão alterados.
                </span>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancelar
              </button>
              <button
                id="btn-confirm-reset-universe"
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={() => {
                  onResetUniverse(selectedUniverse);
                  setConfirmResetOpen(false);
                }}
              >
                <RotateCcw size={14} />
                Sim, recomeçar universo
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
