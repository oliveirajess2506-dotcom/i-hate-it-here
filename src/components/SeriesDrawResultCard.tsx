import { useState } from 'react';
import {
  Clock,
  Sparkles,
  Star,
  StickyNote,
  Check,
  Tv,
  RotateCw,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { makeEpisodeWatchKey } from '../services/marathonStorage';
import type { Episode, FestiveTag, Series } from '../types';

export interface SeriesDrawResult {
  seriesId: string;
  seriesName: string;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  synopsis: string;
  personalNote: string;
  streamingProviders: string[];
  festiveTags: FestiveTag[];
  runtimeMinutes: number;
  isSupremeComfort: boolean;
  filterSummary: string;
  drawKey: number;
}

interface SeriesDrawResultCardProps {
  result: SeriesDrawResult;
  liveSeries: Series | null;
  watchedKeys: Set<string>;
  canDrawAnother: boolean;
  onDrawAgain: () => void;
  onToggleWatched: (episodeKey: string, label: string) => void;
  onQuickUpdateEpisode: (
    seriesId: string,
    seasonNumber: number,
    episodeNumber: number,
    patch: Partial<Pick<Episode, 'is_supreme_comfort' | 'personal_note'>>
  ) => Promise<void>;
}

export function SeriesDrawResultCard({
  result,
  liveSeries,
  watchedKeys,
  canDrawAnother,
  onDrawAgain,
  onToggleWatched,
  onQuickUpdateEpisode,
}: SeriesDrawResultCardProps) {
  const [synopsisOpen, setSynopsisOpen] = useState(true);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const liveEpisode = liveSeries?.episodes.find(
    (ep) =>
      ep.season_number === result.seasonNumber && ep.episode_number === result.episodeNumber
  );

  const providers = liveSeries ? liveSeries.streaming_providers : result.streamingProviders;
  const isSupreme = liveEpisode ? liveEpisode.is_supreme_comfort : result.isSupremeComfort;
  const personalNote = liveEpisode ? liveEpisode.personal_note : result.personalNote;

  const epCode = `T${String(result.seasonNumber).padStart(2, '0')}E${String(
    result.episodeNumber
  ).padStart(2, '0')}`;
  const watchKey = makeEpisodeWatchKey(
    result.seriesId,
    result.seasonNumber,
    result.episodeNumber
  );
  const isWatched = watchedKeys.has(watchKey);

  async function handleToggleStar() {
    await onQuickUpdateEpisode(result.seriesId, result.seasonNumber, result.episodeNumber, {
      is_supreme_comfort: !isSupreme,
    });
  }

  async function handleSaveNote() {
    const clean = noteDraft.trim();
    setEditingNote(false);
    await onQuickUpdateEpisode(result.seriesId, result.seasonNumber, result.episodeNumber, {
      personal_note: clean,
    });
  }

  return (
    <section
      key={result.drawKey}
      className="result-card"
      aria-label="Episódio sorteado da série"
    >
      <div className="result-eyebrow">
        <span className="result-episode-code">
          Temporada {result.seasonNumber} · Episódio {result.episodeNumber}
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-soft">
            <Clock size={12} />~{result.runtimeMinutes} min
          </span>
          <span className="badge">{result.filterSummary}</span>
        </div>
      </div>

      <div>
        <h2 className="result-series-name">{result.seriesName}</h2>
        <p className="result-ep-title">
          {epCode} — {result.episodeTitle}
        </p>
      </div>

      {/* Tags festivas, estrela ★ e status de assistido */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
        {result.festiveTags.map((tag) => (
          <span key={tag} className="badge badge-festive">
            <Sparkles size={12} />
            {tag}
          </span>
        ))}

        {liveSeries && (
          <button
            type="button"
            className={`star-btn ${isSupreme ? 'active' : ''}`}
            onClick={handleToggleStar}
          >
            <Star
              size={13}
              fill={isSupreme ? '#D69E14' : 'none'}
              color={isSupreme ? '#B88408' : 'currentColor'}
            />
            {isSupreme ? 'Conforto Supremo' : 'Estrelar favorito'}
          </button>
        )}

        <button
          id="btn-series-result-watched"
          type="button"
          className={`marathon-watch-btn ${isWatched ? 'checked' : ''}`}
          onClick={() => onToggleWatched(watchKey, `${result.seriesName} ${epCode}`)}
          aria-pressed={isWatched}
        >
          {isWatched ? <CheckCircle2 size={14} /> : <Circle size={14} />}
          <span>{isWatched ? 'Assistido' : 'Marcar assistido'}</span>
        </button>
      </div>

      {/* Anotação Pessoal */}
      {editingNote ? (
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            className="input"
            style={{ padding: '8px 11px', fontSize: '0.86rem' }}
            placeholder="Ex: Episódio favorito, muito engraçado..."
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            autoFocus
          />
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveNote}>
            <Check size={15} />
          </button>
        </div>
      ) : personalNote ? (
        <div className="result-note-box">
          <StickyNote size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: '0.78rem', color: 'var(--badge-text)', display: 'block' }}>
              Sua anotação pessoal
            </strong>
            <span>{personalNote}</span>
          </div>
          {liveSeries && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '0.74rem', padding: '4px 8px' }}
              onClick={() => {
                setNoteDraft(personalNote);
                setEditingNote(true);
              }}
            >
              Editar
            </button>
          )}
        </div>
      ) : liveSeries ? (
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

      {/* Sinopse (visível de imediato, com opção de recolher) */}
      <div>
        <button
          id="btn-series-toggle-synopsis"
          type="button"
          className="synopsis-toggle"
          onClick={() => setSynopsisOpen((o) => !o)}
        >
          {synopsisOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          {synopsisOpen ? 'Ocultar sinopse' : 'Ver sinopse do episódio'}
        </button>
        {synopsisOpen && <div className="synopsis-body">{result.synopsis}</div>}
      </div>

      {/* Plataforma de streaming no Brasil (quando cadastrada) */}
      <div className="streaming-section">
        <span className="streaming-label">
          <Tv size={12} style={{ verticalAlign: '-1px', marginRight: 5 }} />
          Onde assistir no Brasil
        </span>
        {providers.length > 0 ? (
          <div className="chip-list">
            {providers.map((provider) => (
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
        id="btn-draw-series-again"
        type="button"
        className="btn btn-primary"
        onClick={onDrawAgain}
        style={{ width: '100%' }}
      >
        <RotateCw size={17} />
        Sortear novamente
      </button>

      {!canDrawAnother && (
        <p className="marathon-hint-text" style={{ textAlign: 'center' }}>
          Este é o único episódio disponível com os filtros atuais desta série.
        </p>
      )}
    </section>
  );
}
