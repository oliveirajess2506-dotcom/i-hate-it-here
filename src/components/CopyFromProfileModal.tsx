import { useEffect, useMemo, useState } from 'react';
import { X, Search, Copy, Check, Loader2, Sparkles, Users } from 'lucide-react';
import { AvatarCircle } from './AvatarCircle';
import { copySeriesFromProfile, listSeriesByProfile } from '../services/storage';
import type { Profile, Series } from '../types';

interface CopyFromProfileModalProps {
  currentProfile: Profile;
  allProfiles: Profile[];
  mySeriesNames: Set<string>;
  onImported: (series: Series) => void;
  onClose: () => void;
}

export function CopyFromProfileModal({
  currentProfile,
  allProfiles,
  mySeriesNames,
  onImported,
  onClose,
}: CopyFromProfileModalProps) {
  const otherProfiles = useMemo(
    () => allProfiles.filter((p) => p.id !== currentProfile.id),
    [allProfiles, currentProfile.id]
  );

  const [selectedProfileId, setSelectedProfileId] = useState<string>(otherProfiles[0]?.id || '');
  const [sourceSeries, setSourceSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [copiedIds, setCopiedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!selectedProfileId) {
      setSourceSeries([]);
      return;
    }
    let active = true;
    setLoading(true);
    listSeriesByProfile(selectedProfileId)
      .then((list) => {
        if (active) setSourceSeries(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedProfileId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sourceSeries;
    return sourceSeries.filter((s) => s.name.toLowerCase().includes(q));
  }, [sourceSeries, search]);

  async function handleCopy(series: Series) {
    setCopyingId(series.id);
    try {
      const imported = await copySeriesFromProfile(series, currentProfile.id);
      setCopiedIds((prev) => new Set(prev).add(series.id));
      onImported(imported);
    } finally {
      setCopyingId(null);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">Copiar série de outro perfil</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Importa já com ajustes de temporadas, episódios e tags festivas
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {otherProfiles.length === 0 ? (
            <div className="empty-state">
              <Users size={30} color="var(--primary)" />
              <strong style={{ color: 'var(--text-primary)' }}>
                Nenhum outro perfil cadastrado ainda
              </strong>
              <p style={{ fontSize: '0.85rem', maxWidth: 320 }}>
                Crie outro perfil na tela inicial (até 10 perfis) para compartilhar e copiar séries
                com um clique entre vocês.
              </p>
            </div>
          ) : (
            <>
              <div className="field">
                <span className="field-label">Escolha o perfil para explorar</span>
                <div className="season-pills-scroll">
                  {otherProfiles.map((p) => {
                    const active = p.id === selectedProfileId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`chip ${active ? 'selected' : 'chip-outline'}`}
                        onClick={() => setSelectedProfileId(p.id)}
                        style={{ paddingLeft: 6 }}
                      >
                        <AvatarCircle name={p.display_name} color={p.avatar_color} size={24} />
                        <span>{p.display_name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="search-box">
                <Search size={17} className="search-box-icon" />
                <input
                  className="input"
                  placeholder="Filtrar séries deste perfil..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 28 }}>
                  <Loader2 size={24} className="spin" color="var(--primary)" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="empty-state">
                  <p style={{ fontSize: '0.86rem' }}>Nenhuma série encontrada neste perfil.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {filtered.map((s) => {
                    const alreadyMine =
                      mySeriesNames.has(s.name.toLowerCase()) || copiedIds.has(s.id);
                    const festiveCount = s.episodes.filter((e) => e.festive_tags.length > 0).length;

                    return (
                      <div key={s.id} className="episode-editor-card">
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: 10,
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{s.name}</div>
                            <div className="series-meta-row">
                              <span className="badge badge-soft">
                                {s.total_seasons} temp · {s.episodes.length} eps
                              </span>
                              <span className="badge">~{s.duration_category} min</span>
                              {festiveCount > 0 && (
                                <span className="badge badge-festive">
                                  <Sparkles size={11} />
                                  {festiveCount} {festiveCount === 1 ? 'festivo' : 'festivos'}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            className={`btn btn-sm ${alreadyMine ? 'btn-secondary' : 'btn-primary'}`}
                            disabled={copyingId === s.id}
                            onClick={() => handleCopy(s)}
                          >
                            {copyingId === s.id ? (
                              <Loader2 size={14} className="spin" />
                            ) : alreadyMine ? (
                              <Check size={14} />
                            ) : (
                              <Copy size={14} />
                            )}
                            {copiedIds.has(s.id)
                              ? 'Importada!'
                              : alreadyMine
                                ? 'Copiar novamente'
                                : 'Importar'}
                          </button>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {s.streaming_providers.length > 0 ? (
                            s.streaming_providers.map((p) => (
                              <span key={p} className="badge">
                                {p}
                              </span>
                            ))
                          ) : (
                            <span className="streaming-missing">Onde assistir não encontrado</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
