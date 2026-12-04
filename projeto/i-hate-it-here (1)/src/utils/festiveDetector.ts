import type { DurationCategory, FestiveTag, MoodTag } from '../types';

const FESTIVE_KEYWORDS: Record<FestiveTag, string[]> = {
  Natal: ['natal', 'christmas', 'xmas', 'santa', 'papai noel', 'noel', 'holiday'],
  Halloween: ['halloween', 'dia das bruxas', 'bruxas', 'trick or treat', 'spooky'],
  'Ação de Graças': ['ação de graças', 'acao de gracas', 'thanksgiving', 'turkey'],
};

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Analisa automaticamente título e sinopse (em português e inglês)
 * para detectar episódios temáticos de Natal, Halloween e Ação de Graças.
 */
export function detectFestiveTags(
  titlePt = '',
  synopsisPt = '',
  titleEn = '',
  synopsisEn = ''
): FestiveTag[] {
  const combinedRaw = `${titlePt} ${synopsisPt} ${titleEn} ${synopsisEn}`;
  if (!combinedRaw.trim()) return [];

  const normalized = normalizeText(combinedRaw);
  const found: FestiveTag[] = [];

  (Object.keys(FESTIVE_KEYWORDS) as FestiveTag[]).forEach((tag) => {
    const keywords = FESTIVE_KEYWORDS[tag];
    const matched = keywords.some((kw) => {
      const normalizedKw = normalizeText(kw);
      // Usa fronteira de palavra para evitar falsos positivos (ex: "prenatal")
      const regex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalizedKw)}($|[^a-z0-9])`, 'i');
      return regex.test(normalized);
    });
    if (matched) {
      found.push(tag);
    }
  });

  return found;
}

/**
 * Classifica a duração média de episódios entre ~20 min ou ~45 min.
 */
export function classifyDuration(avgRuntime?: number | null): DurationCategory {
  if (!avgRuntime || avgRuntime <= 0) return '45';
  return avgRuntime <= 32 ? '20' : '45';
}

/**
 * Sugere humores iniciais com base nos gêneros e duração vindos do TMDB.
 */
export function inferMoodsFromGenres(
  genres: string[],
  duration: DurationCategory,
  firstAirYear?: number
): MoodTag[] {
  const lower = genres.map((g) => g.toLowerCase());
  const moods = new Set<MoodTag>();

  if (lower.some((g) => g.includes('comédia') || g.includes('comedy'))) {
    moods.add('Dar Risada');
    moods.add('Conforto & Leveza');
  }
  if (lower.some((g) => g.includes('família') || g.includes('family') || g.includes('kids') || g.includes('música'))) {
    moods.add('Conforto & Leveza');
  }
  if (
    lower.some(
      (g) =>
        g.includes('ação') ||
        g.includes('action') ||
        g.includes('aventura') ||
        g.includes('adventure') ||
        g.includes('sci-fi') ||
        g.includes('ficção') ||
        g.includes('fantasia') ||
        g.includes('fantasy')
    )
  ) {
    moods.add('Ação & Heróis');
  }
  if (
    lower.some(
      (g) =>
        g.includes('drama') ||
        g.includes('crime') ||
        g.includes('mistério') ||
        g.includes('mystery') ||
        g.includes('suspense')
    )
  ) {
    moods.add('Drama & Mistério');
  }

  if (duration === '20') {
    moods.add('Conforto & Leveza');
  }

  if (firstAirYear && firstAirYear <= 2015) {
    moods.add('Nostalgia');
  }

  if (moods.size === 0) {
    moods.add('Conforto & Leveza');
  }

  return Array.from(moods);
}
