import { JESSICA_INITIAL_SERIES } from '../constants/catalog';
import { makeEpisodeWatchKey } from '../services/marathonStorage';
import type {
  Episode,
  FestiveTag,
  MarathonPredefinedThemeId,
  MarathonScheduleItem,
  MarathonSession,
  MarathonThemeId,
  MarathonThemeOption,
  Series,
} from '../types';

export const MARATHON_THEMES: MarathonThemeOption[] = [
  { id: 'natal', label: 'Natal', shortHint: 'Clima natalino, ceias e presentes' },
  { id: 'halloween', label: 'Halloween', shortHint: 'Fantasias, sustos e festas assombradas' },
  { id: 'dia_dos_namorados', label: 'Dia dos Namorados', shortHint: 'Romance, encontros e declarações' },
  { id: 'acao_de_gracas', label: 'Ação de Graças', shortHint: 'Jantares clássicos e reuniões à mesa' },
  { id: 'aniversarios', label: 'Aniversários', shortHint: 'Festas surpresa e comemorações' },
  { id: 'casamentos', label: 'Casamentos', shortHint: 'Noivados, altar e lua de mel' },
  { id: 'formaturas', label: 'Formaturas', shortHint: 'Bailes, diplomas e novos ciclos' },
  { id: 'viagens', label: 'Viagens', shortHint: 'Estrada, férias, aeroportos e destinos' },
  { id: 'musicais', label: 'Episódios musicais', shortHint: 'Canções, duetos, bandas e palco' },
  { id: 'praia_verao', label: 'Praia e verão', shortHint: 'Sol, piscina, ilhas e férias quentes' },
  { id: 'nostalgia_2000', label: 'Nostalgia dos anos 2000', shortHint: 'Séries que estrearam nos anos 2000' },
  { id: 'engracados', label: 'Episódios engraçados', shortHint: 'Comédias, apostas e boas risadas' },
  { id: 'suspense', label: 'Suspense', shortHint: 'Mistérios, investigações e tensão' },
  { id: 'reunioes_familia', label: 'Reuniões de família', shortHint: 'Encontros, visitas e momentos em família' },
  { id: 'festas_comemoracoes', label: 'Festas e comemorações', shortHint: 'Bailes, celebrações e datas especiais' },
];

export const MARATHON_DURATION_PRESETS: { value: 60 | 120 | 180 | 300; label: string }[] = [
  { value: 60, label: '1 hora' },
  { value: 120, label: '2 horas' },
  { value: 180, label: '3 horas' },
  { value: 300, label: '5 horas' },
];

/**
 * Mapa de referência com o ano real de estreia das séries já presentes no catálogo base
 * (sem inventar dados para séries desconhecidas).
 */
const KNOWN_PREMIERE_YEAR_MAP: Map<string, number> = (() => {
  const map = new Map<string, number>();
  for (const seed of JESSICA_INITIAL_SERIES) {
    map.set(normalizeText(seed.name), seed.firstAirYear);
    map.set(normalizeText(seed.originalName), seed.firstAirYear);
  }
  return map;
})();

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(normalizedHaystack: string, keyword: string): boolean {
  const normKw = normalizeText(keyword);
  if (!normKw) return false;
  const regex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normKw)}($|[^a-z0-9])`, 'i');
  return regex.test(normalizedHaystack);
}

/**
 * Detecta se a sinopse é apenas o texto genérico de placeholder antes da sincronização TMDB.
 */
export function isPlaceholderSynopsis(synopsis?: string): boolean {
  if (!synopsis || !synopsis.trim()) return true;
  const trimmed = synopsis.trim();
  if (/conecte sua chave do tmdb para carregar o título oficial/i.test(trimmed)) return true;
  if (/^sinopse indisponível no tmdb\.?$/i.test(trimmed)) return true;
  if (/^sinopse não cadastrada/i.test(trimmed)) return true;
  return false;
}

/**
 * Detecta se o título do episódio é genérico ("Episódio 5" / "Episode 5").
 */
export function isPlaceholderTitle(title?: string, titleEn?: string): boolean {
  const ptGeneric = !title || /^epis[oó]dio\s+\d+$/i.test(title.trim());
  const enGeneric = !titleEn || /^episode\s+\d+$/i.test(titleEn.trim());
  return ptGeneric && enGeneric;
}

/**
 * Verifica se o episódio possui metadados reais (título oficial, sinopse real, nota pessoal ou tag festiva).
 */
export function hasRealEpisodeMetadata(ep: Episode): boolean {
  return (
    !isPlaceholderSynopsis(ep.synopsis) ||
    Boolean(ep.synopsis_en && ep.synopsis_en.trim().length > 0) ||
    !isPlaceholderTitle(ep.title, ep.title_en) ||
    ep.festive_tags.length > 0 ||
    Boolean(ep.personal_note && ep.personal_note.trim().length > 0)
  );
}

/**
 * Retorna a duração real registrada do episódio (em minutos), usando o runtime do episódio
 * quando disponível ou a média real cadastrada da série.
 */
export function getEpisodeRuntimeMinutes(series: Series, episode: Episode): number {
  if (episode.runtime && episode.runtime >= 5 && episode.runtime <= 180) {
    return Math.round(episode.runtime);
  }
  if (series.avg_runtime && series.avg_runtime >= 5 && series.avg_runtime <= 180) {
    return Math.round(series.avg_runtime);
  }
  return series.duration_category === '20' ? 22 : 43;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${String(mins).padStart(2, '0')}min`;
}

function getKnownPremiereYear(series: Series): number | null {
  const byName = KNOWN_PREMIERE_YEAR_MAP.get(normalizeText(series.name));
  if (byName) return byName;
  if (series.original_name) {
    const byOrig = KNOWN_PREMIERE_YEAR_MAP.get(normalizeText(series.original_name));
    if (byOrig) return byOrig;
  }
  return null;
}

interface RealEpisodeTextParts {
  titlePt: string;
  titleEn: string;
  synopsisPt: string;
  synopsisEn: string;
  personalNote: string;
  combinedNormalized: string;
  hasAnyRealText: boolean;
}

function extractRealEpisodeText(ep: Episode): RealEpisodeTextParts {
  const titlePt = isPlaceholderTitle(ep.title, '') ? '' : (ep.title || '').trim();
  const titleEn = !ep.title_en || /^episode\s+\d+$/i.test(ep.title_en.trim()) ? '' : ep.title_en.trim();
  const synopsisPt = isPlaceholderSynopsis(ep.synopsis) ? '' : (ep.synopsis || '').trim();
  const synopsisEn = (ep.synopsis_en || '').trim();
  const personalNote = (ep.personal_note || '').trim();

  const combinedNormalized = normalizeText(
    `${titlePt} ${titleEn} ${synopsisPt} ${synopsisEn} ${personalNote}`
  );
  const hasAnyRealText = combinedNormalized.length > 0;

  return {
    titlePt,
    titleEn,
    synopsisPt,
    synopsisEn,
    personalNote,
    combinedNormalized,
    hasAnyRealText,
  };
}

