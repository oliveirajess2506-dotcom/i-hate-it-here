import retroTvRawJson from './retroTvDataset.json';
import type {
  RawRetroDataset,
  RawRetroShowData,
  RetroTvShowDefinition,
  Series,
} from '../types';

export const RETRO_TV_DATASET: RawRetroDataset = retroTvRawJson as unknown as RawRetroDataset;

export function normalizeRetroTitle(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lista completa e oficial das 20 séries do Modo TV Retrô.
 * Todas participam juntas na mesma programação, sem separação por emissora.
 * Títulos originais preservados + títulos alternativos em PT-BR mapeados para evitar duplicatas.
 */
export const RETRO_TV_SHOWS: RetroTvShowDefinition[] = [
  {
    slug: 'jessie',
    originalName: 'Jessie',
    displayName: 'Jessie',
    aliases: ['Jessie'],
    tvmazeId: 514,
    premiereYear: 2011,
    genres: ['Comédia', 'Família'],
    moods: ['Conforto & Leveza', 'Dar Risada', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'kickin-it',
    originalName: "Kickin' It",
    displayName: "Kickin' It (Guerreiros Wasabi)",
    ptBrTitle: 'Guerreiros Wasabi',
    aliases: ["Kickin' It", 'Kickin It', 'Guerreiros Wasabi', 'Os Guerreiros Wasabi'],
    tvmazeId: 6719,
    premiereYear: 2011,
    genres: ['Comédia', 'Ação & Aventura', 'Família'],
    moods: ['Dar Risada', 'Ação & Heróis', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'boy-meets-world',
    originalName: 'Boy Meets World',
    displayName: 'Boy Meets World (O Mundo é dos Jovens)',
    ptBrTitle: 'O Mundo é dos Jovens',
    aliases: ['Boy Meets World', 'O Mundo é dos Jovens', 'O Mundo e dos Jovens'],
    tvmazeId: 683,
    premiereYear: 1993,
    genres: ['Comédia', 'Drama', 'Família'],
    moods: ['Nostalgia', 'Conforto & Leveza', 'Dar Risada'],
    avgRuntime: 22,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'girl-meets-world',
    originalName: 'Girl Meets World',
    displayName: 'Girl Meets World (Garota Conhece o Mundo)',
    ptBrTitle: 'Garota Conhece o Mundo',
    aliases: ['Girl Meets World', 'Garota Conhece o Mundo'],
    tvmazeId: 252,
    premiereYear: 2014,
    genres: ['Comédia', 'Família', 'Drama'],
    moods: ['Conforto & Leveza', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'the-thundermans',
    originalName: 'The Thundermans',
    displayName: 'The Thundermans',
    ptBrTitle: 'Os Thundermans',
    aliases: ['The Thundermans', 'Os Thundermans', 'Thundermans'],
    tvmazeId: 595,
    premiereYear: 2013,
    genres: ['Comédia', 'Ação & Aventura', 'Família'],
    moods: ['Dar Risada', 'Ação & Heróis', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Paramount+', 'Netflix'],
  },
  {
    slug: 'henry-danger',
    originalName: 'Henry Danger',
    displayName: 'Henry Danger',
    aliases: ['Henry Danger'],
    tvmazeId: 594,
    premiereYear: 2014,
    genres: ['Comédia', 'Ação & Aventura', 'Família'],
    moods: ['Dar Risada', 'Ação & Heróis', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Paramount+', 'Netflix'],
  },
  {
    slug: 'victorious',
    originalName: 'Victorious',
    displayName: 'Victorious (Brilhante Victória)',
    ptBrTitle: 'Brilhante Victória',
    aliases: ['Victorious', 'Brilhante Victória', 'Brilhante Victoria'],
    tvmazeId: 2189,
    premiereYear: 2010,
    genres: ['Comédia', 'Família', 'Música'],
    moods: ['Dar Risada', 'Nostalgia', 'Conforto & Leveza'],
    avgRuntime: 23,
    defaultStreamingBR: ['Paramount+', 'Netflix'],
  },
  {
    slug: 'hannah-montana',
    originalName: 'Hannah Montana',
    displayName: 'Hannah Montana',
    aliases: ['Hannah Montana', 'Hannah Montana Forever'],
    tvmazeId: 777,
    premiereYear: 2006,
    genres: ['Comédia', 'Família', 'Música'],
    moods: ['Nostalgia', 'Conforto & Leveza', 'Dar Risada'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'wizards-of-waverly-place',
    originalName: 'Wizards of Waverly Place',
    displayName: 'Wizards of Waverly Place (Os Feiticeiros de Waverly Place)',
    ptBrTitle: 'Os Feiticeiros de Waverly Place',
    aliases: [
      'Wizards of Waverly Place',
      'Os Feiticeiros de Waverly Place',
      'Feiticeiros de Waverly Place',
    ],
    tvmazeId: 807,
    premiereYear: 2007,
    genres: ['Comédia', 'Fantasia', 'Família'],
    moods: ['Nostalgia', 'Dar Risada', 'Conforto & Leveza'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'lab-rats',
    originalName: 'Lab Rats',
    displayName: 'Lab Rats',
    ptBrTitle: 'Lab Rats: Ilha Biônica',
    aliases: ['Lab Rats', 'Lab Rats: Bionic Island', 'Lab Rats: Ilha Biônica'],
    tvmazeId: 1362,
    premiereYear: 2012,
    genres: ['Comédia', 'Ficção Científica', 'Ação & Aventura'],
    moods: ['Ação & Heróis', 'Dar Risada', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'lab-rats-elite-force',
    originalName: 'Lab Rats: Elite Force',
    displayName: 'Lab Rats: Elite Force',
    ptBrTitle: 'Lab Rats: Força Elite',
    aliases: [
      'Lab Rats: Elite Force',
      'Lab Rats Elite Force',
      'Lab Rats: Força Elite',
      'Lab Rats Forca Elite',
    ],
    tvmazeId: 6025,
    premiereYear: 2016,
    genres: ['Comédia', 'Ficção Científica', 'Ação & Aventura'],
    moods: ['Ação & Heróis', 'Dar Risada', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'mighty-med',
    originalName: 'Mighty Med',
    displayName: 'Mighty Med (Mega Med)',
    ptBrTitle: 'Mega Med',
    aliases: ['Mighty Med', 'Mega Med'],
    tvmazeId: 2487,
    premiereYear: 2013,
    genres: ['Comédia', 'Ação & Aventura', 'Ficção Científica'],
    moods: ['Ação & Heróis', 'Dar Risada', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'good-luck-charlie',
    originalName: 'Good Luck Charlie',
    displayName: 'Good Luck Charlie (Boa Sorte, Charlie!)',
    ptBrTitle: 'Boa Sorte, Charlie!',
    aliases: ['Good Luck Charlie', 'Boa Sorte, Charlie!', 'Boa Sorte Charlie'],
    tvmazeId: 759,
    premiereYear: 2010,
    genres: ['Comédia', 'Família'],
    moods: ['Conforto & Leveza', 'Dar Risada', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'austin-and-ally',
    originalName: 'Austin & Ally',
    displayName: 'Austin & Ally',
    aliases: ['Austin & Ally', 'Austin and Ally', 'Austin e Ally'],
    tvmazeId: 2882,
    premiereYear: 2011,
    genres: ['Comédia', 'Família', 'Música'],
    moods: ['Conforto & Leveza', 'Dar Risada', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'ant-farm',
    originalName: 'A.N.T. Farm',
    displayName: 'A.N.T. Farm (Programa de Talentos)',
    ptBrTitle: 'Programa de Talentos',
    aliases: ['A.N.T. Farm', 'ANT Farm', 'A N T Farm', 'Programa de Talentos'],
    tvmazeId: 4884,
    premiereYear: 2011,
    genres: ['Comédia', 'Família', 'Música'],
    moods: ['Dar Risada', 'Conforto & Leveza', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'shake-it-up',
    originalName: 'Shake It Up',
    displayName: 'Shake It Up (No Ritmo)',
    ptBrTitle: 'No Ritmo',
    aliases: ['Shake It Up', 'Shake It Up!', 'No Ritmo', 'No Ritmo!'],
    tvmazeId: 2194,
    premiereYear: 2010,
    genres: ['Comédia', 'Família', 'Música'],
    moods: ['Dar Risada', 'Conforto & Leveza', 'Nostalgia'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'suite-life-zack-cody',
    originalName: 'The Suite Life of Zack & Cody',
    displayName: 'The Suite Life of Zack & Cody (Zack & Cody: Gêmeos em Ação)',
    ptBrTitle: 'Zack & Cody: Gêmeos em Ação',
    aliases: [
      'The Suite Life of Zack & Cody',
      'The Suite Life of Zack and Cody',
      'Suite Life of Zack & Cody',
      'Suite Life of Zack and Cody',
      'Zack & Cody: Gêmeos em Ação',
      'Zack e Cody: Gêmeos em Ação',
      'Zack & Cody Gemeos em Acao',
      'Zack e Cody Gemeos em Acao',
      'Gêmeos em Ação',
      'Hotel Doce Hotel: As Aventuras de Zack e Cody',
    ],
    tvmazeId: 915,
    premiereYear: 2005,
    genres: ['Comédia', 'Família'],
    moods: ['Nostalgia', 'Dar Risada', 'Conforto & Leveza'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'suite-life-on-deck',
    originalName: 'The Suite Life on Deck',
    displayName: 'The Suite Life on Deck (Zack & Cody: Gêmeos a Bordo)',
    ptBrTitle: 'Zack & Cody: Gêmeos a Bordo',
    aliases: [
      'The Suite Life on Deck',
      'Suite Life on Deck',
      'Zack & Cody: Gêmeos a Bordo',
      'Zack e Cody: Gêmeos a Bordo',
      'Zack & Cody Gemeos a Bordo',
      'Zack e Cody Gemeos a Bordo',
      'Gêmeos a Bordo',
    ],
    tvmazeId: 2195,
    premiereYear: 2008,
    genres: ['Comédia', 'Família'],
    moods: ['Nostalgia', 'Dar Risada', 'Conforto & Leveza'],
    avgRuntime: 23,
    defaultStreamingBR: ['Disney+'],
  },
  {
    slug: 'icarly',
    originalName: 'iCarly',
    displayName: 'iCarly',
    aliases: ['iCarly', 'I Carly', 'iCarly (2007)'],
    tvmazeId: 808,
    premiereYear: 2007,
    genres: ['Comédia', 'Família'],
    moods: ['Nostalgia', 'Dar Risada', 'Conforto & Leveza'],
    avgRuntime: 23,
    defaultStreamingBR: ['Paramount+', 'Netflix'],
  },
  {
    slug: 'sam-and-cat',
    originalName: 'Sam & Cat',
    displayName: 'Sam & Cat',
    aliases: ['Sam & Cat', 'Sam and Cat', 'Sam e Cat'],
    tvmazeId: 4250,
    premiereYear: 2013,
    genres: ['Comédia', 'Família'],
    moods: ['Dar Risada', 'Nostalgia', 'Conforto & Leveza'],
    avgRuntime: 23,
    defaultStreamingBR: ['Paramount+', 'Netflix'],
  },
];

const SHOW_BY_SLUG = new Map<string, RetroTvShowDefinition>();
const SHOW_BY_NORM_ALIAS = new Map<string, RetroTvShowDefinition>();

for (const def of RETRO_TV_SHOWS) {
  SHOW_BY_SLUG.set(def.slug, def);
  const allTitles = [
    def.originalName,
    def.displayName,
    def.ptBrTitle || '',
    ...def.aliases,
  ].filter(Boolean);
  for (const title of allTitles) {
    const norm = normalizeRetroTitle(title);
    if (norm && !SHOW_BY_NORM_ALIAS.has(norm)) {
      SHOW_BY_NORM_ALIAS.set(norm, def);
    }
  }
}

export function getRetroShowBySlug(slug: string): RetroTvShowDefinition | undefined {
  return SHOW_BY_SLUG.get(slug);
}

export function getRetroShowRawData(slug: string): RawRetroShowData | undefined {
  return RETRO_TV_DATASET.shows[slug];
}

/**
 * Identifica se uma série do catálogo corresponde a uma das 20 séries do Modo TV Retrô,
 * verificando título original, título de exibição, partes entre parênteses e títulos alternativos PT-BR.
 * Nunca confunde séries derivadas distintas (ex: Lab Rats vs Lab Rats: Elite Force;
 * Zack & Cody em Ação vs a Bordo; Boy Meets World vs Girl Meets World).
 */
export function matchRetroShow(
  series: Pick<Series, 'name' | 'original_name'>
): RetroTvShowDefinition | null {
  const rawName = (series.name || '').trim();
  const rawOriginal = (series.original_name || '').trim();

  const parenMatch = rawName.match(/\(([^)]+)\)/);
  const outsideParens = rawName.replace(/\([^)]*\)/g, '').trim();
  const insideParens = parenMatch ? parenMatch[1].trim() : '';

  const candidates = [rawOriginal, rawName, outsideParens, insideParens]
    .map(normalizeRetroTitle)
    .filter(Boolean);

  for (const candidate of candidates) {
    const matched = SHOW_BY_NORM_ALIAS.get(candidate);
    if (matched) return matched;
  }

  return null;
}

/**
 * Retorna capa oficial e sinopse verificadas para uma série do Modo TV Retrô.
 */
export function getRetroShowPosterAndMeta(
  series: Pick<Series, 'name' | 'original_name'>
): {
  def: RetroTvShowDefinition;
  posterUrl: string;
  description: string;
} | null {
  const def = matchRetroShow(series);
  if (!def) return null;
  const raw = getRetroShowRawData(def.slug);
  return {
    def,
    posterUrl: raw?.posterUrl || '',
    description: raw?.summary || '',
  };
}

/**
 * Consulta metadados reais verificados de um episódio específico (título, sinopse, duração e data).
 */
export function getVerifiedRetroEpisodeMeta(
  retroSlug: string,
  seasonNumber: number,
  episodeNumber: number
): {
  title: string;
  synopsis: string;
  runtime: number;
  airDate: string;
} | null {
  const raw = getRetroShowRawData(retroSlug);
  if (!raw) return null;
  const tuple = raw.episodes.find(([s, e]) => s === seasonNumber && e === episodeNumber);
  if (!tuple) return null;
  const [, , title, airDate, runtime, summary] = tuple;
  return {
    title,
    synopsis: summary,
    runtime,
    airDate,
  };
}

/**
 * Permite encontrar uma série na busca do catálogo mesmo digitando seu título alternativo (PT-BR ou original).
 */
export function matchesRetroAliasSearch(
  series: Pick<Series, 'name' | 'original_name'>,
  query: string
): boolean {
  const normQ = normalizeRetroTitle(query);
  if (!normQ) return false;
  const def = matchRetroShow(series);
  if (!def) return false;
  return def.aliases.some((alias) => normalizeRetroTitle(alias).includes(normQ));
}
