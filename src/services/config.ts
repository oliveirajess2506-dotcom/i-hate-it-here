import type { AppConfig } from '../types';

const CONFIG_STORAGE_KEY = 'mcz_app_config_v1';

export function getAppConfig(): AppConfig {
  let saved: Partial<AppConfig> = {};
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      saved = JSON.parse(raw) as Partial<AppConfig>;
    }
  } catch {
    // ignore storage errors
  }

  return {
    supabaseUrl: (saved.supabaseUrl || import.meta.env.VITE_SUPABASE_URL || '').trim(),
    supabaseAnonKey: (saved.supabaseAnonKey || import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim(),
    tmdbApiKey: (saved.tmdbApiKey || import.meta.env.VITE_TMDB_API_KEY || '').trim(),
  };
}

export function saveAppConfig(config: AppConfig): void {
  localStorage.setItem(
    CONFIG_STORAGE_KEY,
    JSON.stringify({
      supabaseUrl: config.supabaseUrl.trim(),
      supabaseAnonKey: config.supabaseAnonKey.trim(),
      tmdbApiKey: config.tmdbApiKey.trim(),
    })
  );
}

export function clearAppConfig(): void {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
}

export function isSupabaseConfigured(config: AppConfig = getAppConfig()): boolean {
  return Boolean(
    config.supabaseUrl &&
      config.supabaseAnonKey &&
      config.supabaseUrl.startsWith('http') &&
      !config.supabaseUrl.includes('seu-projeto')
  );
}

export function isTmdbConfigured(config: AppConfig = getAppConfig()): boolean {
  return Boolean(config.tmdbApiKey && !config.tmdbApiKey.includes('sua-chave'));
}