interface KeywordRule {
  festiveTag?: FestiveTag;
  strongKeywords: string[];
  secondaryKeywords?: string[];
  allowSeriesFallback?: (series: Series, ep: Episode) => string | null;
}

const PREDEFINED_THEME_RULES: Record<MarathonPredefinedThemeId, KeywordRule> = {
  natal: {
    festiveTag: 'Natal',
    strongKeywords: [
      'natal',
      'natalino',
      'natalina',
      'papai noel',
      'noel',
      'vespera de natal',
      'ceia de natal',
      'arvore de natal',
      'amigo secreto',
      'chrismukkah',
      'lexmas',
      'christmas',
      'xmas',
      'santa claus',
      'santa',
      'secret santa',
      'christmas eve',
      'reindeer',
      'mistletoe',
      'north pole',
      'hanukkah',
    ],
  },
  halloween: {
    festiveTag: 'Halloween',
    strongKeywords: [
      'halloween',
      'halloveen',
      'dia das bruxas',
      'doces ou travessuras',
      'casa mal-assombrada',
      'mal-assombrada',
      'assombrada',
      'assombrado',
      'abobora',
      'bruxas',
      'trick or treat',
      'spooky',
      'haunted house',
      'haunted',
      'pumpkin',
      'jack-o-lantern',
      'costume party',
      'samhain',
      'slasher',
    ],
  },
  dia_dos_namorados: {
    strongKeywords: [
      'dia dos namorados',
      'sao valentim',
      'valentim',
      'cupido',
      'jantar romantico',
      'encontro romantico',
      'pedido de namoro',
      'valentine',
      "valentine's",
      'valentines',
      "valentine's day",
      'galentine',
      "galentine's",
      'cupid',
      'romantic date',
    ],
  },
  acao_de_gracas: {
    festiveTag: 'Ação de Graças',
    strongKeywords: [
      'acao de gracas',
      'dia de acao de gracas',
      'acao de tapas',
      'slapsgiving',
      'thanksgiving',
      'thanksgivings',
      'friendsgiving',
      'peru de acao de gracas',
      'turkey',
      'pilgrim',
    ],
  },
  aniversarios: {
    strongKeywords: [
      'aniversario',
      'aniversariante',
      'festa de aniversario',
      'bolo de aniversario',
      'parabens',
      'fazendo anos',
      'completa anos',
      'completar anos',
      'festa surpresa',
      'birthday',
      'birthdays',
      'birthday party',
      'surprise party',
      'sweet sixteen',
      'happy birthday',
      'turning 18',
      'turning 21',
      'turning 30',
      'turning 40',
    ],
  },
  casamentos: {
    strongKeywords: [
      'casamento',
      'casamentos',
      'casar',
      'casam',
      'noiva',
      'noivo',
      'noivado',
      'pedido de casamento',
      'altar',
      'lua de mel',
      'despedida de solteiro',
      'despedida de solteira',
      'madrinha',
      'padrinho',
      'cerimonia de casamento',
      'votos',
      'wedding',
      'weddings',
      'bride',
      'groom',
      'fiance',
      'fiancee',
      'engaged',
      'engagement',
      'proposal',
      'propose',
      'honeymoon',
      'bachelor party',
      'bachelorette',
      'bridesmaid',
      'best man',
      'rehearsal dinner',
    ],
  },
  formaturas: {
    strongKeywords: [
      'formatura',
      'formandos',
      'baile de formatura',
      'colacao de grau',
      'diploma',
      'discurso de formatura',
      'se formar',
      'ultimo ano',
      'graduation',
      'graduate',
      'graduating',
      'prom',
      'prom night',
      'valedictorian',
      'commencement',
      'senior year',
      'class of',
      'cap and gown',
    ],
  },
  viagens: {
    strongKeywords: [
      'viagem',
      'viagens',
      'viaja',
      'viajam',
      'viajar',
      'viajando',
      'ferias',
      'aeroporto',
      'aviao',
      'voo',
      'pe na estrada',
      'cruzeiro',
      'resort',
      'passaporte',
      'turismo',
      'excursao',
      'acampamento',
      'acampar',
      'mochilao',
      'road trip',
      'roadtrip',
      'vacation',
      'vacations',
      'trip',
      'travel',
      'travels',
      'traveling',
      'travelling',
      'airport',
      'airplane',
      'flight',
      'cruise',
      'passport',
      'getaway',
      'camping',
      'spring break',
    ],
    secondaryKeywords: [
      'londres',
      'paris',
      'las vegas',
      'vegas',
      'havai',
      'hawaii',
      'europa',
      'europe',
      'mexico',
      'cancun',
      'italia',
      'italy',
      'roma',
      'rome',
      'caribe',
      'caribbean',
      'bahamas',
      'barbados',
      'hotel',
      'buenos aires',
    ],
  },
  musicais: {
    strongKeywords: [
      'musical',
      'episodio musical',
      'canta',
      'cantam',
      'cantar',
      'cantando',
      'cancao',
      'cancoes',
      'dueto',
      'karaoke',
      'show de talentos',
      'banda',
      'coral',
      'concerto',
      'turne',
      'music meister',
      'musica ao vivo',
      'sing',
      'sings',
      'singing',
      'song',
      'songs',
      'duet',
      'talent show',
      'choir',
      'concert',
      'broadway',
      'opera',
      'ballad',
    ],
    allowSeriesFallback: (series, ep) => {
      if (!hasRealEpisodeMetadata(ep)) return null;
      const hasMusicGenre = series.genres.some((g) => {
        const ng = normalizeText(g);
        return ng.includes('musica') || ng.includes('music');
      });
      return hasMusicGenre ? 'Série do gênero Música' : null;
    },
  },
  praia_verao: {
    strongKeywords: [
      'praia',
      'verao',
      'ferias de verao',
      'piscina',
      'oceano',
      'ilha',
      'surfe',
      'surfar',
      'onda de calor',
      'areia',
      'luau',
      'acampamento de verao',
      'beach',
      'summer',
      'summer break',
      'summer vacation',
      'pool party',
      'pool',
      'ocean',
      'island',
      'surf',
      'surfing',
      'heat wave',
      'heatwave',
      'sunburn',
      'boardwalk',
      'lifeguard',
      'seaside',
      'shore',
    ],
    secondaryKeywords: ['cancun', 'havai', 'hawaii', 'malibu', 'miami', 'hamptons', 'california'],
  },
  nostalgia_2000: {
    strongKeywords: ['anos 2000', '2000s', 'y2k', 'nostalgia', 'nostalgico', 'nostalgica'],
    allowSeriesFallback: (series, ep) => {
      if (!hasRealEpisodeMetadata(ep)) return null;
      const year = getKnownPremiereYear(series);
      if (year && year >= 2000 && year <= 2009) {
        return `Série dos anos 2000 (estreia em ${year})`;
      }
      return null;
    },
  },
  engracados: {
    strongKeywords: [
      'engracado',
      'engracada',
      'hilario',
      'hilaria',
      'divertido',
      'divertida',
      'risada',
      'risadas',
      'pegadinha',
      'piada',
      'aposta',
      'competicao',
      'confusao',
      'hilarious',
      'funny',
      'prank',
      'pranks',
      'comedy',
      'heist',
      'laugh',
      'ridiculous',
      'shenanigans',
      'slap bet',
      'slapsgiving',
    ],
    allowSeriesFallback: (series, ep) => {
      if (!hasRealEpisodeMetadata(ep)) return null;
      if (series.moods.includes('Dar Risada')) {
        return 'Série de comédia · Humor Dar Risada';
      }
      const isComedy = series.genres.some((g) => {
        const ng = normalizeText(g);
        return ng.includes('comedia') || ng.includes('comedy');
      });
      return isComedy ? 'Série do gênero Comédia' : null;
    },
  },
  suspense: {
    strongKeywords: [
      'suspense',
      'misterio',
      'misterioso',
      'misteriosa',
      'investigacao',
      'investiga',
      'investigam',
      'assassinato',
      'assassino',
      'crime',
      'crimes',
      'morte suspeita',
      'suspeito',
      'desaparecimento',
      'desaparecido',
      'sequestro',
      'sequestrado',
      'ameaca',
      'armadilha',
      'terror',
      'enigma',
      'vinganca',
      'segredos',
      'slasher',
      'thriller',
      'mystery',
      'mysterious',
      'murder',
      'killer',
      'investigate',
      'investigates',
      'investigation',
      'missing',
      'kidnap',
      'kidnapped',
      'threat',
      'conspiracy',
      'chilling',
      'vengeance',
      'serial killer',
      'unsub',
    ],
    allowSeriesFallback: (series, ep) => {
      if (!hasRealEpisodeMetadata(ep)) return null;
      const hasSuspenseGenre = series.genres.some((g) => {
        const ng = normalizeText(g);
        return (
          ng.includes('misterio') ||
          ng.includes('mystery') ||
          ng.includes('suspense') ||
          ng.includes('thriller') ||
          ng.includes('crime')
        );
      });
      if (hasSuspenseGenre) {
        return 'Série de Mistério / Crime';
      }
      return null;
    },
  },
  reunioes_familia: {
    strongKeywords: [
      'reuniao de familia',
      'familia reunida',
      'jantar em familia',
      'jantar de familia',
      'em familia',
      'familia se reune',
      'festa para a familia',
      'segredos de familia',
      'volta para casa',
      'retorna para casa',
      'avos',
      'sogros',
      'family reunion',
      'family dinner',
      'family gathering',
      'family holiday',
      'homecoming',
      'returns home',
      'comes home',
      'in-laws',
      'grandparents',
    ],
    secondaryKeywords: ['familia', 'family', 'pais', 'parents', 'irmaos', 'siblings'],
  },
  festas_comemoracoes: {
    strongKeywords: [
      'festa',
      'festas',
      'comemoracao',
      'comemoracoes',
      'comemorar',
      'celebracao',
      'celebrar',
      'celebra',
      'celebram',
      'baile',
      'baile de mascaras',
      'brinde',
      'ano novo',
      'reveillon',
      'carnaval',
      'gala',
      'festa surpresa',
      'festa a fantasia',
      'party',
      'parties',
      'celebration',
      'celebrate',
      'celebrates',
      'celebrating',
      'masquerade',
      'new year',
      "new year's",
      'banquet',
      'gala',
      'bash',
      'costume party',
      'dinner party',
    ],
  },
};

