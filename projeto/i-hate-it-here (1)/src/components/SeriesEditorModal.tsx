import { useMemo, useState } from 'react';
import {
  X,
  Star,
  Plus,
  Minus,
  Save,
  Sparkles,
  RefreshCw,
  Loader2,
  Search,
  AlertCircle,
  Wand2,
} from 'lucide-react';
import {
  BR_STREAMING_PLATFORMS,
  FESTIVE_THEMES,
  MOOD_OPTIONS,
} from '../constants/catalog';
import { isTmdbConfigured } from '../services/config';
import { saveSeries } from '../services/storage';
import { fetchFullSeriesFromTmdb, findBestTmdbMatch } from '../services/tmdb';
import { detectFestiveTags } from '../utils/festiveDetector';
import type { DurationCategory, Episode, FestiveTag, MoodTag, Season, Series } from '../types';

interface SeriesEditorModalProps {
  series: Series;
  onSaved: (updated: Series) => void;
  onClose: () => void;
}

export function SeriesEditorModal({ series, onSaved, onClose }: SeriesEditorModalProps) {
  const [tab, setTab] = useState<'info' | 'episodes'>('info');

  const [name, setName] = useState(series.name);
  const [duration, setDuration] = useState<DurationCategory>(series.duration_category);
  const [genresText, setGenresText] = useState(series.genres.join(', '));
  const [moods, setMoods] = useState<MoodTag[]>([...series.moods]);
  const [platforms, setPlatforms] = useState<string[]>([...series.streaming_providers]);
  const [customPlatform, setCustomPlatform] = useState('');

  const [seasons, setSeasons] = useState<Season[]>(
    series.seasons.length > 0
      ? series.seasons.map((s) => ({ ...s }))
      : [{ season_number: 1, episode_count: 1, name: 'Temporada 1' }]
  );
  const [episodes, setEpisodes] = useState<Episode[]>(
    series.episodes.map((e) => ({ ...e, festive_tags: [...e.festive_tags] }))
  );

  const [activeSeason, setActiveSeason] = useState<number>(seasons[0]?.season_number || 1);
  const [epFilter, setEpFilter] = useState<'all' | 'supreme' | 'festive'>('all');
  const [epSearch, setEpSearch] = useState('');

  const [saving, setSaving] = useState(false);
  const [syncingTmdb, setSyncingTmdb] = useState(false);
  const [error, setError] = useState('');
  const [infoBanner, setInfoBanner] = useState('');

  const tmdbReady = isTmdbConfigured();

  // Ajusta o número total de temporadas (adiciona ou remove temporadas e episódios)
  function handleChangeTotalSeasons(nextTotal: number) {
    const safeTotal = Math.max(1, Math.min(40, nextTotal));
    const currentTotal = seasons.length;
    if (safeTotal === currentTotal) return;

    if (safeTotal > currentTotal) {
      const addedSeasons: Season[] = [];
      const addedEpisodes: Episode[] = [];
      for (let s = currentTotal + 1; s <= safeTotal; s++) {
        const defaultCount = 10;
        addedSeasons.push({
          season_number: s,
          episode_count: defaultCount,
          name: `Temporada ${s}`,
        });
        for (let ep = 1; ep <= defaultCount; ep++) {
          addedEpisodes.push({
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
      setSeasons([...seasons, ...addedSeasons]);
      setEpisodes([...episodes, ...addedEpisodes]);
    } else {
      const keptSeasons = seasons.filter((s) => s.season_number <= safeTotal);
      const keptEpisodes = episodes.filter((e) => e.season_number <= safeTotal);
      setSeasons(keptSeasons);
      setEpisodes(keptEpisodes);
      if (activeSeason > safeTotal) {
        setActiveSeason(safeTotal);
      }
    }
  }

  // Edita a quantidade exata de episódios de uma temporada específica
  function handleSeasonEpisodeCountChange(seasonNumber: number, nextCountRaw: number) {
    const nextCount = Math.max(0, Math.min(120, Number.isNaN(nextCountRaw) ? 0 : nextCountRaw));

    setSeasons((prev) =>
      prev.map((s) =>
        s.season_number === seasonNumber ? { ...s, episode_count: nextCount } : s
      )
    );

    setEpisodes((prev) => {
      const others = prev.filter((e) => e.season_number !== seasonNumber);
      const currentSeasonEps = prev
        .filter((e) => e.season_number === seasonNumber && e.episode_number <= nextCount)
        .sort((a, b) => a.episode_number - b.episode_number);

      const existingNums = new Set(currentSeasonEps.map((e) => e.episode_number));
      for (let num = 1; num <= nextCount; num++) {
        if (!existingNums.has(num)) {
          currentSeasonEps.push({
            season_number: seasonNumber,
            episode_number: num,
            title: `Episódio ${num}`,
            synopsis: '',
            festive_tags: [],
            is_supreme_comfort: false,
            personal_note: '',
          });
        }
      }

      currentSeasonEps.sort((a, b) => a.episode_number - b.episode_number);
      return [...others, ...currentSeasonEps].sort(
        (a, b) => a.season_number - b.season_number || a.episode_number - b.episode_number
      );
    });
  }

  function updateEpisodeField(
    seasonNumber: number,
    episodeNumber: number,
    updater: (ep: Episode) => Episode
  ) {
    setEpisodes((prev) =>
      prev.map((e) =>
        e.season_number === seasonNumber && e.episode_number === episodeNumber ? updater(e) : e
      )
    );
  }

  function toggleEpisodeFestiveTag(seasonNumber: number, episodeNumber: number, tag: FestiveTag) {
    updateEpisodeField(seasonNumber, episodeNumber, (ep) => {
      const exists = ep.festive_tags.includes(tag);
      return {
        ...ep,
        festive_tags: exists
          ? ep.festive_tags.filter((t) => t !== tag)
          : [...ep.festive_tags, tag],
      };
    });
  }

  function handleAutoDetectAllFestive() {
    let added = 0;
    setEpisodes((prev) =>
      prev.map((ep) => {
        const detected = detectFestiveTags(
          ep.title,
          ep.synopsis,
          ep.title_en || '',
          ep.synopsis_en || ''
        );
        const merged = Array.from(new Set<FestiveTag>([...ep.festive_tags, ...detected]));
        if (merged.length > ep.festive_tags.length) added += merged.length - ep.festive_tags.length;
        return { ...ep, festive_tags: merged };
      })
    );
    setInfoBanner(
      added > 0
        ? `Detecção automática encontrou ${added} nova(s) marcação(ões) festiva(s)!`
        : 'Todos os títulos e sinopses já estão analisados.'
    );
  }

  async function handleRefreshFromTmdb() {
    setError('');
    setInfoBanner('');
    setSyncingTmdb(true);
    try {
      let tmdbId = series.tmdb_id;
      if (!tmdbId) {
        const match = await findBestTmdbMatch(series.original_name || name);
        if (!match) {
          throw new Error('Série não encontrada automaticamente no TMDB.');
        }
        tmdbId = match.id;
      }

      const imported = await fetchFullSeriesFromTmdb(tmdbId, {
        preferredName: name,
        preferredMoods: moods,
      });

      const prevEpMap = new Map(
        episodes.map((e) => [`${e.season_number}-${e.episode_number}`, e])
      );

      const mergedEpisodes: Episode[] = imported.episodes.map((ep) => {
        const prev = prevEpMap.get(`${ep.season_number}-${ep.episode_number}`);
        if (!prev) return ep;
        return {
          ...ep,
          festive_tags: Array.from(new Set<FestiveTag>([...ep.festive_tags, ...prev.festive_tags])),
          is_supreme_comfort: prev.is_supreme_comfort,
          personal_note: prev.personal_note,
        };
      });

      setDuration(imported.duration_category);
      if (imported.genres.length > 0) setGenresText(imported.genres.join(', '));
      setPlatforms(imported.streaming_providers);
      setSeasons(imported.seasons);
      setEpisodes(mergedEpisodes);
      setActiveSeason(1);
      setInfoBanner(
        `TMDB atualizado! ${imported.seasons.length} temporadas, ${mergedEpisodes.length} episódios e streamings BR carregados. Clique em "Salvar alterações".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar dados do TMDB.');
    } finally {
      setSyncingTmdb(false);
    }
  }

  const visibleEpisodes = useMemo(() => {
    const q = epSearch.trim().toLowerCase();
    return episodes
      .filter((e) => e.season_number === activeSeason)
      .filter((e) => {
        if (epFilter === 'supreme') return e.is_supreme_comfort;
        if (epFilter === 'festive') return e.festive_tags.length > 0;
        return true;
      })
      .filter((e) => {
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.personal_note.toLowerCase().includes(q) ||
          String(e.episode_number).includes(q)
        );
      })
      .sort((a, b) => a.episode_number - b.episode_number);
  }, [episodes, activeSeason, epFilter, epSearch]);

  async function handleSave() {
    setError('');
    if (!name.trim()) {
      setError('O nome da série não pode ficar vazio.');
      return;
    }

    setSaving(true);
    try {
      const genres = genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

      const saved = await saveSeries({
        ...series,
        name: name.trim(),
        duration_category: duration,
        avg_runtime: duration === '20' ? 22 : 43,
        genres: genres.length > 0 ? genres : ['Drama'],
        moods: moods.length > 0 ? moods : ['Conforto & Leveza'],
        streaming_providers: platforms,
        total_seasons: seasons.length,
        seasons,
        episodes,
      });
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={() => !saving && !syncingTmdb && onClose()}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <h3 className="modal-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Editar: {name || series.name}
            </h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {seasons.length} temporadas · {episodes.length} episódios
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={saving || syncingTmdb}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${tab === 'info' ? 'active' : ''}`}
              onClick={() => setTab('info')}
            >
              Dados &amp; Streamings
            </button>
            <button
              id="tab-editor-episodes"
              type="button"
              className={`tab-btn ${tab === 'episodes' ? 'active' : ''}`}
              onClick={() => setTab('episodes')}
            >
              Temporadas &amp; Episódios
            </button>
          </div>

          {infoBanner && (
            <div className="alert alert-success">
              <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{infoBanner}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {tab === 'info' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div className="field">
                <label className="field-label" htmlFor="edit-series-name">
                  Nome da série
                </label>
                <input
                  id="edit-series-name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="field">
                <span className="field-label">Duração média dos episódios</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className={`chip ${duration === '20' ? 'selected' : 'chip-outline'}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => setDuration('20')}
                  >
                    Tenho ~20 min
                  </button>
                  <button
                    type="button"
                    className={`chip ${duration === '45' ? 'selected' : 'chip-outline'}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => setDuration('45')}
                  >
                    Tenho ~45 min
                  </button>
                </div>
              </div>

              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="field-label">Onde assistir (Streamings no Brasil)</span>
                  {platforms.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setPlatforms([])}
                      style={{ fontSize: '0.75rem' }}
                    >
                      Limpar tudo
                    </button>
                  )}
                </div>
                <div className="chip-list">
                  {Array.from(new Set([...BR_STREAMING_PLATFORMS, ...platforms])).map((p) => {
                    const selected = platforms.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        className={`chip ${selected ? 'selected' : 'chip-outline'}`}
                        onClick={() =>
                          setPlatforms((prev) =>
                            selected ? prev.filter((item) => item !== p) : [...prev, p]
                          )
                        }
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <input
                    className="input"
                    placeholder="Adicionar outro streaming..."
                    value={customPlatform}
                    onChange={(e) => setCustomPlatform(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      const clean = customPlatform.trim();
                      if (clean && !platforms.includes(clean)) {
                        setPlatforms((prev) => [...prev, clean]);
                      }
                      setCustomPlatform('');
                    }}
                  >
                    Incluir
                  </button>
                </div>
                {platforms.length === 0 && (
                  <span className="streaming-missing">
                    Sem plataformas selecionadas → exibirá &ldquo;Onde assistir não encontrado&rdquo;.
                  </span>
                )}
              </div>

              <div className="field">
                <span className="field-label">Humores do Dia</span>
                <div className="chip-list">
                  {MOOD_OPTIONS.map((m) => {
                    const active = moods.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`chip ${active ? 'selected' : 'chip-outline'}`}
                        onClick={() =>
                          setMoods((prev) =>
                            active ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                          )
                        }
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="edit-series-genres">
                  Gêneros (separados por vírgula)
                </label>
                <input
                  id="edit-series-genres"
                  className="input"
                  value={genresText}
                  onChange={(e) => setGenresText(e.target.value)}
                />
              </div>

              {tmdbReady && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={syncingTmdb}
                  onClick={handleRefreshFromTmdb}
                >
                  {syncingTmdb ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />}
                  {syncingTmdb
                    ? 'Buscando episódios e streamings no TMDB...'
                    : 'Atualizar episódios e streamings pelo TMDB'}
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Controle de número total de temporadas */}
              <div
                className="card card-compact"
                style={{ background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Total de temporadas</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      Ajuste temporadas e a quantidade exata de episódios abaixo
                    </div>
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleChangeTotalSeasons(seasons.length - 1)}
                      disabled={seasons.length <= 1}
                      aria-label="Remover temporada"
                    >
                      <Minus size={16} />
                    </button>
                    <strong style={{ minWidth: 26, textAlign: 'center', fontSize: '1.05rem' }}>
                      {seasons.length}
                    </strong>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleChangeTotalSeasons(seasons.length + 1)}
                      aria-label="Adicionar temporada"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                {/* Grade editável de episódios por temporada */}
                <div className="season-count-grid">
                  {seasons.map((s) => (
                    <label key={s.season_number} className="season-count-box">
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--badge-text)' }}>
                        Temp. {s.season_number}
                      </span>
                      <input
                        id={`season-count-${s.season_number}`}
                        type="number"
                        min={0}
                        max={120}
                        className="season-count-input"
                        value={s.episode_count}
                        onChange={(e) =>
                          handleSeasonEpisodeCountChange(s.season_number, Number(e.target.value))
                        }
                        aria-label={`Quantidade de episódios da temporada ${s.season_number}`}
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Seleção de temporada para editar episódios */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="field-label">Episódios por temporada</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleAutoDetectAllFestive}
                  >
                    <Wand2 size={14} />
                    Auto-detectar festivos
                  </button>
                </div>

                <div className="season-pills-scroll">
                  {seasons.map((s) => (
                    <button
                      key={s.season_number}
                      type="button"
                      className={`chip ${activeSeason === s.season_number ? 'selected' : 'chip-outline'}`}
                      onClick={() => setActiveSeason(s.season_number)}
                    >
                      T{s.season_number} ({s.episode_count})
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <div className="search-box" style={{ flex: 1, minWidth: 160 }}>
                    <Search size={15} className="search-box-icon" />
                    <input
                      className="input"
                      style={{ paddingTop: 8, paddingBottom: 8, fontSize: '0.86rem' }}
                      placeholder="Buscar episódio ou nota..."
                      value={epSearch}
                      onChange={(e) => setEpSearch(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      className={`chip ${epFilter === 'all' ? 'selected' : 'chip-outline'}`}
                      style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                      onClick={() => setEpFilter('all')}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      className={`chip ${epFilter === 'supreme' ? 'selected' : 'chip-outline'}`}
                      style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                      onClick={() => setEpFilter('supreme')}
                    >
                      ★ Favoritos
                    </button>
                    <button
                      type="button"
                      className={`chip ${epFilter === 'festive' ? 'selected' : 'chip-outline'}`}
                      style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                      onClick={() => setEpFilter('festive')}
                    >
                      Festivos
                    </button>
                  </div>
                </div>

                {visibleEpisodes.length === 0 ? (
                  <div className="empty-state" style={{ padding: 20 }}>
                    <p style={{ fontSize: '0.85rem' }}>
                      Nenhum episódio encontrado para este filtro na Temporada {activeSeason}.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {visibleEpisodes.map((ep) => (
                      <div
                        key={`${ep.season_number}-${ep.episode_number}`}
                        className={`episode-editor-card ${ep.is_supreme_comfort ? 'is-supreme' : ''}`}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span className="badge">
                            T{String(ep.season_number).padStart(2, '0')}E
                            {String(ep.episode_number).padStart(2, '0')}
                          </span>

                          <button
                            type="button"
                            className={`star-btn ${ep.is_supreme_comfort ? 'active' : ''}`}
                            onClick={() =>
                              updateEpisodeField(ep.season_number, ep.episode_number, (cur) => ({
                                ...cur,
                                is_supreme_comfort: !cur.is_supreme_comfort,
                              }))
                            }
                          >
                            <Star
                              size={14}
                              fill={ep.is_supreme_comfort ? '#D69E14' : 'none'}
                              color={ep.is_supreme_comfort ? '#B88408' : 'currentColor'}
                            />
                            {ep.is_supreme_comfort ? 'Conforto Supremo' : 'Marcar favorito'}
                          </button>
                        </div>

                        <input
                          className="input"
                          style={{ padding: '8px 11px', fontSize: '0.88rem', fontWeight: 600 }}
                          value={ep.title}
                          onChange={(e) =>
                            updateEpisodeField(ep.season_number, ep.episode_number, (cur) => ({
                              ...cur,
                              title: e.target.value,
                            }))
                          }
                          placeholder="Título do episódio"
                        />

                        <input
                          className="input"
                          style={{ padding: '8px 11px', fontSize: '0.83rem' }}
                          value={ep.personal_note}
                          onChange={(e) =>
                            updateEpisodeField(ep.season_number, ep.episode_number, (cur) => ({
                              ...cur,
                              personal_note: e.target.value,
                            }))
                          }
                          placeholder="Anotação pessoal (ex: Episódio musical, Muito engraçado, Cena icônica)"
                        />

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                          <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            Temas:
                          </span>
                          {FESTIVE_THEMES.map((tag) => {
                            const has = ep.festive_tags.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                className={`chip ${has ? 'selected' : 'chip-outline'}`}
                                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                                onClick={() =>
                                  toggleEpisodeFestiveTag(ep.season_number, ep.episode_number, tag)
                                }
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button
            id="btn-save-series-edits"
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving || syncingTmdb}
          >
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            Salvar alterações
          </button>
        </div>
      </div>
    </div>
  );
}
