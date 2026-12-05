import { useState, type FormEvent } from 'react';
import {
  X,
  Search,
  Plus,
  Loader2,
  AlertCircle,
  Film,
  PenLine,
  Sparkles,
  Settings,
} from 'lucide-react';
import { BR_STREAMING_PLATFORMS, MOOD_OPTIONS } from '../constants/catalog';
import { isTmdbConfigured } from '../services/config';
import { fetchFullSeriesFromTmdb, searchTvShows } from '../services/tmdb';
import { saveSeries } from '../services/storage';
import type { DurationCategory, Episode, MoodTag, Season, Series, TmdbSearchResult } from '../types';

interface AddSeriesModalProps {
  profileId: string;
  onSeriesAdded: (series: Series, enableTracking?: boolean) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export function AddSeriesModal({
  profileId,
  onSeriesAdded,
  onOpenSettings,
  onClose,
}: AddSeriesModalProps) {
  const tmdbReady = isTmdbConfigured();
  const [tab, setTab] = useState<'tmdb' | 'manual'>(tmdbReady ? 'tmdb' : 'manual');
  const [enableTracking, setEnableTracking] = useState(false);

  // TMDB tab state
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<TmdbSearchResult[]>([]);
  const [tmdbError, setTmdbError] = useState('');
  const [importingId, setImportingId] = useState<number | null>(null);
  const [importProgress, setImportProgress] = useState('');

  // Manual tab state
  const [name, setName] = useState('');
  const [duration, setDuration] = useState<DurationCategory>('45');
  const [seasonsCount, setSeasonsCount] = useState(1);
  const [episodesPerSeason, setEpisodesPerSeason] = useState(10);
  const [genresText, setGenresText] = useState('Comédia, Drama');
  const [selectedMoods, setSelectedMoods] = useState<MoodTag[]>(['Conforto & Leveza']);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [customPlatform, setCustomPlatform] = useState('');
  const [savingManual, setSavingManual] = useState(false);
  const [manualError, setManualError] = useState('');

  async function handleSearchTmdb(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setTmdbError('');
    setSearching(true);
    try {
      const list = await searchTvShows(query);
      setResults(list);
      if (list.length === 0) {
        setTmdbError('Nenhuma série encontrada no TMDB com este nome.');
      }
    } catch (err) {
      setTmdbError(err instanceof Error ? err.message : 'Erro ao consultar o TMDB.');
    } finally {
      setSearching(false);
    }
  }

  async function handleImportFromTmdb(item: TmdbSearchResult) {
    setTmdbError('');
    setImportingId(item.id);
    setImportProgress('Buscando detalhes, episódios e streamings no Brasil...');
    try {
      const imported = await fetchFullSeriesFromTmdb(item.id, {
        onSeasonProgress: (done, total) => {
          setImportProgress(`Carregando temporadas e analisando episódios festivos (${done}/${total})...`);
        },
      });
      setImportProgress('Salvando no seu catálogo...');
      const saved = await saveSeries({
        profile_id: profileId,
        tmdb_id: imported.tmdb_id,
        name: imported.name,
        original_name: imported.original_name,
        genres: imported.genres,
        moods: imported.moods,
        duration_category: imported.duration_category,
        avg_runtime: imported.avg_runtime,
        streaming_providers: imported.streaming_providers,
        is_active: true,
        total_seasons: imported.total_seasons,
        tmdb_synced: true,
        seasons: imported.seasons,
        episodes: imported.episodes,
      });
      onSeriesAdded(saved, enableTracking);
      onClose();
    } catch (err) {
      setTmdbError(err instanceof Error ? err.message : 'Falha ao importar série do TMDB.');
    } finally {
      setImportingId(null);
      setImportProgress('');
    }
  }

  function toggleMood(mood: MoodTag) {
    setSelectedMoods((prev) =>
      prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
    );
  }

  function togglePlatform(platform: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  }

  function handleAddCustomPlatform() {
    const clean = customPlatform.trim();
    if (!clean) return;
    if (!selectedPlatforms.includes(clean)) {
      setSelectedPlatforms((prev) => [...prev, clean]);
    }
    setCustomPlatform('');
  }

  async function handleSaveManual(e: FormEvent) {
    e.preventDefault();
    setManualError('');
    if (!name.trim()) {
      setManualError('Informe o nome da série.');
      return;
    }

    setSavingManual(true);
    try {
      const safeSeasons = Math.max(1, Math.min(40, Number(seasonsCount) || 1));
      const safeEps = Math.max(1, Math.min(120, Number(episodesPerSeason) || 1));

      const seasons: Season[] = [];
      const episodes: Episode[] = [];

      for (let s = 1; s <= safeSeasons; s++) {
        seasons.push({
          season_number: s,
          episode_count: safeEps,
          name: `Temporada ${s}`,
        });
        for (let ep = 1; ep <= safeEps; ep++) {
          episodes.push({
            season_number: s,
            episode_number: ep,
            title: `Episódio ${ep}`,
            synopsis: '',
            festive_tags: [],
            is_supreme_comfort: false,
            personal_note: '',
          });
        }
      }

      const genres = genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

      const saved = await saveSeries({
        profile_id: profileId,
        tmdb_id: null,
        name: name.trim(),
        original_name: name.trim(),
        genres: genres.length > 0 ? genres : ['Drama'],
        moods: selectedMoods.length > 0 ? selectedMoods : ['Conforto & Leveza'],
        duration_category: duration,
        avg_runtime: duration === '20' ? 22 : 43,
        streaming_providers: selectedPlatforms,
        is_active: true,
        total_seasons: safeSeasons,
        tmdb_synced: false,
        seasons,
        episodes,
      });

      onSeriesAdded(saved, enableTracking);
      onClose();
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Erro ao salvar série.');
    } finally {
      setSavingManual(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={() => !importingId && !savingManual && onClose()}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Adicionar nova série</h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={Boolean(importingId) || savingManual}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${tab === 'tmdb' ? 'active' : ''}`}
              onClick={() => setTab('tmdb')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Film size={15} />
                Buscar no TMDB
              </span>
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'manual' ? 'active' : ''}`}
              onClick={() => setTab('manual')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <PenLine size={15} />
                Cadastro Manual
              </span>
            </button>
          </div>

          {/* Opção de ativar ou não o acompanhamento individual de episódios */}
          <div className="tracker-toggle-banner">
            <button
              id="btn-add-series-enable-tracking"
              type="button"
              role="switch"
              aria-checked={enableTracking}
              className="marathon-switch-row"
              onClick={() => setEnableTracking((v) => !v)}
            >
              <div style={{ textAlign: 'left' }}>
                <div className="marathon-filter-title">Ativar acompanhamento de episódios</div>
                <div className="marathon-filter-sub">
                  Opcional — controle episódios assistidos e progresso por temporada.
                </div>
              </div>
              <span className={`switch-track ${enableTracking ? 'checked' : ''}`}>
                <span className="switch-thumb" />
              </span>
            </button>
          </div>

          {tab === 'tmdb' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {!tmdbReady ? (
                <div className="alert alert-info">
                  <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span>
                      Para buscar séries, episódios completos, tags festivas automáticas e onde
                      assistir no Brasil direto do <strong>TMDB</strong>, adicione sua chave da API
                      nas Configurações.
                    </span>
                    <div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          onClose();
                          onOpenSettings();
                        }}
                      >
                        <Settings size={14} />
                        Configurar chave do TMDB
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <form onSubmit={handleSearchTmdb} style={{ display: 'flex', gap: 8 }}>
                    <div className="search-box" style={{ flex: 1 }}>
                      <Search size={17} className="search-box-icon" />
                      <input
                        className="input"
                        placeholder="Digite o nome da série (ex: Gilmore Girls)"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={searching}>
                      {searching ? <Loader2 size={17} className="spin" /> : 'Buscar'}
                    </button>
                  </form>

                  {importProgress && (
                    <div className="alert alert-info">
                      <Loader2 size={17} className="spin" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{importProgress}</span>
                    </div>
                  )}

                  {tmdbError && (
                    <div className="alert alert-error">
                      <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{tmdbError}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {results.map((item) => {
                      const year = item.first_air_date ? item.first_air_date.slice(0, 4) : '—';
                      const isImporting = importingId === item.id;
                      return (
                        <div key={item.id} className="episode-editor-card">
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                                {item.name}{' '}
                                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                                  ({year})
                                </span>
                              </div>
                              {item.original_name && item.original_name !== item.name && (
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  {item.original_name}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={Boolean(importingId)}
                              onClick={() => handleImportFromTmdb(item)}
                            >
                              {isImporting ? (
                                <Loader2 size={14} className="spin" />
                              ) : (
                                <Plus size={14} />
                              )}
                              {isImporting ? 'Importando...' : 'Importar'}
                            </button>
                          </div>
                          {item.overview && (
                            <p
                              style={{
                                fontSize: '0.82rem',
                                color: 'var(--text-secondary)',
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {item.overview}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveManual} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label className="field-label" htmlFor="manual-name">
                  Nome da série
                </label>
                <input
                  id="manual-name"
                  className="input"
                  placeholder="Ex: Gilmore Girls"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <span className="field-label">Duração média do episódio</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className={`chip ${duration === '20' ? 'selected' : 'chip-outline'}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => setDuration('20')}
                  >
                    ~20 min (curtos)
                  </button>
                  <button
                    type="button"
                    className={`chip ${duration === '45' ? 'selected' : 'chip-outline'}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => setDuration('45')}
                  >
                    ~45 min (longos)
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label className="field-label" htmlFor="manual-seasons">
                    Temporadas
                  </label>
                  <input
                    id="manual-seasons"
                    type="number"
                    min={1}
                    max={40}
                    className="input"
                    value={seasonsCount}
                    onChange={(e) => setSeasonsCount(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="manual-eps">
                    Episódios / temp.
                  </label>
                  <input
                    id="manual-eps"
                    type="number"
                    min={1}
                    max={120}
                    className="input"
                    value={episodesPerSeason}
                    onChange={(e) => setEpisodesPerSeason(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="manual-genres">
                  Gêneros (separados por vírgula)
                </label>
                <input
                  id="manual-genres"
                  className="input"
                  placeholder="Comédia, Drama, Romance"
                  value={genresText}
                  onChange={(e) => setGenresText(e.target.value)}
                />
              </div>

              <div className="field">
                <span className="field-label">Humores do Dia</span>
                <div className="chip-list">
                  {MOOD_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`chip ${selectedMoods.includes(m.id) ? 'selected' : 'chip-outline'}`}
                      onClick={() => toggleMood(m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Onde assistir no Brasil</span>
                <div className="chip-list">
                  {BR_STREAMING_PLATFORMS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`chip ${selectedPlatforms.includes(p) ? 'selected' : 'chip-outline'}`}
                      onClick={() => togglePlatform(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <input
                    className="input"
                    placeholder="Outra plataforma (opcional)"
                    value={customPlatform}
                    onChange={(e) => setCustomPlatform(e.target.value)}
                  />
                  <button type="button" className="btn btn-secondary" onClick={handleAddCustomPlatform}>
                    Adicionar
                  </button>
                </div>
              </div>

              {manualError && (
                <div className="alert alert-error">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{manualError}</span>
                </div>
              )}

              <button
                id="btn-save-manual-series"
                type="submit"
                className="btn btn-primary btn-primary-lg"
                disabled={savingManual}
              >
                {savingManual ? <Loader2 size={18} className="spin" /> : <Plus size={18} />}
                Adicionar ao catálogo
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
