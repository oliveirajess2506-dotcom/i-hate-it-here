import { useState } from 'react';
import {
  Sparkles,
  Clock,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  X,
  EyeOff,
  Clapperboard,
  RotateCcw,
} from 'lucide-react';
import {
  MARATHON_DURATION_PRESETS,
  MARATHON_THEMES,
  formatDurationMinutes,
  type MarathonCandidatePool,
} from '../utils/marathonEngine';
import type {
  MarathonDurationPreset,
  MarathonThemeId,
  Series,
} from '../types';

interface MarathonModePanelProps {
  activeSeries: Series[];
  themeId: MarathonThemeId;
  onSelectTheme: (themeId: MarathonThemeId) => void;
  customThemeQuery: string;
  onChangeCustomThemeQuery: (value: string) => void;
  durationPreset: MarathonDurationPreset;
  onSelectDurationPreset: (preset: MarathonDurationPreset) => void;
  customHours: number;
  customMinutes: number;
  onChangeCustomHours: (hours: number) => void;
  onChangeCustomMinutes: (minutes: number) => void;
  effectiveTargetMinutes: number;
  excludeWatched: boolean;
  onToggleExcludeWatched: () => void;
  watchedCount: number;
  onClearWatched: () => void;
  excludedSeriesIds: Set<string>;
  onToggleExcludeSeries: (seriesId: string) => void;
  onClearExcludedSeries: () => void;
  candidatePool: MarathonCandidatePool;
  errorNotice: string;
  onGenerateMarathon: () => void;
}