/**
 * Stopwords e expressões conversacionais removidas ao analisar um tema personalizado
 * (ex: "Quero uma maratona de episódios em que os personagens viajam" -> ["viajam"]).
 */
const CUSTOM_QUERY_STOPWORDS = new Set([
  'a', 'as', 'o', 'os', 'um', 'uma', 'uns', 'umas', 'de', 'do', 'da', 'dos', 'das',
  'em', 'no', 'na', 'nos', 'nas', 'por', 'para', 'pra', 'com', 'sem', 'sobre', 'sob',
  'entre', 'ate', 'que', 'quem', 'qual', 'quais', 'onde', 'quando', 'como', 'porque',
  'e', 'ou', 'mas', 'se', 'ao', 'aos', 'pelo', 'pela', 'pelos', 'pelas', 'num', 'numa',
  'me', 'te', 'lhe', 'nos', 'vos', 'meu', 'minha', 'meus', 'minhas', 'seu', 'sua',
  'esse', 'essa', 'esses', 'essas', 'este', 'esta', 'isso', 'isto', 'aquilo', 'todo',
  'toda', 'todos', 'todas', 'algum', 'alguma', 'alguns', 'algumas', 'muito', 'muita',
  'mais', 'menos', 'bem', 'mal', 'ja', 'ainda', 'so', 'apenas', 'tambem', 'mesmo',
  'quero', 'queria', 'gostaria', 'preciso', 'busca', 'buscar', 'encontre', 'encontrar',
  'mostre', 'mostrar', 'monte', 'montar', 'crie', 'criar', 'faca', 'fazer', 'ver',
  'assistir', 'sortear', 'sorteio', 'maratona', 'maratonar', 'sessao', 'programacao',
  'episodio', 'episodios', 'ep', 'eps', 'serie', 'series', 'temporada', 'temporadas',
  'tema', 'tematica', 'assunto', 'tipo', 'estilo', 'personagem', 'personagens',
  'protagonista', 'protagonistas', 'eles', 'elas', 'ele', 'ela', 'gente', 'pessoal',
  'tem', 'tenha', 'tenham', 'ter', 'tiver', 'esta', 'estao', 'estiver', 'seja', 'sejam',
  'ser', 'sao', 'foi', 'foram', 'vai', 'vao', 'ir', 'acontece', 'acontecem', 'acontecer',
  'envolve', 'envolvem', 'envolvendo', 'fala', 'falam', 'falando', 'mostra', 'mostram',
  'passa', 'passam', 'passando', 'algo', 'coisa', 'coisas', 'jeito', 'forma', 'hora', 'horas',
  'the', 'and', 'for', 'with', 'about', 'where', 'when', 'what', 'which', 'that', 'this',
  'from', 'into', 'episode', 'episodes', 'show', 'shows', 'series', 'marathon', 'want',
  'characters', 'character', 'they', 'them', 'have', 'has', 'are', 'was', 'were',
]);

