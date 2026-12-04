import { useState, type FormEvent } from 'react';
import {
  X,
  Database,
  Film,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
  Trash2,
} from 'lucide-react';
import {
  clearAppConfig,
  getAppConfig,
  isSupabaseConfigured,
  isTmdbConfigured,
  saveAppConfig,
} from '../services/config';
import { resetSupabaseClient, syncCatalogWithTmdb } from '../services/storage';
import type { Profile, SyncProgress } from '../types';

interface SettingsModalProps {
  currentProfile: Profile | null;
  onClose: () => void;
  onConfigSaved: () => Promise<void>;
  onCatalogSynced?: () => Promise<void>;
  onSignOut?: () => void;
}

export function SettingsModal({
  currentProfile,
  onClose,
  onConfigSaved,
  onCatalogSynced,
  onSignOut,
}: SettingsModalProps) {
  const initial = getAppConfig();
  const [supabaseUrl, setSupabaseUrl] = useState(initial.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(initial.supabaseAnonKey);
  const [tmdbApiKey, setTmdbApiKey] = useState(initial.tmdbApiKey);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);
  const [syncSummary, setSyncSummary] = useState('');

  const supabaseActive = isSupabaseConfigured({ supabaseUrl, supabaseAnonKey, tmdbApiKey });
  const tmdbActive = isTmdbConfigured({ supabaseUrl, supabaseAnonKey, tmdbApiKey });

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');
    try {
      saveAppConfig({ supabaseUrl, supabaseAnonKey, tmdbApiKey });
      resetSupabaseClient();
      await onConfigSaved();
      setSavedMsg('Configurações salvas e aplicadas com sucesso!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao aplicar configurações.');
    }
  }

  async function handleResetConfig() {
    clearAppConfig();
    resetSupabaseClient();
    const fresh = getAppConfig();
    setSupabaseUrl(fresh.supabaseUrl);
    setSupabaseAnonKey(fresh.supabaseAnonKey);
    setTmdbApiKey(fresh.tmdbApiKey);
    await onConfigSaved();
    setSavedMsg('Credenciais locais limpas. Usando variáveis .env (se houver) ou modo local.');
  }

  async function handleSyncTmdb() {
    if (!currentProfile) return;
    setErrorMsg('');
    setSyncSummary('');
    setSyncing(true);
    try {
      saveAppConfig({ supabaseUrl, supabaseAnonKey, tmdbApiKey });
      const result = await syncCatalogWithTmdb(currentProfile.id, (progress) => {
        setSyncProgress(progress);
      });
      if (onCatalogSynced) await onCatalogSynced();
      const failText =
        result.failedNames.length > 0
          ? ` Não encontradas: ${result.failedNames.join(', ')}.`
          : '';
      setSyncSummary(
        `Sincronização concluída! ${result.syncedCount} séries atualizadas com episódios, detecção festiva e streamings do Brasil.${failText}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao sincronizar com TMDB.');
    } finally {
      setSyncing(false);
      setSyncProgress(null);
    }
  }

  return (
    <div className="modal-backdrop" onClick={() => !syncing && onClose()}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Conexões &amp; Configurações</h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={syncing}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className={`badge ${supabaseActive ? 'badge-success' : 'badge-soft'}`}>
              <Database size={13} />
              {supabaseActive ? 'Supabase configurado' : 'Modo Local ativo'}
            </span>
            <span className={`badge ${tmdbActive ? 'badge-success' : 'badge-soft'}`}>
              <Film size={13} />
              {tmdbActive ? 'TMDB configurado' : 'TMDB não configurado'}
            </span>
          </div>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="cfg-supabase-url">
                Supabase Project URL (VITE_SUPABASE_URL)
              </label>
              <input
                id="cfg-supabase-url"
                className="input"
                placeholder="https://seu-projeto.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="cfg-supabase-key">
                Supabase Anon Public Key (VITE_SUPABASE_ANON_KEY)
              </label>
              <input
                id="cfg-supabase-key"
                type="password"
                className="input"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="cfg-tmdb-key">
                TMDB API Key v3 ou Token v4 (VITE_TMDB_API_KEY)
              </label>
              <input
                id="cfg-tmdb-key"
                type="password"
                className="input"
                placeholder="Cole sua chave da API do TMDB"
                value={tmdbApiKey}
                onChange={(e) => setTmdbApiKey(e.target.value)}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Usada para buscar episódios completos (PT-BR e EN-US), detectar especiais de
                Natal/Halloween/Ação de Graças e consultar onde assistir no Brasil.
              </span>
            </div>

            {savedMsg && (
              <div className="alert alert-success">
                <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{savedMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="alert alert-error">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Salvar conexões
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleResetConfig}
                title="Limpar credenciais salvas no navegador"
              >
                <Trash2 size={16} />
                Limpar
              </button>
            </div>
          </form>

          {currentProfile && (
            <>
              <div className="divider" />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h4 style={{ fontSize: '0.94rem' }}>Sincronização completa com TMDB</h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Puxa do TMDB todos os episódios, sinopses, classificação automática de episódios
                  festivos e plataformas de streaming no Brasil para todas as séries de{' '}
                  <strong>{currentProfile.display_name}</strong> (mantendo seus favoritos ★ e
                  anotações).
                </p>

                {syncProgress && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--badge-text)',
                      }}
                    >
                      <span>{syncProgress.currentSeriesName}</span>
                      <span>
                        {syncProgress.current} / {syncProgress.total}
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.round((syncProgress.current / Math.max(1, syncProgress.total)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {syncSummary && (
                  <div className="alert alert-success">
                    <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{syncSummary}</span>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={syncing || !tmdbActive}
                  onClick={handleSyncTmdb}
                >
                  {syncing ? <Loader2 size={17} className="spin" /> : <RefreshCw size={17} />}
                  {syncing ? 'Sincronizando catálogo com TMDB...' : 'Sincronizar catálogo com TMDB'}
                </button>
              </div>
            </>
          )}

          {currentProfile && onSignOut && (
            <>
              <div className="divider" />
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
              >
                <LogOut size={17} />
                Trocar de perfil / Sair
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