export function MarathonModePanel({
  activeSeries,
  themeId,
  onSelectTheme,
  customThemeQuery,
  onChangeCustomThemeQuery,
  durationPreset,
  onSelectDurationPreset,
  customHours,
  customMinutes,
  onChangeCustomHours,
  onChangeCustomMinutes,
  effectiveTargetMinutes,
  excludeWatched,
  onToggleExcludeWatched,
  watchedCount,
  onClearWatched,
  excludedSeriesIds,
  onToggleExcludeSeries,
  onClearExcludedSeries,
  candidatePool,
  errorNotice,
  onGenerateMarathon,
}: MarathonModePanelProps) {
  const [seriesFilterOpen, setSeriesFilterOpen] = useState(false);
  const [seriesSearch, setSeriesSearch] = useState('');
  const [confirmClearWatched, setConfirmClearWatched] = useState(false);

  const filteredActiveSeries = activeSeries.filter((s) => {
    const q = seriesSearch.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || (s.original_name || '').toLowerCase().includes(q);
  });

  const includedCount = activeSeries.length - excludedSeriesIds.size;

  return (
    <div className="marathon-config">
      {/* 1. Escolha da temática */}
      <div className="marathon-section">
        <div className="marathon-section-header">
          <span className="field-label">1. Escolha a temática da maratona</span>
          <span className="marathon-mini-meta">
            {themeId === 'custom' && !customThemeQuery.trim()
              ? 'Digite um assunto'
              : `${candidatePool.candidates.length} ${
                  candidatePool.candidates.length === 1 ? 'ep' : 'eps'
                } em ${candidatePool.bySeries.size} ${
                  candidatePool.bySeries.size === 1 ? 'série' : 'séries'
                }`}
          </span>
        </div>

        <div className="chip-list" role="group" aria-label="Temáticas predefinidas">
          {MARATHON_THEMES.map((theme) => (
            <button
              key={theme.id}
              id={`marathon-theme-${theme.id}`}
              type="button"
              className={`chip ${themeId === theme.id ? 'selected' : ''}`}
              onClick={() => onSelectTheme(theme.id)}
              title={theme.shortHint}
            >
              {theme.label}
            </button>
          ))}

          <button
            id="marathon-theme-custom"
            type="button"
            className={`chip ${themeId === 'custom' ? 'selected' : 'chip-outline'}`}
            onClick={() => onSelectTheme('custom')}
          >
            <Sparkles size={13} />
            Tema personalizado
          </button>
        </div>

        {themeId === 'custom' && (
          <div className="marathon-custom-theme-box">
            <label htmlFor="marathon-custom-query" className="field-label">
              Qual assunto você deseja encontrar nos episódios?
            </label>
            <div className="search-box">
              <Search size={16} className="search-box-icon" />
              <input
                id="marathon-custom-query"
                type="text"
                className="input"
                placeholder='Ex: "Quero uma maratona de episódios em que os personagens viajam"'
                value={customThemeQuery}
                onChange={(e) => onChangeCustomThemeQuery(e.target.value)}
              />
            </div>
            <p className="marathon-hint-text">
              A busca analisa apenas títulos, sinopses, tags e anotações reais do seu catálogo.
            </p>
          </div>
        )}
      </div>

      {/* 2. Escolha da duração */}
      <div className="marathon-section">
        <div className="marathon-section-header">
          <span className="field-label">2. Quanto tempo você tem disponível?</span>
          <span className="marathon-mini-meta">
            <Clock size={12} />
            Meta: {formatDurationMinutes(effectiveTargetMinutes)}
          </span>
        </div>

        <div className="marathon-duration-grid" role="group" aria-label="Duração da maratona">
          {MARATHON_DURATION_PRESETS.map((preset) => (
            <button
              key={preset.value}
              id={`marathon-dur-${preset.value}`}
              type="button"
              className={`marathon-dur-pill ${durationPreset === preset.value ? 'active' : ''}`}
              onClick={() => onSelectDurationPreset(preset.value)}
            >
              {preset.label}
            </button>
          ))}
          <button
            id="marathon-dur-custom"
            type="button"
            className={`marathon-dur-pill ${durationPreset === 'custom' ? 'active' : ''}`}
            onClick={() => onSelectDurationPreset('custom')}
          >
            Personalizado
          </button>
        </div>

        {durationPreset === 'custom' && (
          <div className="marathon-custom-duration-row">
            <div className="marathon-time-field">
              <label htmlFor="marathon-custom-hours" className="field-label">
                Horas
              </label>
              <input
                id="marathon-custom-hours"
                type="number"
                min={0}
                max={24}
                className="input"
                value={customHours}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  onChangeCustomHours(Number.isNaN(val) ? 0 : Math.max(0, Math.min(24, val)));
                }}
              />
            </div>
            <div className="marathon-time-field">
              <label htmlFor="marathon-custom-minutes" className="field-label">
                Minutos
              </label>
              <input
                id="marathon-custom-minutes"
                type="number"
                min={0}
                max={59}
                step={5}
                className="input"
                value={customMinutes}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  onChangeCustomMinutes(Number.isNaN(val) ? 0 : Math.max(0, Math.min(59, val)));
                }}
              />
            </div>
            <div className="marathon-time-preview">
              <span>Total</span>
              <strong>{formatDurationMinutes(effectiveTargetMinutes)}</strong>
            </div>
          </div>
        )}
      </div>

      {/* 3. Filtros inteligentes */}
      <div className="marathon-filters-card">
        <div className="marathon-filter-row">
          <button
            id="marathon-toggle-watched"
            type="button"
            role="switch"
            aria-checked={excludeWatched}
            className="marathon-switch-row"
            onClick={onToggleExcludeWatched}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <EyeOff size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
              <div style={{ textAlign: 'left' }}>
                <div className="marathon-filter-title">Excluir episódios já assistidos</div>
                <div className="marathon-filter-sub">
                  {watchedCount === 0
                    ? 'Nenhum episódio marcado como assistido neste perfil'
                    : `${watchedCount} ${
                        watchedCount === 1 ? 'episódio marcado' : 'episódios marcados'
                      } como assistido`}
                </div>
              </div>
            </div>
            <span className={`switch-track ${excludeWatched ? 'checked' : ''}`}>
              <span className="switch-thumb" />
            </span>
          </button>

          {watchedCount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              {confirmClearWatched ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    Limpar assistidos?
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    style={{ minHeight: 26, padding: '3px 9px', fontSize: '0.72rem' }}
                    onClick={() => {
                      onClearWatched();
                      setConfirmClearWatched(false);
                    }}
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ minHeight: 26, padding: '3px 8px', fontSize: '0.72rem' }}
                    onClick={() => setConfirmClearWatched(false)}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ minHeight: 26, padding: '3px 8px', fontSize: '0.73rem' }}
                  onClick={() => setConfirmClearWatched(true)}
                >
                  <RotateCcw size={12} />
                  Limpar marcações de assistidos
                </button>
              )}
            </div>
          )}
        </div>

        <div className="divider" />

        {/* Excluir séries específicas */}
        <div>
          <button
            id="marathon-toggle-series-filter"
            type="button"
            className="marathon-accordion-btn"
            onClick={() => setSeriesFilterOpen((o) => !o)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={15} color="var(--primary)" />
              <span className="marathon-filter-title">Excluir séries específicas</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="badge badge-soft" style={{ fontSize: '0.72rem' }}>
                {excludedSeriesIds.size === 0
                  ? `${activeSeries.length} incluídas`
                  : `${excludedSeriesIds.size} excluída${excludedSeriesIds.size > 1 ? 's' : ''}`}
              </span>
              {seriesFilterOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </button>

          {seriesFilterOpen && (
            <div className="marathon-series-picker">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="marathon-hint-text">
                  Toque em uma série para excluí-la desta maratona ({includedCount} de {activeSeries.length} ativas incluídas).
                </span>
                {excludedSeriesIds.size > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ minHeight: 28, padding: '4px 8px', fontSize: '0.74rem' }}
                    onClick={onClearExcludedSeries}
                  >
                    Incluir todas
                  </button>
                )}
              </div>

              {activeSeries.length > 6 && (
                <div className="search-box">
                  <Search size={15} className="search-box-icon" />
                  <input
                    type="text"
                    className="input"
                    style={{ padding: '8px 12px 8px 36px', fontSize: '0.84rem' }}
                    placeholder="Filtrar séries ativas..."
                    value={seriesSearch}
                    onChange={(e) => setSeriesSearch(e.target.value)}
                  />
                </div>
              )}

              <div className="marathon-series-chips">
                {filteredActiveSeries.map((s) => {
                  const isExcluded = excludedSeriesIds.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`marathon-series-chip ${isExcluded ? 'excluded' : ''}`}
                      onClick={() => onToggleExcludeSeries(s.id)}
                      title={isExcluded ? 'Clique para incluir novamente' : 'Clique para excluir da maratona'}
                    >
                      {isExcluded ? <X size={12} /> : <Check size={12} />}
                      <span>{s.name}</span>
                    </button>
                  );
                })}
                {filteredActiveSeries.length === 0 && (
                  <span className="marathon-hint-text">Nenhuma série ativa encontrada nessa busca.</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {errorNotice && <div className="alert alert-warn">{errorNotice}</div>}

      <button
        id="btn-draw-marathon"
        type="button"
        className="btn btn-primary btn-primary-lg"
        onClick={onGenerateMarathon}
      >
        <Clapperboard size={19} />
        Montar Maratona Temática
      </button>
    </div>
  );
}