/**
 * Grupos bilíngues (PT-BR + EN-US) para expandir termos digitados pelo usuário no Tema Personalizado
 * com base apenas em correspondências reais encontradas no título/sinopse/anotação do catálogo.
 */
const CUSTOM_CONCEPT_GROUPS: { triggers: string[]; keywords: string[] }[] = [
  {
    triggers: ['viaj', 'viagem', 'viagens', 'ferias', 'roadtrip', 'estrada', 'aeroporto', 'aviao', 'voo', 'travel', 'vacation', 'trip'],
    keywords: [
      'viagem', 'viagens', 'viaja', 'viajam', 'viajar', 'viajando', 'ferias', 'aeroporto',
      'aviao', 'voo', 'estrada', 'cruzeiro', 'resort', 'passaporte', 'acampamento', 'excursao',
      'road trip', 'roadtrip', 'vacation', 'trip', 'travel', 'travels', 'traveling', 'travelling',
      'airport', 'airplane', 'flight', 'cruise', 'getaway', 'camping',
    ],
  },
  {
    triggers: ['casament', 'casar', 'casam', 'noiv', 'altar', 'lua de mel', 'wedding', 'bride', 'groom', 'marry'],
    keywords: [
      'casamento', 'casamentos', 'casar', 'casam', 'noiva', 'noivo', 'noivado', 'altar',
      'lua de mel', 'wedding', 'weddings', 'bride', 'groom', 'fiance', 'fiancee', 'engaged',
      'engagement', 'proposal', 'honeymoon', 'bachelor', 'bachelorette', 'bridesmaid',
    ],
  },
  {
    triggers: ['natal', 'noel', 'christmas', 'xmas', 'santa', 'chrismukkah'],
    keywords: [
      'natal', 'natalino', 'papai noel', 'noel', 'chrismukkah', 'lexmas', 'christmas',
      'xmas', 'santa', 'reindeer', 'hanukkah', 'secret santa',
    ],
  },
  {
    triggers: ['halloween', 'bruxa', 'terror', 'fantasma', 'assombr', 'spooky', 'haunted', 'horror', 'abobora'],
    keywords: [
      'halloween', 'halloveen', 'bruxa', 'bruxas', 'terror', 'fantasma', 'fantasmas',
      'assombrada', 'assombrado', 'abobora', 'mal-assombrada', 'spooky', 'haunted',
      'ghost', 'witch', 'witches', 'horror', 'slasher', 'pumpkin', 'trick or treat', 'costume',
    ],
  },
  {
    triggers: ['gracas', 'thanksgiving', 'peru', 'turkey', 'slapsgiving'],
    keywords: ['acao de gracas', 'thanksgiving', 'thanksgivings', 'slapsgiving', 'peru', 'turkey'],
  },
  {
    triggers: ['namorad', 'romanc', 'romantic', 'amor', 'encontro', 'beijo', 'paixao', 'valentine', 'love', 'date'],
    keywords: [
      'namorados', 'romance', 'romantico', 'romantica', 'amor', 'encontro', 'beijo', 'paixao',
      'declaracao', 'declaracoes', 'valentine', 'valentines', 'cupid', 'romantic', 'date', 'kiss', 'love',
    ],
  },
  {
    triggers: ['aniversari', 'birthday', 'bolo', 'parabens'],
    keywords: ['aniversario', 'aniversariante', 'parabens', 'festa surpresa', 'birthday', 'birthdays', 'surprise party'],
  },
  {
    triggers: ['formatur', 'baile', 'diploma', 'prom', 'graduat'],
    keywords: ['formatura', 'formandos', 'baile', 'diploma', 'graduation', 'graduate', 'graduating', 'prom', 'valedictorian'],
  },
  {
    triggers: ['music', 'cant', 'cancao', 'dueto', 'karaoke', 'banda', 'show', 'danc', 'sing', 'song'],
    keywords: [
      'musical', 'musica', 'canta', 'cantam', 'cantar', 'cantando', 'cancao', 'cancoes',
      'dueto', 'karaoke', 'banda', 'concerto', 'danca', 'dancar', 'sing', 'sings', 'singing',
      'song', 'songs', 'duet', 'concert', 'choir', 'band', 'dance', 'broadway',
    ],
  },
  {
    triggers: ['praia', 'verao', 'piscina', 'ilha', 'surf', 'beach', 'summer', 'pool', 'ocean'],
    keywords: [
      'praia', 'verao', 'piscina', 'ilha', 'surfe', 'oceano', 'mar', 'luau', 'calor',
      'beach', 'summer', 'pool', 'island', 'ocean', 'surf', 'heat wave', 'seaside', 'cancun', 'hawaii',
    ],
  },
  {
    triggers: ['neve', 'nevasca', 'inverno', 'frio', 'tempestade', 'chuva', 'preso', 'presos', 'snow', 'winter', 'storm', 'trapped'],
    keywords: [
      'neve', 'nevasca', 'inverno', 'frio', 'tempestade', 'preso', 'presos', 'presas',
      'snow', 'snowed in', 'blizzard', 'winter', 'storm', 'trapped', 'locked in', 'stuck',
    ],
  },
  {
    triggers: ['hospital', 'medic', 'cirurg', 'emergenc', 'acidente', 'doenc', 'paciente', 'doctor', 'surgery', 'accident'],
    keywords: [
      'hospital', 'medico', 'medica', 'cirurgia', 'emergencia', 'acidente', 'transplante', 'paciente',
      'hospital', 'doctor', 'surgery', 'er', 'emergency', 'accident', 'crash', 'patient', 'clinic', 'clinica',
    ],
  },
  {
    triggers: ['crime', 'polici', 'detetiv', 'assassin', 'misteri', 'investig', 'roubo', 'assalto', 'ladrao', 'murder', 'heist', 'mystery'],
    keywords: [
      'crime', 'crimes', 'policia', 'delegacia', 'detetive', 'assassinato', 'assassino',
      'misterio', 'investiga', 'investigam', 'investigacao', 'roubo', 'assalto', 'ladroes',
      'murder', 'killer', 'police', 'precinct', 'detective', 'mystery', 'investigate', 'investigates', 'heist', 'thief',
    ],
  },
  {
    triggers: ['famili', 'pais', 'mae', 'pai', 'irmao', 'irma', 'avos', 'bebe', 'gravidez', 'family', 'parents', 'baby', 'pregnant'],
    keywords: [
      'familia', 'pais', 'mae', 'pai', 'irmao', 'irma', 'irmaos', 'avos', 'bebe', 'gravidez', 'gravida', 'parto',
      'family', 'parents', 'mother', 'father', 'mom', 'dad', 'brother', 'sister', 'siblings', 'grandparents', 'baby', 'pregnant',
    ],
  },
  {
    triggers: ['festa', 'comemor', 'celebr', 'jantar', 'ano novo', 'reveillon', 'party', 'celebrat', 'dinner'],
    keywords: [
      'festa', 'festas', 'comemoracao', 'comemorar', 'celebracao', 'celebrar', 'celebra', 'jantar', 'baile', 'ano novo',
      'party', 'parties', 'celebration', 'celebrate', 'dinner', 'gala', 'masquerade', 'new year',
    ],
  },
  {
    triggers: ['escol', 'colegi', 'faculdad', 'detencao', 'professor', 'prova', 'school', 'college', 'detention', 'teacher'],
    keywords: [
      'escola', 'colegio', 'faculdade', 'detencao', 'professor', 'professora', 'aula', 'prova', 'alunos',
      'school', 'high school', 'college', 'detention', 'teacher', 'exam', 'class', 'campus',
    ],
  },
  {
    triggers: ['vampir', 'magi', 'demoni', 'monstr', 'brux', 'heroi', 'vilao', 'poder', 'vampire', 'magic', 'demon', 'hero', 'villain'],
    keywords: [
      'vampiro', 'vampiros', 'magia', 'magico', 'demonio', 'monstro', 'heroi', 'vilao', 'poderes', 'semideus', 'ritual',
      'vampire', 'magic', 'demon', 'monster', 'hero', 'villain', 'powers', 'demigod', 'ritual', 'witch',
    ],
  },
  {
    triggers: ['flashback', 'passad', 'infanci', 'memori', 'sonh', 'alternativ', 'tempo', 'childhood', 'dream', 'past', 'time'],
    keywords: [
      'flashback', 'flashbacks', 'passado', 'infancia', 'memorias', 'relembram', 'sonha', 'sonho', 'alternativa', 'tempo',
      'flashback', 'flashbacks', 'past', 'childhood', 'memories', 'memory', 'dream', 'dreams', 'alternate', 'time travel',
    ],
  },
  {
    triggers: ['bombeir', 'fogo', 'incendi', 'resgat', 'firefighter', 'fire', 'rescue'],
    keywords: ['bombeiro', 'bombeiros', 'fogo', 'incendio', 'resgate', 'firefighter', 'firefighters', 'fire', 'rescue'],
  },
  {
    triggers: ['engracad', 'comedi', 'risada', 'pegadinh', 'aposta', 'hilari', 'funny', 'prank', 'bet'],
    keywords: ['engracado', 'engracada', 'hilario', 'risada', 'pegadinha', 'aposta', 'divertido', 'funny', 'hilarious', 'prank', 'bet', 'comedy'],
  },
];

