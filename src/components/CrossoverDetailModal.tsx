import { X, CheckCircle2, Circle, Sparkles, GitBranch, Calendar } from 'lucide-react';
import {
  getUniverseShowBySlug,
  makeCanonicalEpisodeKey,
} from '../data/universesRegistry';
import {
  formatAirDateBR,
  getCrossoverImportanceLabel,
  getCrossoverTypeLabel,
} from '../utils/universeEngine';
import type { CrossoverEventDefinition, UniverseEpisodeEntry } from '../types';

interface CrossoverDetailModalProps {
  event: CrossoverEventDefinition;
  entriesByCanonicalKey: Map<string, UniverseEpisodeEntry>;
  watchedCanonical: Record<string, string>;
  onToggleWatched: (canonicalKey: string, label: string) => void;
  onClose: () => void;
}

export function CrossoverDetailModal({
  event,
  entriesByCanonicalKey,
  watchedCanonical,
  onToggleWatched,
  onClose,
}: CrossoverDetailModalProps) {
  const watchedSteps = event.steps.reduce((acc, st) => {
    const key = makeCanonicalEpisodeKey(st.showSlug, st.season, st.episode);
    return acc + (watchedCanonical[key] ? 1 : 0);
  }, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes do evento: ${event.title}`}
      >
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className={`xover-pill xover-${event.importance}`}>
                <GitBranch size={11} />
                {getCrossoverTypeLabel(event.type)}
              </span>
              <span className="badge badge-soft" style={{ fontSize: '0.7rem' }}>
                {getCrossoverImportanceLabel(event.importance)}
              </span>
            </div>
            <h3 className="modal-title">{event.title}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="alert alert-info" style={{ margin: 0 }}>
            <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{event.shortExplanation}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="field-label">
              Sequência recomendada do evento ({event.steps.length}{' '}
              {event.steps.length === 1 ? 'episódio' : 'episódios'})
            </span>
            <span className="badge badge-soft">
              {watchedSteps}/{event.steps.length} assistidos
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {event.steps.map((step, idx) => {
              const key = makeCanonicalEpisodeKey(step.showSlug, step.season, step.episode);
              const entry = entriesByCanonicalKey.get(key);
              const show = getUniverseShowBySlug(step.showSlug);
              const isWatched = Boolean(watchedCanonical[key]);
              const code = `T${String(step.season).padStart(2, '0')}E${String(
                step.episode
              ).padStart(2, '0')}`;
              const showName = entry?.showName || show?.name || step.showSlug;
              const title = entry?.title || `Episódio ${step.episode}`;

              return (
                <div
                  key={key}
                  className={`xover-step-card ${isWatched ? 'watched' : ''}`}
                >
                  <div className="xover-step-num">{idx + 1}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                        {showName}
                      </strong>
                      {step.partLabel && (
                        <span className="badge" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                          {step.partLabel}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--badge-text)', marginTop: 2 }}>
                      {code} — {title}
                    </div>
                    {entry?.airDate && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        <Calendar size={11} />
                        Exibição original: {formatAirDateBR(entry.airDate)}
                      </div>
                    )}
                    {step.note && (
                      <p style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {step.note}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`track-check-btn ${isWatched ? 'checked' : ''}`}
                    onClick={() => onToggleWatched(key, `${showName} ${code}`)}
                    aria-pressed={isWatched}
                    title={isWatched ? 'Desmarcar episódio' : 'Marcar como assistido'}
                  >
                    {isWatched ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
