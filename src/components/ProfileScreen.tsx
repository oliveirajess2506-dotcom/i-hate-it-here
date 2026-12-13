import { useState, type FormEvent } from 'react';
import {
  Sparkles,
  Plus,
  Lock,
  Settings,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { AvatarCircle } from './AvatarCircle';
import { AVATAR_COLORS, MAX_PROFILES } from '../constants/catalog';
import { isSupabaseConfigured, isTmdbConfigured } from '../services/config';
import { createProfile, normalizeUsername, signInProfile } from '../services/storage';
import type { Profile } from '../types';

interface ProfileScreenProps {
  profiles: Profile[];
  loading: boolean;
  loadError?: string | null;
  onRetry?: () => Promise<void>;
  onAuthenticated: (profile: Profile) => void;
  onProfilesChanged: () => Promise<void>;
  onOpenSettings: () => void;
}

export function ProfileScreen({
  profiles,
  loading,
  loadError,
  onRetry,
  onAuthenticated,
  onProfilesChanged,
  onOpenSettings,
}: ProfileScreenProps) {
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [directLoginOpen, setDirectLoginOpen] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newColor, setNewColor] = useState(AVATAR_COLORS[0].bg);
  const [seedJessica, setSeedJessica] = useState(false);
  const [createError, setCreateError] = useState('');

  const supabaseActive = isSupabaseConfigured();
  const tmdbActive = isTmdbConfigured();
  const canCreateMore = profiles.length < MAX_PROFILES;

  function openProfileLogin(profile: Profile) {
    setDirectLoginOpen(false);
    setSelectedProfile(profile);
    setLoginUsername(profile.username);
    setLoginPin('');
    setLoginError('');
  }

  function openDirectLogin() {
    setSelectedProfile(null);
    setDirectLoginOpen(true);
    setLoginUsername('');
    setLoginPin('');
    setLoginError('');
  }

  function openManualCreate(presetJessica = false) {
    setShowCreateModal(true);
    setCreateError('');
    if (presetJessica) {
      setNewName('Jéssica');
      setNewUsername('jessica');
      setNewPin('1234');
      setNewColor(AVATAR_COLORS[0].bg);
      setSeedJessica(true);
    } else {
      setNewName('');
      setNewUsername('');
      setNewPin('');
      setNewColor(AVATAR_COLORS[profiles.length % AVATAR_COLORS.length].bg);
      setSeedJessica(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      const profile = await signInProfile(loginUsername, loginPin);
      onAuthenticated(profile);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateError('');
    setSubmitting(true);
    try {
      const created = await createProfile({
        displayName: newName,
        username: newUsername || normalizeUsername(newName),
        pin: newPin,
        avatarColor: newColor,
        seedJessicaCatalog: seedJessica,
      });
      await onProfilesChanged();
      setShowCreateModal(false);
      onAuthenticated(created);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erro ao criar perfil.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="profile-screen">
      <div className="profile-hero">
        <div className="profile-hero-badge">
          <Sparkles size={28} strokeWidth={2.2} />
        </div>
        <h1>I Hate It Here</h1>
        <p>
          Seu cantinho acolhedor para organizar e sortear episódios das suas séries de conforto.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 4 }}>
          <span
            className={`badge ${
              loadError
                ? 'badge-muted'
                : supabaseActive
                  ? 'badge-success'
                  : 'badge-soft'
            }`}
            style={
              loadError
                ? { background: 'var(--danger-bg)', color: 'var(--danger-text)' }
                : undefined
            }
          >
            {loadError
              ? 'Falha ao conectar Supabase'
              : supabaseActive
                ? 'Supabase conectado'
                : 'Modo pré-visualização local'}
          </span>
          <span className={`badge ${tmdbActive ? 'badge-success' : 'badge-soft'}`}>
            {tmdbActive ? 'TMDB conectado' : 'TMDB opcional'}
          </span>
          {!loadError && (
            <span className="badge">
              {profiles.length} / {MAX_PROFILES} perfis
            </span>
          )}
        </div>
      </div>

      <section className="card" aria-label="Seleção de perfis">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.05rem' }}>Quem vai assistir agora?</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Cada perfil tem catálogo, notas e histórico independentes.
            </p>
          </div>
          <button
            id="btn-open-connection-settings"
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="Configurar Supabase e TMDB"
            aria-label="Configurar Supabase e TMDB"
          >
            <Settings size={18} />
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '28px 0' }}>
            <Loader2 size={26} className="spin" color="var(--primary)" />
          </div>
        ) : loadError ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="alert alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong>Não foi possível carregar os perfis do Supabase.</strong>
                <span style={{ fontSize: '0.8rem' }}>{loadError}</span>
                <span style={{ fontSize: '0.78rem', opacity: 0.9 }}>
                  Seus dados não foram apagados. Projetos gratuitos do Supabase pausam
                  automaticamente após 7 dias sem uso — basta reativar o projeto no painel do
                  Supabase (<strong>Restore project</strong>) ou verificar sua conexão e tentar
                  novamente.
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {onRetry && (
                <button
                  id="btn-retry-profiles"
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => void onRetry()}
                >
                  <RefreshCw size={16} />
                  Tentar novamente
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline"
                onClick={openDirectLogin}
              >
                <Lock size={15} />
                Entrar com usuário e PIN
              </button>
            </div>
          </div>
        ) : (
          <>
            {profiles.length === 0 && supabaseActive && (
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Nenhum perfil listado neste banco Supabase.</strong> Se você já tem um
                  perfil cadastrado, entre direto com usuário e PIN ou recarregue a conexão. Caso
                  seja um banco novo, crie o perfil principal <strong>Jéssica</strong>.
                  <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={openDirectLogin}
                    >
                      <Lock size={14} />
                      Entrar com usuário e PIN
                    </button>
                    {onRetry && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => void onRetry()}
                      >
                        <RefreshCw size={14} />
                        Recarregar perfis
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openManualCreate(true)}
                    >
                      <Plus size={15} />
                      Criar perfil Jéssica (29 séries)
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="profiles-grid">
              {profiles.map((profile) => (
                <button
                  key={profile.id}
                  id={`profile-card-${profile.username}`}
                  type="button"
                  className="profile-card"
                  onClick={() => openProfileLogin(profile)}
                >
                  <AvatarCircle name={profile.display_name} color={profile.avatar_color} size={58} />
                  <div>
                    <div className="profile-card-name">{profile.display_name}</div>
                    <div className="profile-card-handle">@{profile.username}</div>
                  </div>
                </button>
              ))}

              {canCreateMore && (
                <button
                  id="btn-new-profile"
                  type="button"
                  className="profile-card profile-card-add"
                  onClick={() => openManualCreate(false)}
                >
                  <span
                    className="avatar-circle"
                    style={{
                      width: 58,
                      height: 58,
                      backgroundColor: 'var(--badge-bg)',
                      color: 'var(--badge-text)',
                    }}
                  >
                    <Plus size={26} />
                  </span>
                  <div>
                    <div className="profile-card-name" style={{ color: 'var(--badge-text)' }}>
                      Novo perfil
                    </div>
                    <div className="profile-card-handle">
                      Restam {MAX_PROFILES - profiles.length} vagas
                    </div>
                  </div>
                </button>
              )}
            </div>

            {!supabaseActive && (
              <div className="alert alert-info" style={{ marginTop: 16 }}>
                <KeyRound size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Perfil <strong>Jéssica</strong> pré-cadastrado com todas as 29 séries! PIN padrão
                  de demonstração: <strong>1234</strong>.
                </span>
              </div>
            )}
          </>
        )}
      </section>

      <div style={{ textAlign: 'center' }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onOpenSettings}
          style={{ color: 'var(--text-secondary)' }}
        >
          <Settings size={15} />
          Configurar conexão Supabase &amp; API TMDB
        </button>
      </div>

      {/* Modal de Login com PIN / Senha */}
      {(selectedProfile || directLoginOpen) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (submitting) return;
            setSelectedProfile(null);
            setDirectLoginOpen(false);
          }}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {selectedProfile ? (
                  <>
                    <AvatarCircle
                      name={selectedProfile.display_name}
                      color={selectedProfile.avatar_color}
                      size={36}
                    />
                    <div>
                      <h3 className="modal-title">Entrar como {selectedProfile.display_name}</h3>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        @{selectedProfile.username}
                      </p>
                    </div>
                  </>
                ) : (
                  <div>
                    <h3 className="modal-title">Entrar com usuário e PIN</h3>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Acesse sua conta já cadastrada no Supabase
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setSelectedProfile(null);
                  setDirectLoginOpen(false);
                }}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="modal-body">
              <div className="field">
                <label className="field-label" htmlFor="login-username">
                  Usuário
                </label>
                <input
                  id="login-username"
                  className="input"
                  placeholder="Ex: jessica"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  autoFocus={!selectedProfile}
                  autoComplete="username"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="login-pin">
                  Senha ou PIN
                </label>
                <input
                  id="login-pin"
                  type="password"
                  className="input"
                  placeholder="Digite sua senha ou PIN"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  autoFocus={Boolean(selectedProfile)}
                  autoComplete="current-password"
                  required
                />
                {!supabaseActive && selectedProfile?.username === 'jessica' && (
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Dica no modo local: use o PIN <strong>1234</strong>
                  </span>
                )}
              </div>

              {loginError && (
                <div className="alert alert-error">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                id="btn-confirm-login"
                type="submit"
                className="btn btn-primary btn-primary-lg"
                disabled={submitting}
              >
                {submitting ? <Loader2 size={18} className="spin" /> : <Lock size={18} />}
                Entrar no meu catálogo
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Criar Novo Perfil */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => !submitting && setShowCreateModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Criar novo perfil</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
                <AvatarCircle name={newName || 'A'} color={newColor} size={68} />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="create-display-name">
                  Nome exibido
                </label>
                <input
                  id="create-display-name"
                  className="input"
                  placeholder="Ex: Jéssica, Ana, Lucas..."
                  value={newName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewName(val);
                    if (!newUsername || newUsername === normalizeUsername(newName)) {
                      setNewUsername(normalizeUsername(val));
                    }
                  }}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="create-username">
                  Usuário de acesso (sem espaços)
                </label>
                <input
                  id="create-username"
                  className="input"
                  placeholder="ex: ana.clara"
                  value={newUsername}
                  onChange={(e) => setNewUsername(normalizeUsername(e.target.value))}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="create-pin">
                  Senha ou PIN (mínimo 4 caracteres)
                </label>
                <input
                  id="create-pin"
                  type="password"
                  className="input"
                  placeholder="Ex: 1234 ou sua senha"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  minLength={4}
                  required
                />
              </div>

              <div className="field">
                <span className="field-label">Cor pastel do círculo</span>
                <div className="color-swatch-row">
                  {AVATAR_COLORS.map((swatch) => (
                    <button
                      key={swatch.bg}
                      type="button"
                      className={`color-swatch ${newColor === swatch.bg ? 'selected' : ''}`}
                      style={{ backgroundColor: swatch.bg, color: swatch.ink }}
                      onClick={() => setNewColor(swatch.bg)}
                      title={swatch.name}
                      aria-label={`Cor ${swatch.name}`}
                    >
                      {(newName.trim().charAt(0) || 'A').toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  background: 'var(--bg-soft)',
                  borderRadius: 13,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={seedJessica}
                  onChange={(e) => setSeedJessica(e.target.checked)}
                  style={{ accentColor: 'var(--primary)', width: 17, height: 17 }}
                />
                <span>
                  Já iniciar populado com as <strong>29 séries iniciais</strong> da lista da Jéssica
                </span>
              </label>

              {createError && (
                <div className="alert alert-error">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{createError}</span>
                </div>
              )}

              <button
                id="btn-submit-new-profile"
                type="submit"
                className="btn btn-primary btn-primary-lg"
                disabled={submitting}
              >
                {submitting ? <Loader2 size={18} className="spin" /> : <CheckCircle2 size={18} />}
                Criar perfil e entrar
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