export interface CustomQueryAnalysis {
  rawQuery: string;
  extractedTokens: string[];
  expandedGroups: { token: string; keywords: string[] }[];
}

export function analyzeCustomThemeQuery(rawQuery: string): CustomQueryAnalysis {
  const normalized = normalizeText(rawQuery);
  const rawWords = normalized
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !CUSTOM_QUERY_STOPWORDS.has(w));

  const extractedTokens = Array.from(new Set(rawWords));
  const expandedGroups: { token: string; keywords: string[] }[] = [];

  for (const token of extractedTokens) {
    const kwSet = new Set<string>([token]);

    // Adiciona radical simples para plural / conjugações comuns em PT/EN
    if (token.length >= 5 && token.endsWith('s')) {
      kwSet.add(token.slice(0, -1));
    }

    for (const group of CUSTOM_CONCEPT_GROUPS) {
      const triggered = group.triggers.some(
        (trig) => token.startsWith(trig) || trig.startsWith(token) || token === trig
      );
      if (triggered) {
        group.keywords.forEach((k) => kwSet.add(k));
      }
    }

    expandedGroups.push({
      token,
      keywords: Array.from(kwSet),
    });
  }

  return {
    rawQuery: rawQuery.trim(),
    extractedTokens,
    expandedGroups,
  };
}

export interface MarathonCandidate {
  series: Series;
  episode: Episode;
  episodeKey: string;
  runtimeMinutes: number;
  matchReason: string;
  matchTier: 1 | 2;
  score: number;
}

function findMatchedKeywords(text: string, keywords: string[]): string[] {
  const hits: string[] = [];
  for (const kw of keywords) {
    if (hasWordMatch(text, kw)) {
      hits.push(kw);
      if (hits.length >= 3) break;
    }
  }
  return hits;
}

function evaluateEpisodeForPredefinedTheme(
  series: Series,
  episode: Episode,
  themeId: MarathonPredefinedThemeId
): { matchReason: string; matchTier: 1 | 2; score: number } | null {
  const rule = PREDEFINED_THEME_RULES[themeId];
  const textParts = extractRealEpisodeText(episode);

  // 1. Tag festiva explícita cadastrada no episódio
  if (rule.festiveTag && episode.festive_tags.includes(rule.festiveTag)) {
    return {
      matchReason: `Tag festiva: ${rule.festiveTag}`,
      matchTier: 1,
      score: 100,
    };
  }

  // Para "Festas e comemorações", episódios com tags festivas cadastradas são comemorações reais
  if (themeId === 'festas_comemoracoes' && episode.festive_tags.length > 0) {
    return {
      matchReason: `Comemoração especial: ${episode.festive_tags.join(', ')}`,
      matchTier: 1,
      score: 90,
    };
  }

  // 2. Palavras-chave fortes nos dados reais do episódio (título, sinopse ou anotação)
  if (textParts.hasAnyRealText) {
    const strongHits = findMatchedKeywords(textParts.combinedNormalized, rule.strongKeywords);
    if (strongHits.length > 0) {
      const inNote =
        textParts.personalNote &&
        strongHits.some((k) => hasWordMatch(normalizeText(textParts.personalNote), k));
      const inTitle =
        (textParts.titlePt || textParts.titleEn) &&
        strongHits.some((k) =>
          hasWordMatch(normalizeText(`${textParts.titlePt} ${textParts.titleEn}`), k)
        );
      const sourceLabel = inNote
        ? 'na sua anotação'
        : inTitle
          ? 'no título/sinopse'
          : 'na sinopse';
      return {
        matchReason: `Encontrado ${sourceLabel}: ${strongHits.slice(0, 2).join(', ')}`,
        matchTier: 1,
        score: 80 + strongHits.length * 5,
      };
    }

    if (rule.secondaryKeywords && rule.secondaryKeywords.length > 0) {
      const secHits = findMatchedKeywords(textParts.combinedNormalized, rule.secondaryKeywords);
      if (secHits.length > 0) {
        return {
          matchReason: `Referência no episódio: ${secHits.slice(0, 2).join(', ')}`,
          matchTier: 2,
          score: 55 + secHits.length * 4,
        };
      }
    }
  }

  // 3. Critério de série (somente para temas amplos como Nostalgia 2000, Engraçados, Suspense, Musicais)
  //    e APENAS quando o episódio tem metadados reais cadastrados (nunca placeholders).
  if (rule.allowSeriesFallback) {
    const fallbackReason = rule.allowSeriesFallback(series, episode);
    if (fallbackReason) {
      return {
        matchReason: fallbackReason,
        matchTier: 2,
        score: 40,
      };
    }
  }

  return null;
}

