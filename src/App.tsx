import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Shuffle,
  Library,
  Settings,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { AvatarCircle } from './components/AvatarCircle';
import { ProfileScreen } from './components/ProfileScreen';
import { RandomizerView } from './components/RandomizerView';
import { CatalogView } from './components/CatalogView';
import { SeriesEditorModal } from './components/SeriesEditorModal';
import { AddSeriesModal } from './components/AddSeriesModal';
import { CopyFromProfileModal } from './components/CopyFromProfileModal';
import { SettingsModal } from './components/SettingsModal';
import {
  clearDrawHistory,
  deleteSeries,
  getCurrentSessionProfile,
  getDrawHistory,
  listProfiles,
  listSeriesByProfile,
  recordDraw,
  signOut,
  toggleSeriesActive,
  updateEpisodeQuick,
} from './services/storage';
import type { DrawHistoryItem, Episode, Profile, Series } from './types';

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);

  const [activeTab, setActiveTab] = useState<'randomizer' | 'catalog'>('randomizer');
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [history, setHistory] = useState<DrawHistoryItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [editingSeries, setEditingSeries] = useState<Series | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const loadProfilesAndSession = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [profs, sessionProf] = await Promise.all([
        listProfiles(),
        getCurrentSessionProfile(),
      ]);
      setProfiles(profs);
      setCurrentProfile(sessionProf);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao carregar perfis.');
      setProfiles([]);
      setCurrentProfile(null);
    } finally {
      setLoadingInit(false);
    }
  }, [notify]);

  const loadProfileData = useCallback(
    async (profileId: string) => {
      setLoadingData(true);
      try {
        const [series, hist] = await Promise.all([
          listSeriesByProfile(profileId),
          getDrawHistory(profileId),
        ]);
        setSeriesList(series);
        setHistory(hist);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erro ao carregar seu catálogo.');
      } finally {
        setLoadingData(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadProfilesAndSession();
  }, [loadProfilesAndSession]);

  useEffect(() => {
    if (currentProfile) {
      void loadProfileData(currentProfile.id);
    } else {
      setSeriesList([]);
      setHistory([]);
    }
  }, [currentProfile, loadProfileData]);

  const mySeriesNames = useMemo(
    () => new Set(seriesList.map((s) => s.name.toLowerCase())),
    [seriesList]
  );

  async function handleToggleActive(seriesId: string, nextActive: boolean) {
    setSeriesList((prev) =>
      prev.map((s) => (s.id === seriesId ? { ...s, is_active: nextActive } : s))
    );
    try {
      await toggleSeriesActive(seriesId, nextActive);
      notify(nextActive ? 'Série ativada no sorteio!' : 'Série pausada no sorteio.');
    } catch (err) {
      setSeriesList((prev) =>
        prev.map((s) => (s.id === seriesId ? { ...s, is_active: !nextActive } : s))
      );
      notify(err instanceof Error ? err.message : 'Erro ao alterar status.');
    }
  }

  async function handleDeleteSeries(series: Series) {
    try {
      await deleteSeries(series.id);
      setSeriesList((prev) => prev.filter((s) => s.id !== series.id));
      notify(`"${series.name}" removida do catálogo.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir série.');
    }
  }

  async function handleRecordDraw(
    item: Omit<DrawHistoryItem, 'id' | 'profile_id' | 'drawn_at'>
  ) {
    if (!currentProfile) return;
    try {
      const updated = await recordDraw(currentProfile.id, item);
      setHistory(updated);
    } catch {
      // mantém sorteio na tela mesmo se histórico falhar
    }
  }

  async function handleClearHistory() {
    if (!currentProfile) return;
    try {
      await clearDrawHistory(currentProfile.id);
      setHistory([]);
      notify('Histórico de sorteios limpo!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao limpar histórico.');
    }
  }

  async function handleQuickUpdateEpisode(
    seriesId: string,
    seasonNumber: number,
    episodeNumber: number,
    patch: Partial<Pick<Episode, 'is_supreme_comfort' | 'personal_note'>>
  ) {
    setSeriesList((prev) =>
      prev.map((s) => {
        if (s.id !== seriesId) return s;
        return {
          ...s,
          episodes: s.episodes.map((ep) =>
            ep.season_number === seasonNumber && ep.episode_number === episodeNumber
              ? { ...ep, ...patch }
              : ep
          ),
        };
      })
    );
    try {
      await updateEpisodeQuick(seriesId, seasonNumber, episodeNumber, patch);
      if ('is_supreme_comfort' in patch) {
        notify(
          patch.is_supreme_comfort
            ? 'Marcado como Conforto Supremo ★!'
            : 'Removido de Conforto Supremo.'
        );
      } else {
        notify('Anotação pessoal salva!');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao atualizar episódio.');
    }
  }

  async function handleSignOut() {
    await signOut();
    setCurrentProfile(null);
    setActiveTab('randomizer');
  }

  if (!currentProfile) {
    return (
      <>
        <ProfileScreen
          profiles={profiles}
          loading={loadingInit}
          onAuthenticated={(profile) => {
            setCurrentProfile(profile);
            notify(`Bem-vinda(o) de volta, ${profile.display_name}!`);
          }}
          onProfilesChanged={async () => {
            const profs = await listProfiles();
            setProfiles(profs);
          }}
          onOpenSettings={() => setShowSettingsModal(true)}
        />

        {showSettingsModal && (
          <SettingsModal
            currentProfile={null}
            onClose={() => setShowSettingsModal(false)}
            onConfigSaved={loadProfilesAndSession}
          />
        )}

        {toast && (
          <div className="toast" role="status">
            <CheckCircle2 size={16} color="#C9B3F2" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-group">
          <div className="brand-mark">
            <Sparkles size={19} strokeWidth={2.2} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="brand-title">I Hate It Here</h1>
            <p className="brand-sub">
              {seriesList.filter((s) => s.is_active).length} de {seriesList.length} séries ativas
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button
            id="btn-header-profile"
            type="button"
            className="profile-pill-btn"
            onClick={() => setShowSettingsModal(true)}
            title="Perfil e Configurações"
          >
            <AvatarCircle
              name={currentProfile.display_name}
              color={currentProfile.avatar_color}
              size={28}
            />
            <span>{currentProfile.display_name}</span>
          </button>

          <button
            id="btn-header-settings"
            type="button"
            className="icon-btn"
            onClick={() => setShowSettingsModal(true)}
            aria-label="Configurações"
            title="Conexões e Configurações"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      <main className="app-main">
        {loadingData ? (
          <div
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              padding: '44px 16px',
            }}
          >
            <Loader2 size={28} className="spin" color="var(--primary)" />
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Preparando seu cantinho de séries...
            </p>
          </div>
        ) : activeTab === 'randomizer' ? (
          <RandomizerView
            key={currentProfile.id}
            profileId={currentProfile.id}
            seriesList={seriesList}
            history={history}
            onRecordDraw={handleRecordDraw}
            onClearHistory={handleClearHistory}
            onQuickUpdateEpisode={handleQuickUpdateEpisode}
            onNotify={notify}
          />
        ) : (
          <CatalogView
            seriesList={seriesList}
            onToggleActive={handleToggleActive}
            onEditSeries={(s) => setEditingSeries(s)}
            onDeleteSeries={handleDeleteSeries}
            onOpenAddSeries={() => setShowAddModal(true)}
            onOpenCopyFromProfile={() => setShowCopyModal(true)}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Navegação principal">
        <button
          id="nav-randomizer"
          type="button"
          className={`nav-tab ${activeTab === 'randomizer' ? 'active' : ''}`}
          onClick={() => setActiveTab('randomizer')}
        >
          <Shuffle size={18} />
          <span>Sorteador</span>
        </button>

        <button
          id="nav-catalog"
          type="button"
          className={`nav-tab ${activeTab === 'catalog' ? 'active' : ''}`}
          onClick={() => setActiveTab('catalog')}
        >
          <Library size={18} />
          <span>Catálogo ({seriesList.length})</span>
        </button>
      </nav>

      {editingSeries && (
        <SeriesEditorModal
          series={editingSeries}
          onSaved={(updated) => {
            setSeriesList((prev) =>
              prev
                .map((s) => (s.id === updated.id ? updated : s))
                .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
            );
            notify(`Alterações em "${updated.name}" salvas!`);
          }}
          onClose={() => setEditingSeries(null)}
        />
      )}

      {showAddModal && (
        <AddSeriesModal
          profileId={currentProfile.id}
          onSeriesAdded={(created) => {
            setSeriesList((prev) =>
              [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
            );
            notify(`"${created.name}" adicionada ao catálogo!`);
          }}
          onOpenSettings={() => setShowSettingsModal(true)}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {showCopyModal && (
        <CopyFromProfileModal
          currentProfile={currentProfile}
          allProfiles={profiles}
          mySeriesNames={mySeriesNames}
          onImported={(imported) => {
            setSeriesList((prev) =>
              [...prev, imported].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
            );
            notify(`"${imported.name}" copiada para o seu catálogo!`);
          }}
          onClose={() => setShowCopyModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          currentProfile={currentProfile}
          onClose={() => setShowSettingsModal(false)}
          onConfigSaved={loadProfilesAndSession}
          onCatalogSynced={async () => {
            if (currentProfile) await loadProfileData(currentProfile.id);
          }}
          onSignOut={handleSignOut}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="#C9B3F2" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
