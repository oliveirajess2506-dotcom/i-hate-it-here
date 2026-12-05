export type DurationCategory = '20' | '45';
export type DurationFilter = 'all' | '20' | '45';

export type FestiveTag = 'Natal' | 'Halloween' | 'Ação de Graças';

export type MoodTag =
  | 'Conforto & Leveza'
  | 'Dar Risada'
  | 'Ação & Heróis'
  | 'Drama & Mistério'
  | 'Nostalgia';

export type DrawMode =
  | 'random'
  | 'mood'
  | 'genre_or_theme'
  | 'supreme'
  | 'marathon'
  | 'by_series';

export type MarathonPredefinedThemeId =
  | 'natal'
  | 'halloween'
  | 'dia_dos_namorados'
  | 'acao_de_gracas'
  | 'aniversarios'
  | 'casamentos'
  | 'formaturas'
  | 'viagens'
  | 'musicais'
  | 'praia_verao'
  | 'nostalgia_2000'
  | 'engracados'
  | 'suspense'
  | 'reunioes_familia'
  | 'festas_comemoracoes';

export type MarathonThemeId = MarathonPredefinedThemeId | 'custom';

export type MarathonDurationPreset = 60 | 120 | 180 | 300 | 'custom';

export interface MarathonThemeOption {
  id: MarathonPredefinedThemeId;
  label: string;
  shortHint: string;
}

export interface MarathonScheduleItem {
  itemId: string;
  seriesId: string;
  seriesName: string;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  synopsis: string;
  personalNote: string;
  streamingProviders: string[];
  festiveTags: FestiveTag[];
  isSupremeComfort: boolean;
  runtimeMinutes: number;
  matchReason: string;
}

export interface MarathonSession {
  id: string;
  profileId: string;
  themeId: MarathonThemeId;
  themeLabel: string;
  customThemeQuery: string;
  targetMinutes: number;
  items: MarathonScheduleItem[];
  totalAvailableMatches: number;
  totalAvailableSeries: number;
  started: boolean;
  startedAt?: string;
  createdAt: string;
  insufficientWarning?: string;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_color: string;
  created_at: string;
}

export interface Season {
  id?: string;
  series_id?: string;
  season_number: number;
  episode_count: number;
  name?: string;
}

export interface Episode {
  id?: string;
  series_id?: string;
  season_number: number;
  episode_number: number;
  title: string;
  title_en?: string;
  synopsis: string;
  synopsis_en?: string;
  festive_tags: FestiveTag[];
  is_supreme_comfort: boolean;
  personal_note: string;
  runtime?: number;
  air_date?: string;
}

export interface Series {
  id: string;
  profile_id: string;
  tmdb_id: number | null;
  name: string;
  original_name?: string;
  genres: string[];
  moods: MoodTag[];
  duration_category: DurationCategory;
  avg_runtime: number;
  streaming_providers: string[];
  is_active: boolean;
  total_seasons: number;
  tmdb_synced?: boolean;
  seasons: Season[];
  episodes: Episode[];
  created_at?: string;
  updated_at?: string;
}

export interface DrawHistoryItem {
  id: string;
  profile_id: string;
  series_id: string | null;
  series_name: string;
  season_number: number;
  episode_number: number;
  episode_title: string;
  synopsis: string;
  personal_note: string;
  streaming_providers: string[];
  festive_tags: FestiveTag[];
  duration_category: DurationCategory;
  is_supreme_comfort: boolean;
  mode_used: string;
  drawn_at: string;
}

export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  tmdbApiKey: string;
}

export interface TmdbSearchResult {
  id: number;
  name: string;
  original_name: string;
  first_air_date: string;
  overview: string;
  genre_ids: number[];
}

export interface SyncProgress {
  current: number;
  total: number;
  currentSeriesName: string;
  status: string;
}

// ============================================================================
// Sistema de Acompanhamento Individual, Universos Compartilhados e Maratonas
// ============================================================================

export type UniverseViewingMode = 'release' | 'chronological' | 'recommended';

export type CrossoverRelationType =
  | 'crossover'
  | 'direct_continuation'
  | 'guest_appearance'
  | 'important_reference'
  | 'shared_event'
  | 'two_part_story';

export type CrossoverImportance = 'required' | 'recommended' | 'optional';

export interface UniverseShowDefinition {
  slug: string;
  name: string;
  originalName: string;
  tvmazeId: number;
  tmdbId: number;
  premiereYear: number;
  role: 'original' | 'spinoff' | 'miniseries' | 'related';
  roleLabel: string;
  genres: string[];
  moods: MoodTag[];
  durationCategory: DurationCategory;
  avgRuntime: number;
  defaultStreamingBR: string[];
}

export interface CrossoverEventStep {
  showSlug: string;
  season: number;
  episode: number;
  partLabel?: string;
  note?: string;
}

export interface CrossoverEventDefinition {
  id: string;
  title: string;
  type: CrossoverRelationType;
  importance: CrossoverImportance;
  shortExplanation: string;
  steps: CrossoverEventStep[];
}

export interface UniverseTimelineSlice {
  showSlug: string;
  season: number;
  fromEpisode?: number;
  toEpisode?: number;
}

export interface UniverseTimelineBlock {
  id: string;
  label: string;
  eraLabel: string;
  description: string;
  /** 'interleave' ordena os slices do bloco por data/horário original de exibição; 'sequential' mantém a ordem dos slices */
  ordering: 'interleave' | 'sequential';
  isApproximate?: boolean;
  approximateReason?: string;
  slices: UniverseTimelineSlice[];
}

export interface UniverseDefinition {
  id: string;
  name: string;
  shortName: string;
  franchise: string;
  description: string;
  shows: UniverseShowDefinition[];
  crossovers: CrossoverEventDefinition[];
  chronologicalBlocks: UniverseTimelineBlock[];
  recommendedBlocks: UniverseTimelineBlock[];
  sourcesNote: string;
}

/** Tupla compacta verificada: [season, episode, title, airDate, airTimestamp, runtime] */
export type RawUniverseEpisodeTuple = [number, number, string, string, string, number];

export interface RawUniverseDataset {
  source: string;
  verifiedAt: string;
  shows: Record<string, RawUniverseEpisodeTuple[]>;
}

export interface UniverseEpisodeCrossoverLink {
  event: CrossoverEventDefinition;
  stepIndex: number;
  totalSteps: number;
  partLabel?: string;
  stepNote?: string;
}

export interface UniverseEpisodeEntry {
  canonicalKey: string;
  showSlug: string;
  showName: string;
  season: number;
  episode: number;
  title: string;
  synopsis?: string;
  airDate: string;
  airTimestamp: string;
  runtime: number;
  orderIndex: number;
  crossoverLinks: UniverseEpisodeCrossoverLink[];
  blockId?: string;
  blockLabel?: string;
  eraLabel?: string;
  isApproximate?: boolean;
  approximateReason?: string;
  catalogSeriesId?: string;
  streamingProviders?: string[];
}

export interface UniverseMarathonState {
  universeId: string;
  activeMode: UniverseViewingMode;
  started: boolean;
  startedAt?: string;
  updatedAt: string;
}

export interface UserTrackingState {
  profileId: string;
  /** IDs de séries do catálogo com acompanhamento individual ativado (opcional) */
  trackedSeriesIds: string[];
  /** Mapa unificado: canonicalEpisodeKey -> ISO timestamp de quando foi assistido */
  watchedCanonical: Record<string, string>;
  /** Estado contínuo de maratona por universo ("Continuar de onde parei") */
  universeMarathons: Record<string, UniverseMarathonState>;
  updatedAt: string;
}