function evaluateEpisodeForCustomTheme(
  _series: Series,
  episode: Episode,
  analysis: CustomQueryAnalysis
): { matchReason: string; matchTier: 1 | 2; score: number } | null {
  if (analysis.expandedGroups.length === 0) return null;

  const textParts = extractRealEpisodeText(episode);
  const festiveNorm = normalizeText(episode.festive_tags.join(' '));
  const combined = `${textParts.combinedNormalized} ${festiveNorm}`.trim();
  if (!combined) return null;

  let groupsMatched = 0;
  let directHits = 0;
  const matchedLabels: string[] = [];

  for (const group of analysis.expandedGroups) {
    // Verifica se o termo exato do usuário aparece
    if (hasWordMatch(combined, group.token)) {
      groupsMatched += 1;
      directHits += 1;
      matchedLabels.push(group.token);
      continue;
    }

    // Verifica sinônimos bilíngues reais
    const hit = group.keywords.find((kw) => hasWordMatch(combined, kw));
    if (hit) {
      groupsMatched += 1;
      matchedLabels.push(hit);
    }
  }

  if (groupsMatched === 0) return null;

  // Se o usuário digitou vários termos específicos, exige correspondência mínima confiável
  const requiredGroups =
    analysis.expandedGroups.length >= 3 ? 2 : 1;
  if (groupsMatched < requiredGroups) return null;

  const uniqueLabels = Array.from(new Set(matchedLabels)).slice(0, 3);
  const tier: 1 | 2 =
    groupsMatched === analysis.expandedGroups.length || directHits > 0 ? 1 : 2;

  return {
    matchReason: `Compatível com o tema (${uniqueLabels.join(', ')})`,
    matchTier: tier,
    score: groupsMatched * 30 + directHits * 15,
  };
}

export interface FindMarathonCandidatesParams {
  seriesList: Series[];
  themeId: MarathonThemeId;
  customThemeQuery: string;
  excludeWatched: boolean;
  watchedKeys: Set<string>;
  excludedSeriesIds: Set<string>;
}

export interface MarathonCandidatePool {
  candidates: MarathonCandidate[];
  bySeries: Map<string, MarathonCandidate[]>;
  activeSeriesCount: number;
  unsyncedActiveSeriesCount: number;
  skippedWatchedCount: number;
  customAnalysis?: CustomQueryAnalysis;
}

/**
 * Pesquisa no catálogo real do usuário todos os episódios verdadeiramente compatíveis
 * com a temática escolhida, sem inventar dados ou incluir episódios não relacionados.
 */
export function findMarathonCandidates(params: FindMarathonCandidatesParams): MarathonCandidatePool {
  const {
    seriesList,
    themeId,
    customThemeQuery,
    excludeWatched,
    watchedKeys,
    excludedSeriesIds,
  } = params;

  const activeSeries = seriesList.filter(
    (s) => s.is_active && !excludedSeriesIds.has(s.id) && s.episodes.length > 0
  );

  const unsyncedActiveSeriesCount = activeSeries.filter((s) => !s.tmdb_synced).length;
  const customAnalysis =
    themeId === 'custom' ? analyzeCustomThemeQuery(customThemeQuery) : undefined;

  const candidates: MarathonCandidate[] = [];
  const bySeries = new Map<string, MarathonCandidate[]>();
  let skippedWatchedCount = 0;

  for (const series of activeSeries) {
    const seriesMatches: MarathonCandidate[] = [];

    for (const episode of series.episodes) {
      const evaluation =
        themeId === 'custom'
          ? evaluateEpisodeForCustomTheme(series, episode, customAnalysis!)
          : evaluateEpisodeForPredefinedTheme(series, episode, themeId);

      if (!evaluation) continue;

      const episodeKey = makeEpisodeWatchKey(
        series.id,
        episode.season_number,
        episode.episode_number
      );

      if (excludeWatched && watchedKeys.has(episodeKey)) {
        skippedWatchedCount += 1;
        continue;
      }

      const candidate: MarathonCandidate = {
        series,
        episode,
        episodeKey,
        runtimeMinutes: getEpisodeRuntimeMinutes(series, episode),
        matchReason: evaluation.matchReason,
        matchTier: evaluation.matchTier,
        score: evaluation.score,
      };

      seriesMatches.push(candidate);
      candidates.push(candidate);
    }

    if (seriesMatches.length > 0) {
      bySeries.set(series.id, seriesMatches);
    }
  }

  return {
    candidates,
    bySeries,
    activeSeriesCount: activeSeries.length,
    unsyncedActiveSeriesCount,
    skippedWatchedCount,
    customAnalysis,
  };
}

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Reorganiza uma lista de episódios selecionados para evitar ao máximo episódios
 * consecutivos da mesma série, mantendo variedade fluida.
 */
function interleaveBySeries(items: MarathonCandidate[]): MarathonCandidate[] {
  if (items.length <= 2) return items;

  const buckets = new Map<string, MarathonCandidate[]>();
  for (const item of items) {
    const arr = buckets.get(item.series.id) || [];
    arr.push(item);
    buckets.set(item.series.id, arr);
  }

  const ordered: MarathonCandidate[] = [];
  let lastSeriesId: string | null = null;

  while (ordered.length < items.length) {
    // Pega séries com episódios restantes, ordenadas por maior quantidade restante (+ aleatório no empate)
    const remainingEntries = Array.from(buckets.entries())
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length || Math.random() - 0.5);

    if (remainingEntries.length === 0) break;

    const preferred =
      remainingEntries.find(([sid]) => sid !== lastSeriesId) || remainingEntries[0];

    const picked = preferred[1].shift()!;
    ordered.push(picked);
    lastSeriesId = picked.series.id;
  }

  return ordered;
}

