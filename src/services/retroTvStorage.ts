import type { RetroSyncReport, RetroTvHistoryEntry, RetroTvSession } from '../types';

const RETRO_SESSION_PREFIX = 'ihih_retro_tv_session_v1_';
const RETRO_HISTORY_PREFIX = 'ihih_retro_tv_history_v1_';
const RETRO_SYNC_REPORT_PREFIX = 'ihih_retro_tv_sync_report_v1_';
const RETRO_DISMISSED_PREFIX = 'ihih_retro_tv_dismissed_v1_';
const MAX_RETRO_HISTORY = 120;

export function loadRetroTvSession(profileId: string): RetroTvSession | null {
  if (!profileId) return null;
  try {
    const raw = localStorage.getItem(`${RETRO_SESSION_PREFIX}${profileId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RetroTvSession;
    if (!parsed || parsed.profileId !== profileId || !Array.isArray(parsed.upcomingQueue)) {
      return null;
    }
    return {
      ...parsed,
      airedEpisodeKeys: Array.isArray(parsed.airedEpisodeKeys) ? parsed.airedEpisodeKeys : [],
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
    };
  } catch {
    return null;
  }
}

export function saveRetroTvSession(profileId: string, session: RetroTvSession | null): void {
  if (!profileId) return;
  try {
    const key = `${RETRO_SESSION_PREFIX}${profileId}`;
    if (!session) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(session));
  } catch {
    // ignora quota excedida silenciosamente
  }
}

export function loadRetroTvHistory(profileId: string): RetroTvHistoryEntry[] {
  if (!profileId) return [];
  try {
    const raw = localStorage.getItem(`${RETRO_HISTORY_PREFIX}${profileId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RetroTvHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRetroTvHistory(
  profileId: string,
  entries: RetroTvHistoryEntry[]
): RetroTvHistoryEntry[] {
  const trimmed = entries.slice(0, MAX_RETRO_HISTORY);
  if (!profileId) return trimmed;
  try {
    localStorage.setItem(`${RETRO_HISTORY_PREFIX}${profileId}`, JSON.stringify(trimmed));
  } catch {
    // ignora erro de armazenamento local
  }
  return trimmed;
}

export function appendRetroTvHistoryEntry(
  profileId: string,
  current: RetroTvHistoryEntry[],
  entry: Omit<RetroTvHistoryEntry, 'id' | 'watchedAt'>
): RetroTvHistoryEntry[] {
  const filtered = current.filter((item) => item.canonicalKey !== entry.canonicalKey);
  const next: RetroTvHistoryEntry[] = [
    {
      ...entry,
      id: `rtv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      watchedAt: new Date().toISOString(),
    },
    ...filtered,
  ];
  return saveRetroTvHistory(profileId, next);
}

export function removeRetroTvHistoryByCanonicalKey(
  profileId: string,
  current: RetroTvHistoryEntry[],
  canonicalKey: string
): RetroTvHistoryEntry[] {
  const next = current.filter((item) => item.canonicalKey !== canonicalKey);
  return saveRetroTvHistory(profileId, next);
}

export function clearRetroTvHistory(profileId: string): void {
  if (!profileId) return;
  try {
    localStorage.removeItem(`${RETRO_HISTORY_PREFIX}${profileId}`);
  } catch {
    // ignora
  }
}

export function loadRetroSyncReport(profileId: string): RetroSyncReport | null {
  if (!profileId) return null;
  try {
    const raw = localStorage.getItem(`${RETRO_SYNC_REPORT_PREFIX}${profileId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RetroSyncReport;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveRetroSyncReport(profileId: string, report: RetroSyncReport): void {
  if (!profileId) return;
  try {
    localStorage.setItem(`${RETRO_SYNC_REPORT_PREFIX}${profileId}`, JSON.stringify(report));
  } catch {
    // ignora
  }
}

export function loadDismissedRetroSlugs(profileId: string): Set<string> {
  if (!profileId) return new Set();
  try {
    const raw = localStorage.getItem(`${RETRO_DISMISSED_PREFIX}${profileId}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function addDismissedRetroSlug(profileId: string, slug: string): void {
  if (!profileId || !slug) return;
  const set = loadDismissedRetroSlugs(profileId);
  set.add(slug);
  try {
    localStorage.setItem(`${RETRO_DISMISSED_PREFIX}${profileId}`, JSON.stringify(Array.from(set)));
  } catch {
    // ignora
  }
}

export function clearDismissedRetroSlugs(profileId: string): void {
  if (!profileId) return;
  try {
    localStorage.removeItem(`${RETRO_DISMISSED_PREFIX}${profileId}`);
  } catch {
    // ignora
  }
}