function candidateToScheduleItem(c: MarathonCandidate): MarathonScheduleItem {
  const rawSynopsis = c.episode.synopsis?.trim() || '';
  const synopsis = isPlaceholderSynopsis(rawSynopsis)
    ? c.episode.synopsis_en?.trim() || 'Sinopse não cadastrada para este episódio.'
    : rawSynopsis;

  return {
    itemId: `${c.episodeKey}::${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    seriesId: c.series.id,
    seriesName: c.series.name,
    seasonNumber: c.episode.season_number,
    episodeNumber: c.episode.episode_number,
    episodeTitle: c.episode.title,
    synopsis,
    personalNote: c.episode.personal_note || '',
    streamingProviders: [...c.series.streaming_providers],
    festiveTags: [...c.episode.festive_tags],
    isSupremeComfort: c.episode.is_supreme_comfort,
    runtimeMinutes: c.runtimeMinutes,
    matchReason: c.matchReason,
  };
}

export function getThemeDisplayLabel(themeId: MarathonThemeId, customQuery: string): string {
  if (themeId === 'custom') {
    const clean = customQuery.trim();
    return clean ? `Tema personalizado: "${clean}"` : 'Tema personalizado';
  }
  const found = MARATHON_THEMES.find((t) => t.id === themeId);
  return found ? found.label : themeId;
}

export interface BuildMarathonParams extends FindMarathonCandidatesParams {
  profileId: string;
  targetMinutes: number;
  previousEpisodeKeys?: Set<string>;
}

/**
 * Monta uma maratona inteligente respeitando:
 * - somente séries ativas e não excluídas;
 * - correspondência temática real;
 * - sem repetição de episódios;
 * - diversidade máxima de séries;
 * - sem episódios consecutivos da mesma série sempre que possível;
 * - aproximação da duração alvo sem ultrapassá-la quando possível.
 */
export function buildMarathonSession(params: BuildMarathonParams): {
  session: MarathonSession | null;
  pool: MarathonCandidatePool;
  errorMessage?: string;
} {
  const { profileId, themeId, customThemeQuery, targetMinutes, previousEpisodeKeys } = params;
  const safeTarget = Math.max(15, Math.min(1440, Math.round(targetMinutes)));

  if (themeId === 'custom') {
    const analysis = analyzeCustomThemeQuery(customThemeQuery);
    if (!customThemeQuery.trim() || analysis.extractedTokens.length === 0) {
      return {
        session: null,
        pool: {
          candidates: [],
          bySeries: new Map(),
          activeSeriesCount: params.seriesList.filter((s) => s.is_active).length,
          unsyncedActiveSeriesCount: 0,
          skippedWatchedCount: 0,
          customAnalysis: analysis,
        },
        errorMessage:
          'Descreva um assunto específico para o tema personalizado (ex: "viagem", "casamento", "episódios em que os personagens viajam").',
      };
    }
  }

  const pool = findMarathonCandidates(params);
  const themeLabel = getThemeDisplayLabel(themeId, customThemeQuery);

  if (pool.candidates.length === 0) {
    const watchedHint =
      pool.skippedWatchedCount > 0
        ? ` (${pool.skippedWatchedCount} ${
            pool.skippedWatchedCount === 1 ? 'episódio compatível foi ocultado' : 'episódios compatíveis foram ocultados'
          } por já estar marcado como assistido).`
        : '.';
    const tmdbHint =
      pool.unsyncedActiveSeriesCount > 0
        ? ` ${pool.unsyncedActiveSeriesCount} ${
            pool.unsyncedActiveSeriesCount === 1 ? 'série ativa ainda não foi sincronizada' : 'séries ativas ainda não foram sincronizadas'
          } com o TMDB — sincronize nas Configurações para liberar todas as sinopses oficiais.`
        : '';

    return {
      session: null,
      pool,
      errorMessage:
        themeId === 'custom'
          ? `Não encontramos episódios com informações suficientes no catálogo para confirmar o tema "${customThemeQuery.trim()}"${watchedHint}${tmdbHint}`
          : `Nenhum episódio compatível com "${themeLabel}" foi encontrado nas séries selecionadas${watchedHint}${tmdbHint}`,
    };
  }

  // Embaralha dentro de cada tier para variar novos sorteios priorizando correspondências mais fortes
  const tier1 = shuffleArray(pool.candidates.filter((c) => c.matchTier === 1));
  const tier2 = shuffleArray(pool.candidates.filter((c) => c.matchTier === 2));

  // Se o usuário pediu "Sortear outra maratona", empurra episódios que não estavam na anterior para frente
  const sortWithNovelty = (list: MarathonCandidate[]) => {
    if (!previousEpisodeKeys || previousEpisodeKeys.size === 0) return list;
    const fresh = list.filter((c) => !previousEpisodeKeys.has(c.episodeKey));
    const repeated = list.filter((c) => previousEpisodeKeys.has(c.episodeKey));
    return [...fresh, ...repeated];
  };

  const orderedPool = [...sortWithNovelty(tier1), ...sortWithNovelty(tier2)];

  const selected: MarathonCandidate[] = [];
  const usedEpisodeKeys = new Set<string>();
  const seriesUseCount = new Map<string, number>();
  let totalMinutes = 0;
  let lastSeriesId: string | null = null;

  // Seleção iterativa gulosa priorizando:
  // 1) Caber no tempo restante sem ultrapassar targetMinutes
  // 2) Série ainda não usada (máxima diversidade) / menor uso
  // 3) Não repetir a série imediatamente anterior
  // 4) Tier 1 (correspondência direta) antes de Tier 2
  while (true) {
    const remaining = safeTarget - totalMinutes;
    const fitting = orderedPool.filter(
      (c) => !usedEpisodeKeys.has(c.episodeKey) && c.runtimeMinutes <= remaining
    );

    if (fitting.length === 0) break;

    fitting.sort((a, b) => {
      const aUnused = (seriesUseCount.get(a.series.id) || 0) === 0 ? 0 : 1;
      const bUnused = (seriesUseCount.get(b.series.id) || 0) === 0 ? 0 : 1;
      if (aUnused !== bUnused) return aUnused - bUnused;

      const aSameAsLast = a.series.id === lastSeriesId ? 1 : 0;
      const bSameAsLast = b.series.id === lastSeriesId ? 1 : 0;
      if (aSameAsLast !== bSameAsLast) return aSameAsLast - bSameAsLast;

      const aCount = seriesUseCount.get(a.series.id) || 0;
      const bCount = seriesUseCount.get(b.series.id) || 0;
      if (aCount !== bCount) return aCount - bCount;

      if (a.matchTier !== b.matchTier) return a.matchTier - b.matchTier;

      // Mantém a ordem embaralhada para variedade entre sorteios
      return 0;
    });

    const chosen = fitting[0];
    selected.push(chosen);
    usedEpisodeKeys.add(chosen.episodeKey);
    seriesUseCount.set(chosen.series.id, (seriesUseCount.get(chosen.series.id) || 0) + 1);
    totalMinutes += chosen.runtimeMinutes;
    lastSeriesId = chosen.series.id;
  }

  let insufficientWarning: string | undefined;

  // Caso especial: o tempo escolhido é menor do que o episódio compatível mais curto
  if (selected.length === 0) {
    const shortest = [...orderedPool].sort((a, b) => a.runtimeMinutes - b.runtimeMinutes)[0];
    selected.push(shortest);
    totalMinutes = shortest.runtimeMinutes;
    insufficientWarning = `O episódio compatível mais curto tem ~${shortest.runtimeMinutes} min (acima dos ${formatDurationMinutes(
      safeTarget
    )} escolhidos). Exibindo essa opção real sem inventar ou cortar conteúdo.`;
  } else {
    // Verifica se faltaram episódios compatíveis para alcançar a duração desejada
    const shortestRemaining = orderedPool
      .filter((c) => !usedEpisodeKeys.has(c.episodeKey))
      .reduce<number | null>(
        (min, c) => (min === null || c.runtimeMinutes < min ? c.runtimeMinutes : min),
        null
      );

    // Se esgotamos todos os episódios compatíveis e ainda ficou bem abaixo da meta
    if (shortestRemaining === null && totalMinutes < safeTarget - 18) {
      const distinctFound = pool.bySeries.size;
      insufficientWarning = `Encontramos ${pool.candidates.length} ${
        pool.candidates.length === 1 ? 'episódio compatível' : 'episódios compatíveis'
      } em ${distinctFound} ${
        distinctFound === 1 ? 'série' : 'séries'
      } (${formatDurationMinutes(totalMinutes)}), abaixo dos ${formatDurationMinutes(
        safeTarget
      )} escolhidos. Para manter a confiabilidade, exibimos apenas episódios com relação real ao tema.`;
    }
  }

  // Intercala para evitar episódios consecutivos da mesma série
  const finalOrdered = interleaveBySeries(selected);
  const items = finalOrdered.map(candidateToScheduleItem);

  const session: MarathonSession = {
    id: `marathon-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    profileId,
    themeId,
    themeLabel,
    customThemeQuery: customThemeQuery.trim(),
    targetMinutes: safeTarget,
    items,
    totalAvailableMatches: pool.candidates.length,
    totalAvailableSeries: pool.bySeries.size,
    started: false,
    createdAt: new Date().toISOString(),
    insufficientWarning,
  };

  return { session, pool };
}

/**
 * Troca APENAS um episódio específico da maratona sem gerar novamente toda a programação.
 * Garante compatibilidade temática real, sem duplicar episódios já presentes e evitando
 * colocar episódios consecutivos da mesma série.
 */
export function findReplacementForMarathonSlot(params: {
  session: MarathonSession;
  slotIndex: number;
  seriesList: Series[];
  excludeWatched: boolean;
  watchedKeys: Set<string>;
  excludedSeriesIds: Set<string>;
}): { replacement: MarathonScheduleItem | null; reason?: string } {
  const { session, slotIndex, seriesList, excludeWatched, watchedKeys, excludedSeriesIds } = params;
  const targetItem = session.items[slotIndex];
  if (!targetItem) {
    return { replacement: null, reason: 'Episódio não encontrado na programação.' };
  }

  const pool = findMarathonCandidates({
    seriesList,
    themeId: session.themeId,
    customThemeQuery: session.customThemeQuery,
    excludeWatched,
    watchedKeys,
    excludedSeriesIds,
  });

  const usedKeys = new Set(
    session.items.map((item) =>
      makeEpisodeWatchKey(item.seriesId, item.seasonNumber, item.episodeNumber)
    )
  );

  const available = pool.candidates.filter((c) => !usedKeys.has(c.episodeKey));
  if (available.length === 0) {
    return {
      replacement: null,
      reason:
        'Não há outros episódios compatíveis com este tema disponíveis para substituição sem repetir os que já estão na maratona.',
    };
  }

  const prevSeriesId = slotIndex > 0 ? session.items[slotIndex - 1].seriesId : null;
  const nextSeriesId =
    slotIndex < session.items.length - 1 ? session.items[slotIndex + 1].seriesId : null;

  const currentOtherMinutes = session.items.reduce(
    (sum, item, idx) => (idx === slotIndex ? sum : sum + item.runtimeMinutes),
    0
  );
  const seriesCounts = new Map<string, number>();
  session.items.forEach((item, idx) => {
    if (idx !== slotIndex) {
      seriesCounts.set(item.seriesId, (seriesCounts.get(item.seriesId) || 0) + 1);
    }
  });

  const shuffled = shuffleArray(available);
  shuffled.sort((a, b) => {
    // 1. Evita vizinho da mesma série
    const aAdj = a.series.id === prevSeriesId || a.series.id === nextSeriesId ? 1 : 0;
    const bAdj = b.series.id === prevSeriesId || b.series.id === nextSeriesId ? 1 : 0;
    if (aAdj !== bAdj) return aAdj - bAdj;

    // 2. Prioriza ficar dentro da duração alvo
    const aFits = currentOtherMinutes + a.runtimeMinutes <= session.targetMinutes ? 0 : 1;
    const bFits = currentOtherMinutes + b.runtimeMinutes <= session.targetMinutes ? 0 : 1;
    if (aFits !== bFits) return aFits - bFits;

    // 3. Prioriza série diferente da substituída e com menos aparições na maratona
    const aCount = seriesCounts.get(a.series.id) || 0;
    const bCount = seriesCounts.get(b.series.id) || 0;
    if (aCount !== bCount) return aCount - bCount;

    const aSameReplaced = a.series.id === targetItem.seriesId ? 1 : 0;
    const bSameReplaced = b.series.id === targetItem.seriesId ? 1 : 0;
    if (aSameReplaced !== bSameReplaced) return aSameReplaced - bSameReplaced;

    // 4. Prioriza correspondência temática mais forte
    return a.matchTier - b.matchTier;
  });

  return {
    replacement: candidateToScheduleItem(shuffled[0]),
  };
}
