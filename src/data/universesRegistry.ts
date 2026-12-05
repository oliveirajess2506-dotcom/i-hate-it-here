import arrowverseData from './universes/arrowverse.json';
import tvduData from './universes/tvdu.json';
import twduData from './universes/twdu.json';
import shondalandGreysData from './universes/shondaland-greys.json';
import boyMeetsWorldData from './universes/boy-meets-world.json';
import type {
  RawUniverseDataset,
  Series,
  UniverseDefinition,
  UniverseShowDefinition,
} from '../types';

function normTitle(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const SHARED_UNIVERSES: UniverseDefinition[] = [
  // ==========================================================================
  // 1. ARROWVERSE (DC / The CW)
  // ==========================================================================
  {
    id: 'arrowverse',
    name: 'Arrowverse (DC / The CW)',
    shortName: 'Arrowverse',
    franchise: 'DC Television',
    description:
      'Universo televisivo compartilhado iniciado por Arrow, reunindo The Flash, Constantine, Supergirl, Legends of Tomorrow, Black Lightning e Batwoman com crossovers anuais e exibição simultânea.',
    sourcesNote:
      'Datas originais de exibição e títulos verificados via TVMaze API (grade oficial The CW/CBS/NBC). Crossovers e guias recomendados baseados nos eventos oficiais da emissora The CW.',
    shows: [
      {
        slug: 'arrow',
        name: 'Arqueiro (Arrow)',
        originalName: 'Arrow',
        tvmazeId: 4,
        tmdbId: 1412,
        premiereYear: 2012,
        role: 'original',
        roleLabel: 'Série original',
        genres: ['Ação & Aventura', 'Crime', 'Drama'],
        moods: ['Ação & Heróis', 'Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 42,
        defaultStreamingBR: ['Netflix', 'Max'],
      },
      {
        slug: 'the-flash',
        name: 'The Flash',
        originalName: 'The Flash',
        tvmazeId: 13,
        tmdbId: 60735,
        premiereYear: 2014,
        role: 'spinoff',
        roleLabel: 'Derivada de Arrow',
        genres: ['Ação & Aventura', 'Ficção Científica', 'Drama'],
        moods: ['Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Netflix'],
      },
      {
        slug: 'constantine',
        name: 'Constantine',
        originalName: 'Constantine',
        tvmazeId: 15,
        tmdbId: 60743,
        premiereYear: 2014,
        role: 'related',
        roleLabel: 'Integrada ao cânone',
        genres: ['Fantasia', 'Mistério', 'Drama'],
        moods: ['Ação & Heróis', 'Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Max'],
      },
      {
        slug: 'supergirl',
        name: 'Supergirl',
        originalName: 'Supergirl',
        tvmazeId: 1850,
        tmdbId: 62688,
        premiereYear: 2015,
        role: 'related',
        roleLabel: 'Terra-38 / Terra-Prime',
        genres: ['Ação & Aventura', 'Ficção Científica', 'Drama'],
        moods: ['Ação & Heróis', 'Conforto & Leveza'],
        durationCategory: '45',
        avgRuntime: 42,
        defaultStreamingBR: ['Netflix'],
      },
      {
        slug: 'legends-of-tomorrow',
        name: "Lendas do Amanhã (DC's Legends of Tomorrow)",
        originalName: "DC's Legends of Tomorrow",
        tvmazeId: 1851,
        tmdbId: 62643,
        premiereYear: 2016,
        role: 'spinoff',
        roleLabel: 'Derivada de Arrow & Flash',
        genres: ['Ação & Aventura', 'Ficção Científica', 'Comédia'],
        moods: ['Ação & Heróis', 'Dar Risada'],
        durationCategory: '45',
        avgRuntime: 42,
        defaultStreamingBR: ['Netflix'],
      },
      {
        slug: 'black-lightning',
        name: 'Raio Negro (Black Lightning)',
        originalName: 'Black Lightning',
        tvmazeId: 20683,
        tmdbId: 71663,
        premiereYear: 2018,
        role: 'related',
        roleLabel: 'Integrada na Crise',
        genres: ['Ação & Aventura', 'Ficção Científica', 'Drama'],
        moods: ['Ação & Heróis', 'Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Netflix'],
      },
      {
        slug: 'batwoman',
        name: 'Batwoman',
        originalName: 'Batwoman',
        tvmazeId: 37776,
        tmdbId: 89247,
        premiereYear: 2019,
        role: 'spinoff',
        roleLabel: 'Introduzida em Elseworlds',
        genres: ['Ação & Aventura', 'Crime', 'Drama'],
        moods: ['Ação & Heróis', 'Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 42,
        defaultStreamingBR: ['Max'],
      },
    ],
    crossovers: [
      {
        id: 'av-barry-origin',
        title: 'Introdução de Barry Allen',
        type: 'direct_continuation',
        importance: 'recommended',
        shortExplanation:
          'Barry Allen aparece pela primeira vez em Arrow, sofre o acidente do acelerador de partículas e segue diretamente para o piloto de The Flash.',
        steps: [
          { showSlug: 'arrow', season: 2, episode: 8, partLabel: 'Parte 1', note: 'Barry Allen chega a Starling City.' },
          { showSlug: 'arrow', season: 2, episode: 9, partLabel: 'Parte 2', note: 'Barry retorna a Central City e é atingido pelo raio.' },
          { showSlug: 'the-flash', season: 1, episode: 1, partLabel: 'Continuação', note: 'Piloto de The Flash com participação de Oliver Queen.' },
        ],
      },
      {
        id: 'av-flash-vs-arrow',
        title: 'Flash vs. Arrow',
        type: 'crossover',
        importance: 'required',
        shortExplanation:
          'Primeiro grande crossover anual em duas partes entre The Flash e Arrow, com as equipes se unindo em Central City e Starling City.',
        steps: [
          { showSlug: 'the-flash', season: 1, episode: 8, partLabel: 'Parte 1', note: 'Flash vs. Arrow em Central City.' },
          { showSlug: 'arrow', season: 3, episode: 8, partLabel: 'Parte 2', note: 'The Brave and the Bold em Starling City.' },
        ],
      },
      {
        id: 'av-all-star-team-up',
        title: 'Visita de Felicity e Ray Palmer',
        type: 'guest_appearance',
        importance: 'optional',
        shortExplanation:
          'Felicity Smoak e Ray Palmer (Átomo), de Arrow, visitam os Laboratórios S.T.A.R. para ajudar Barry em Central City.',
        steps: [
          { showSlug: 'the-flash', season: 1, episode: 18, partLabel: 'Participação', note: 'Felicity e Ray Palmer ajudam Barry.' },
        ],
      },
      {
        id: 'av-season-finale-assist',
        title: 'Aliança nas Finais (Flash S1 / Arrow S3)',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'Oliver ajuda Barry contra o Flash Reverso em Rogue Air e Barry retribui resgatando a equipe de Oliver em Nanda Parbat.',
        steps: [
          { showSlug: 'the-flash', season: 1, episode: 22, partLabel: 'Participação 1', note: 'Oliver ajuda Barry em Central City.' },
          { showSlug: 'arrow', season: 3, episode: 23, partLabel: 'Participação 2', note: 'Barry resgata a Equipe Arrow em Nanda Parbat.' },
        ],
      },
      {
        id: 'av-constantine-haunted',
        title: 'John Constantine entra no Arrowverse',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'Após os eventos de sua série solo, John Constantine ajuda Oliver Queen a restaurar a alma de Sara Lance, oficializando a série Constantine no cânone.',
        steps: [
          { showSlug: 'constantine', season: 1, episode: 13, partLabel: 'Série anterior', note: 'Final da série solo de Constantine.' },
          { showSlug: 'arrow', season: 4, episode: 5, partLabel: 'Integração', note: 'Constantine ajuda a restaurar a alma de Sara Lance.' },
        ],
      },
      {
        id: 'av-heroes-join-forces',
        title: 'Heroes Join Forces (Origem das Lendas)',
        type: 'crossover',
        importance: 'required',
        shortExplanation:
          'Crossover em duas partes contra Vandal Savage que apresenta a Mulher-Gavião e o Gavião Negro e estabelece a premissa de Legends of Tomorrow.',
        steps: [
          { showSlug: 'the-flash', season: 2, episode: 8, partLabel: 'Parte 1', note: 'Legends of Today.' },
          { showSlug: 'arrow', season: 4, episode: 8, partLabel: 'Parte 2', note: 'Legends of Yesterday.' },
          { showSlug: 'legends-of-tomorrow', season: 1, episode: 1, partLabel: 'Série derivada', note: 'Estreia de Legends of Tomorrow.' },
        ],
      },
      {
        id: 'av-worlds-finest',
        title: 'Worlds Finest (Flash na Terra-38)',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'Barry Allen atravessa acidentalmente uma fenda dimensional até a Terra-38 e conhece Kara Danvers (Supergirl) pela primeira vez.',
        steps: [
          { showSlug: 'supergirl', season: 1, episode: 18, partLabel: 'Crossover interdimensional', note: 'Barry visita National City na Terra-38.' },
        ],
      },
      {
        id: 'av-invasion',
        title: 'Invasão! (Invasion!)',
        type: 'shared_event',
        importance: 'required',
        shortExplanation:
          'Primeiro grande evento unindo Supergirl, The Flash, Arrow e Legends of Tomorrow contra a invasão alienígena dos Dominadores.',
        steps: [
          { showSlug: 'supergirl', season: 2, episode: 8, partLabel: 'Prólogo', note: 'Barry e Cisco recrutam Kara no final do episódio.' },
          { showSlug: 'the-flash', season: 3, episode: 8, partLabel: 'Parte 1', note: 'Os heróis se reúnem em Central City.' },
          { showSlug: 'arrow', season: 5, episode: 8, partLabel: 'Parte 2', note: 'Os heróis presos na realidade simulada (100º ep. de Arrow).' },
          { showSlug: 'legends-of-tomorrow', season: 2, episode: 7, partLabel: 'Parte 3', note: 'Batalha final contra os Dominadores.' },
        ],
      },
      {
        id: 'av-duet',
        title: 'Dueto (Crossover Musical)',
        type: 'two_part_story',
        importance: 'recommended',
        shortExplanation:
          'O Music Meister ataca Kara no final de Star-Crossed e a história continua diretamente no episódio musical Duet em The Flash.',
        steps: [
          { showSlug: 'supergirl', season: 2, episode: 16, partLabel: 'Gancho', note: 'Music Meister coloca Kara em coma nos minutos finais.' },
          { showSlug: 'the-flash', season: 3, episode: 17, partLabel: 'Episódio musical', note: 'Barry e Kara precisam cantar juntos para escapar.' },
        ],
      },
      {
        id: 'av-crisis-earth-x',
        title: 'Crise na Terra-X (Crisis on Earth-X)',
        type: 'shared_event',
        importance: 'required',
        shortExplanation:
          'Evento contínuo em 4 partes durante o casamento de Barry e Iris, quando vilões da Terra-X invadem a Terra-1.',
        steps: [
          { showSlug: 'supergirl', season: 3, episode: 8, partLabel: 'Parte 1', note: 'Ataque durante o casamento.' },
          { showSlug: 'arrow', season: 6, episode: 8, partLabel: 'Parte 2', note: 'Os heróis são enviados à Terra-X.' },
          { showSlug: 'the-flash', season: 4, episode: 8, partLabel: 'Parte 3', note: 'Fuga da Terra-X com ajuda da Resistência.' },
          { showSlug: 'legends-of-tomorrow', season: 3, episode: 8, partLabel: 'Parte 4', note: 'Confronto final em Central City.' },
        ],
      },
      {
        id: 'av-elseworlds',
        title: 'Outros Mundos (Elseworlds)',
        type: 'shared_event',
        importance: 'required',
        shortExplanation:
          'Evento em 3 partes em que Oliver e Barry trocam de vidas, apresenta Kate Kane (Batwoman) em Gotham e prepara o terreno para a Crise nas Infinitas Terras.',
        steps: [
          { showSlug: 'the-flash', season: 5, episode: 9, partLabel: 'Parte 1', note: 'Oliver e Barry acordam em vidas trocadas.' },
          { showSlug: 'arrow', season: 7, episode: 9, partLabel: 'Parte 2', note: 'Visita a Gotham City e encontro com Batwoman.' },
          { showSlug: 'supergirl', season: 4, episode: 9, partLabel: 'Parte 3', note: 'Confronto final e aviso do Monitor sobre a Crise.' },
        ],
      },
      {
        id: 'av-crisis-infinite-earths',
        title: 'Crise nas Infinitas Terras',
        type: 'shared_event',
        importance: 'required',
        shortExplanation:
          'O maior evento do Arrowverse (5 partes oficiais + tie-in direto de Black Lightning) que destrói o multiverso antigo e funde Supergirl, Black Lightning, Batwoman, Flash, Arrow e Legends na Terra-Prime.',
        steps: [
          { showSlug: 'supergirl', season: 5, episode: 9, partLabel: 'Parte 1', note: 'O ataque da antimatéria começa na Terra-38.' },
          { showSlug: 'batwoman', season: 1, episode: 9, partLabel: 'Parte 2', note: 'Busca pelos Paragons no multiverso.' },
          { showSlug: 'black-lightning', season: 3, episode: 9, partLabel: 'Tie-in direto', note: 'A Terra de Jefferson Pierce é atingida pela Crise antes da Parte 3.' },
          { showSlug: 'the-flash', season: 6, episode: 9, partLabel: 'Parte 3', note: 'Raio Negro se junta aos heróis; queda do multiverso.' },
          { showSlug: 'arrow', season: 8, episode: 8, partLabel: 'Parte 4', note: 'Oliver como Espectro enfrenta o Anti-Monitor.' },
          { showSlug: 'legends-of-tomorrow', season: 5, episode: 1, partLabel: 'Parte 5', note: 'Nascimento da Terra-Prime e batalha final.' },
        ],
      },
      {
        id: 'av-armageddon',
        title: 'Armageddon (Evento em 5 Partes)',
        type: 'shared_event',
        importance: 'recommended',
        shortExplanation:
          'Arco especial de 5 episódios em The Flash S8 com participações de Ray Palmer (Legends), Batwoman, Alex Danvers (Supergirl), Raio Negro e Mia Queen (Arrow).',
        steps: [
          { showSlug: 'the-flash', season: 8, episode: 1, partLabel: 'Parte 1', note: 'Participação de Ray Palmer (Átomo).' },
          { showSlug: 'the-flash', season: 8, episode: 2, partLabel: 'Parte 2', note: 'Participação de Alex Danvers (Sentinela).' },
          { showSlug: 'the-flash', season: 8, episode: 3, partLabel: 'Parte 3', note: 'Participação de Jefferson Pierce (Raio Negro).' },
          { showSlug: 'the-flash', season: 8, episode: 4, partLabel: 'Parte 4', note: 'Participação de Ryan Wilder (Batwoman) e Damien Darhk.' },
          { showSlug: 'the-flash', season: 8, episode: 5, partLabel: 'Parte 5', note: 'Participação de Mia Queen (Arqueira Verde).' },
        ],
      },
      {
        id: 'av-flash-s9-oliver',
        title: 'Reencontro Final com Oliver Queen',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'Episódio comemorativo na temporada final de The Flash reunindo Barry Allen, Oliver Queen (Espectro), John Diggle e Wally West.',
        steps: [
          { showSlug: 'the-flash', season: 9, episode: 9, partLabel: 'Participação especial', note: 'Oliver Queen retorna para ajudar Barry.' },
        ],
      },
    ],
    chronologicalBlocks: [
      {
        id: 'av-chrono-1',
        eraLabel: '2012–2014 · Origem em Starling City',
        label: 'Arrow (Temporadas 1 e 2)',
        description:
          'Início da linha do tempo principal na Terra-1. Os flashbacks de Arrow S1–S5 revisitam os 5 anos de Oliver em Lian Yu (2007–2012), mas são estruturados dentro da narrativa do presente.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'arrow', season: 1 },
          { showSlug: 'arrow', season: 2 },
        ],
      },
      {
        id: 'av-chrono-2',
        eraLabel: '2014–2015 · Surgimento de The Flash e Constantine',
        label: 'Arrow T3, The Flash T1 e Constantine T1',
        description:
          'The Flash estreia simultaneamente a Arrow T3 após o acidente do acelerador. Constantine ocorre em paralelo neste período antes de cruzar com Arrow na Temporada 4.',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Os episódios solo de Constantine (2014–2015) não têm datas exatas amarradas dia a dia a Arrow T3, mas ocorrem antes de Arrow S04E05.',
        slices: [
          { showSlug: 'arrow', season: 3 },
          { showSlug: 'the-flash', season: 1 },
          { showSlug: 'constantine', season: 1 },
        ],
      },
      {
        id: 'av-chrono-3',
        eraLabel: '2015–2016 · Expansão do Multiverso e Viagens no Tempo',
        label: 'Arrow T4, The Flash T2, Supergirl T1 e Legends T1',
        description:
          'Supergirl se passa na Terra-38 em paralelo à Terra-1 (convergindo em Worlds Finest). Legends of Tomorrow viaja por diversas eras históricas a partir de 2016.',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Legends of Tomorrow envolve viagens constantes ao passado e futuro; sua posição na linha do tempo segue o ponto de partida da equipe em 2016.',
        slices: [
          { showSlug: 'arrow', season: 4 },
          { showSlug: 'the-flash', season: 2 },
          { showSlug: 'supergirl', season: 1 },
          { showSlug: 'legends-of-tomorrow', season: 1 },
        ],
      },
      {
        id: 'av-chrono-4',
        eraLabel: '2016–2017 · Era Invasão!',
        label: 'Arrow T5, The Flash T3, Supergirl T2 e Legends T2',
        description: 'Eventos simultâneos incluindo o evento Invasão! e o crossover musical Dueto.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 5 },
          { showSlug: 'the-flash', season: 3 },
          { showSlug: 'supergirl', season: 2 },
          { showSlug: 'legends-of-tomorrow', season: 2 },
        ],
      },
      {
        id: 'av-chrono-5',
        eraLabel: '2017–2018 · Crise na Terra-X e Raio Negro',
        label: 'Arrow T6, The Flash T4, Supergirl T3, Legends T3 e Black Lightning T1',
        description:
          'Black Lightning começa em uma Terra separada em paralelo até ser unificada na Crise nas Infinitas Terras.',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Antes da Crise (2019), Black Lightning ocorria em uma Terra independente sem sincronia de calendário exata com a Terra-1.',
        slices: [
          { showSlug: 'arrow', season: 6 },
          { showSlug: 'the-flash', season: 4 },
          { showSlug: 'supergirl', season: 3 },
          { showSlug: 'legends-of-tomorrow', season: 3 },
          { showSlug: 'black-lightning', season: 1 },
        ],
      },
      {
        id: 'av-chrono-6',
        eraLabel: '2018–2019 · Outros Mundos (Elseworlds)',
        label: 'Arrow T7, The Flash T5, Supergirl T4, Legends T4 e Black Lightning T2',
        description:
          'Nota cronológica: Batwoman S01E01–E04 se passam cronologicamente um pouco antes de Elseworlds (quando Kate Kane já atua em Gotham), enquanto os flashforwards de Arrow T7 mostram o futuro em 2040.',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Os 4 primeiros episódios de Batwoman T1 são prequel de Elseworlds; os demais seguem após o evento.',
        slices: [
          { showSlug: 'batwoman', season: 1, fromEpisode: 1, toEpisode: 4 },
          { showSlug: 'arrow', season: 7 },
          { showSlug: 'the-flash', season: 5 },
          { showSlug: 'supergirl', season: 4 },
          { showSlug: 'legends-of-tomorrow', season: 4 },
          { showSlug: 'black-lightning', season: 2 },
        ],
      },
      {
        id: 'av-chrono-7',
        eraLabel: '2019–2020 · Crise nas Infinitas Terras e Terra-Prime',
        label: 'Arrow T8, Flash T6, Supergirl T5, Legends T5, Batwoman T1 (E05+) e Black Lightning T3',
        description:
          'A Crise nas Infinitas Terras reinicia o multiverso e une todos os heróis na mesma Terra-Prime.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 8 },
          { showSlug: 'the-flash', season: 6 },
          { showSlug: 'supergirl', season: 5 },
          { showSlug: 'legends-of-tomorrow', season: 5 },
          { showSlug: 'batwoman', season: 1, fromEpisode: 5 },
          { showSlug: 'black-lightning', season: 3 },
        ],
      },
      {
        id: 'av-chrono-8',
        eraLabel: '2021–2023 · Era Pós-Crise na Terra-Prime',
        label: 'Temporadas finais de Flash, Supergirl, Legends, Batwoman e Black Lightning',
        description:
          'Acontecimentos pós-Crise até o desfecho definitivo do Arrowverse em The Flash Temporada 9.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'the-flash', season: 7 },
          { showSlug: 'supergirl', season: 6 },
          { showSlug: 'legends-of-tomorrow', season: 6 },
          { showSlug: 'batwoman', season: 2 },
          { showSlug: 'black-lightning', season: 4 },
          { showSlug: 'the-flash', season: 8 },
          { showSlug: 'legends-of-tomorrow', season: 7 },
          { showSlug: 'batwoman', season: 3 },
          { showSlug: 'the-flash', season: 9 },
        ],
      },
    ],
    recommendedBlocks: [
      {
        id: 'av-rec-1',
        eraLabel: 'Fase 1 · Fundações',
        label: 'Arrow T1 e T2 (antes do surgimento de Flash)',
        description:
          'Comece pelas duas primeiras temporadas de Arrow, que apresentam Oliver Queen, Sara Lance e a primeira aparição de Barry Allen (S02E08–E09).',
        ordering: 'sequential',
        slices: [
          { showSlug: 'arrow', season: 1 },
          { showSlug: 'arrow', season: 2 },
        ],
      },
      {
        id: 'av-rec-2',
        eraLabel: 'Fase 2 · Flash vs. Arrow & Constantine',
        label: 'Arrow T3 + The Flash T1 intercalados + Constantine antes de Arrow T4',
        description:
          'Intercala Arrow T3 e The Flash T1 preservando Flash vs. Arrow (S01E08 → S03E08) e finaliza Constantine antes de sua participação em Arrow S04E05.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 3 },
          { showSlug: 'the-flash', season: 1 },
          { showSlug: 'constantine', season: 1 },
        ],
      },
      {
        id: 'av-rec-3',
        eraLabel: 'Fase 3 · Origem das Lendas e Supergirl',
        label: 'Arrow T4, Flash T2, Supergirl T1 e Legends T1',
        description:
          'Acompanhe o crossover Heroes Join Forces antes da estreia de Legends of Tomorrow e o encontro interdimensional em Worlds Finest.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 4 },
          { showSlug: 'the-flash', season: 2 },
          { showSlug: 'supergirl', season: 1 },
          { showSlug: 'legends-of-tomorrow', season: 1 },
        ],
      },
      {
        id: 'av-rec-4',
        eraLabel: 'Fase 4 · Invasão! e Dueto',
        label: 'Arrow T5, Flash T3, Supergirl T2 e Legends T2',
        description:
          'Mantém a ordem exata de Invasão! (Supergirl S02E08 → Flash S03E08 → Arrow S05E08 → Legends S02E07) e do crossover musical Dueto.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 5 },
          { showSlug: 'the-flash', season: 3 },
          { showSlug: 'supergirl', season: 2 },
          { showSlug: 'legends-of-tomorrow', season: 2 },
        ],
      },
      {
        id: 'av-rec-5',
        eraLabel: 'Fase 5 · Crise na Terra-X',
        label: 'Arrow T6, Flash T4, Supergirl T3, Legends T3 e Black Lightning T1',
        description:
          'As 4 partes de Crise na Terra-X ficam em sequência contínua sem spoilers entre as séries.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 6 },
          { showSlug: 'the-flash', season: 4 },
          { showSlug: 'supergirl', season: 3 },
          { showSlug: 'legends-of-tomorrow', season: 3 },
          { showSlug: 'black-lightning', season: 1 },
        ],
      },
      {
        id: 'av-rec-6',
        eraLabel: 'Fase 6 · Outros Mundos (Elseworlds)',
        label: 'Arrow T7, Flash T5, Supergirl T4, Legends T4 e Black Lightning T2',
        description:
          'Prepara a chegada de Batwoman e o aviso do Monitor sobre a Crise iminente.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 7 },
          { showSlug: 'the-flash', season: 5 },
          { showSlug: 'supergirl', season: 4 },
          { showSlug: 'legends-of-tomorrow', season: 4 },
          { showSlug: 'black-lightning', season: 2 },
        ],
      },
      {
        id: 'av-rec-7',
        eraLabel: 'Fase 7 · Crise nas Infinitas Terras',
        label: 'Temporadas da Crise em sequência oficial do evento',
        description:
          'Inclui o tie-in de Black Lightning S03E09 antes da Parte 3 e mantém as 5 partes oficiais na ordem exata da narrativa.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'arrow', season: 8 },
          { showSlug: 'the-flash', season: 6 },
          { showSlug: 'supergirl', season: 5 },
          { showSlug: 'batwoman', season: 1 },
          { showSlug: 'black-lightning', season: 3 },
          { showSlug: 'legends-of-tomorrow', season: 5 },
        ],
      },
      {
        id: 'av-rec-8',
        eraLabel: 'Fase 8 · Conclusão da Terra-Prime',
        label: 'Temporadas finais até o encerramento em The Flash T9',
        description:
          'Encerra cada série na ordem ideal de continuidade, incluindo o evento Armageddon em The Flash T8 e o reencontro final em The Flash S09E09.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'the-flash', season: 7 },
          { showSlug: 'supergirl', season: 6 },
          { showSlug: 'legends-of-tomorrow', season: 6 },
          { showSlug: 'batwoman', season: 2 },
          { showSlug: 'black-lightning', season: 4 },
          { showSlug: 'the-flash', season: 8 },
          { showSlug: 'legends-of-tomorrow', season: 7 },
          { showSlug: 'batwoman', season: 3 },
          { showSlug: 'the-flash', season: 9 },
        ],
      },
    ],
  },

  // ==========================================================================
  // 2. UNIVERSO DE THE VAMPIRE DIARIES (TVDU)
  // ==========================================================================
  {
    id: 'tvdu',
    name: 'Universo de The Vampire Diaries',
    shortName: 'Universo TVD',
    franchise: 'The Vampire Diaries Universe (TVDU)',
    description:
      'Trilogia sobrenatural de Mystic Falls e Nova Orleans reunindo The Vampire Diaries, The Originals e Legacies, com exibição simultânea, saltos temporais e crossovers verificados.',
    sourcesNote:
      'Datas de exibição verificadas via TVMaze API (The CW). Cronologia interna baseada nos saltos temporais oficiais das séries (3 anos em TVD T7, 5 anos em TO T4, 7 anos em TO T5 e 2 anos antes de Legacies).',
    shows: [
      {
        slug: 'the-vampire-diaries',
        name: 'The Vampire Diaries',
        originalName: 'The Vampire Diaries',
        tvmazeId: 63,
        tmdbId: 18165,
        premiereYear: 2009,
        role: 'original',
        roleLabel: 'Série original',
        genres: ['Drama', 'Fantasia', 'Romance'],
        moods: ['Drama & Mistério', 'Nostalgia'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Max', 'Prime Video'],
      },
      {
        slug: 'the-originals',
        name: 'Os Originais (The Originals)',
        originalName: 'The Originals',
        tvmazeId: 62,
        tmdbId: 46896,
        premiereYear: 2013,
        role: 'spinoff',
        roleLabel: 'Derivada de TVD',
        genres: ['Drama', 'Fantasia', 'Mistério'],
        moods: ['Drama & Mistério', 'Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 42,
        defaultStreamingBR: ['Max', 'Prime Video'],
      },
      {
        slug: 'legacies',
        name: 'Legacies',
        originalName: 'Legacies',
        tvmazeId: 36708,
        tmdbId: 79460,
        premiereYear: 2018,
        role: 'spinoff',
        roleLabel: 'Derivada de The Originals',
        genres: ['Drama', 'Fantasia', 'Mistério'],
        moods: ['Drama & Mistério', 'Conforto & Leveza'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Max'],
      },
    ],
    crossovers: [
      {
        id: 'tvdu-backdoor-pilot',
        title: 'Piloto Derivado: Os Originais em Nova Orleans',
        type: 'direct_continuation',
        importance: 'required',
        shortExplanation:
          'Klaus viaja a Nova Orleans em TVD S04E20; o primeiro episódio de The Originals revisita os mesmos acontecimentos sob o ponto de vista de Elijah e dá início à série derivada.',
        steps: [
          { showSlug: 'the-vampire-diaries', season: 4, episode: 20, partLabel: 'Piloto em TVD', note: 'Klaus descobre a conspiração das bruxas e a gravidez de Hayley.' },
          { showSlug: 'the-originals', season: 1, episode: 1, partLabel: 'Início de TO', note: 'Os mesmos eventos vistos pelos olhos de Elijah.' },
        ],
      },
      {
        id: 'tvdu-500-years',
        title: 'Visita de Klaus e Rebekah a Mystic Falls',
        type: 'guest_appearance',
        importance: 'optional',
        shortExplanation:
          'No 100º episódio de The Vampire Diaries, Klaus e Rebekah fazem uma participação especial retornando brevemente de Nova Orleans.',
        steps: [
          { showSlug: 'the-vampire-diaries', season: 5, episode: 11, partLabel: 'Participação especial', note: 'Klaus e Rebekah visitam Mystic Falls.' },
        ],
      },
      {
        id: 'tvdu-2016-crossover',
        title: 'Crossover TVD & The Originals (2016)',
        type: 'crossover',
        importance: 'required',
        shortExplanation:
          'Fugindo da caçadora Rayna Cruz, Stefan Salvatore se refugia em Nova Orleans e precisa da ajuda de Klaus Mikaelson; a história começa em TVD e termina em The Originals na mesma noite.',
        steps: [
          { showSlug: 'the-vampire-diaries', season: 7, episode: 14, partLabel: 'Parte 1 (TVD)', note: 'Moonlight on the Bayou — Stefan chega a Nova Orleans.' },
          { showSlug: 'the-originals', season: 3, episode: 14, partLabel: 'Parte 2 (TO)', note: 'A Streetcar Named Desire — Stefan ajuda a salvar os irmãos Mikaelson.' },
        ],
      },
      {
        id: 'tvdu-matt-donovan',
        title: 'Participação de Matt Donovan em The Originals',
        type: 'guest_appearance',
        importance: 'optional',
        shortExplanation:
          'Finn e Elijah passam por Mystic Falls e cruzam o caminho do xerife Matt Donovan.',
        steps: [
          { showSlug: 'the-originals', season: 3, episode: 17, partLabel: 'Participação', note: 'Matt Donovan confronta os Mikaelson em Mystic Falls.' },
        ],
      },
      {
        id: 'tvdu-alaric-connection',
        title: 'Conexão com a Escola Salvatore',
        type: 'important_reference',
        importance: 'recommended',
        shortExplanation:
          'Alaric Saltzman aparece em The Originals entregando um artefato e conectando o futuro de Hope Mikaelson à Escola Salvatore para Jovens e Superdotados.',
        steps: [
          { showSlug: 'the-originals', season: 4, episode: 2, partLabel: 'Referência / Alaric', note: 'Participação de Alaric Saltzman.' },
        ],
      },
      {
        id: 'tvdu-legacies-setup',
        title: 'Ponte Direta para Legacies',
        type: 'direct_continuation',
        importance: 'required',
        shortExplanation:
          'Hope Mikaelson retorna à Escola Salvatore em Mystic Falls com Caroline e Alaric na temporada final de The Originals, preparando diretamente o início de Legacies.',
        steps: [
          { showSlug: 'the-originals', season: 5, episode: 12, partLabel: 'Preparação', note: 'The Tale of Two Wolves — visita à Escola Salvatore.' },
          { showSlug: 'legacies', season: 1, episode: 1, partLabel: 'Continuação', note: 'Dois anos após o final de The Originals.' },
        ],
      },
      {
        id: 'tvdu-mikaelson-reunion',
        title: 'Reunião da Família Mikaelson em Legacies',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'Rebekah, Freya, Kol e Marcel retornam em participações especiais na temporada final de Legacies para ajudar Hope Mikaelson.',
        steps: [
          { showSlug: 'legacies', season: 4, episode: 5, partLabel: 'Participação 1', note: 'Rebekah Mikaelson encontra Hope.' },
          { showSlug: 'legacies', season: 4, episode: 15, partLabel: 'Reunião familiar', note: 'Rebekah, Freya, Kol e Marcel se reúnem por Hope.' },
        ],
      },
    ],
    chronologicalBlocks: [
      {
        id: 'tvdu-chrono-1',
        eraLabel: '2009–2011 · Mystic Falls antes de Nova Orleans',
        label: 'The Vampire Diaries (T1 até T4E19)',
        description:
          'A história começa em Mystic Falls até a viagem de Klaus a Nova Orleans em S04E20. Flashbacks recorrentes retratam o século X (origem dos Mikaelson) e 1864 (irmãos Salvatore).',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-vampire-diaries', season: 1 },
          { showSlug: 'the-vampire-diaries', season: 2 },
          { showSlug: 'the-vampire-diaries', season: 3 },
          { showSlug: 'the-vampire-diaries', season: 4, fromEpisode: 1, toEpisode: 19 },
        ],
      },
      {
        id: 'tvdu-chrono-2',
        eraLabel: '2011 · Piloto simultâneo em Nova Orleans',
        label: 'TVD S04E20 + The Originals S01E01 + Final de TVD T4',
        description:
          'TVD S04E20 e The Originals S01E01 retratam os mesmos acontecimentos sob perspectivas diferentes, seguidos pela formatura em TVD S04E21–E23.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-vampire-diaries', season: 4, fromEpisode: 20, toEpisode: 20 },
          { showSlug: 'the-originals', season: 1, fromEpisode: 1, toEpisode: 1 },
          { showSlug: 'the-vampire-diaries', season: 4, fromEpisode: 21, toEpisode: 23 },
        ],
      },
      {
        id: 'tvdu-chrono-3',
        eraLabel: '2011–2014 · Linhas Paralelas (Mystic Falls & Nova Orleans)',
        label: 'TVD T5–T7E14 intercalados com The Originals T1E02–T3E14',
        description:
          'As duas séries avançam em paralelo até convergirem exatamente no crossover de 2016 (TVD S07E14 → TO S03E14).',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Entre o piloto de The Originals e o crossover de 2016, a maioria dos episódios não possui dia exato confirmado em relação à outra série; o intercalamento segue as datas oficiais de exibição dentro de cada período.',
        slices: [
          { showSlug: 'the-vampire-diaries', season: 5 },
          { showSlug: 'the-originals', season: 1, fromEpisode: 2 },
          { showSlug: 'the-vampire-diaries', season: 6 },
          { showSlug: 'the-originals', season: 2 },
          { showSlug: 'the-vampire-diaries', season: 7, fromEpisode: 1, toEpisode: 14 },
          { showSlug: 'the-originals', season: 3, fromEpisode: 1, toEpisode: 14 },
        ],
      },
      {
        id: 'tvdu-chrono-4',
        eraLabel: '2014 · Conclusão de The Originals T3 (antes do salto de TVD)',
        label: 'The Originals T3E15–E22',
        description:
          'O restante de The Originals T3 ocorre logo após o crossover, antes do salto temporal de 3 anos que ocorre na reta final de TVD T7.',
        ordering: 'sequential',
        slices: [{ showSlug: 'the-originals', season: 3, fromEpisode: 15 }],
      },
      {
        id: 'tvdu-chrono-5',
        eraLabel: '2017–2018 · Salto de 3 anos e Desfecho de TVD',
        label: 'The Vampire Diaries T7E15–E22 e Temporada 8',
        description:
          'Após o salto temporal de 3 anos em TVD, a série principal chega à conclusão e inaugura a Escola Salvatore em Mystic Falls.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-vampire-diaries', season: 7, fromEpisode: 15 },
          { showSlug: 'the-vampire-diaries', season: 8 },
        ],
      },
      {
        id: 'tvdu-chrono-6',
        eraLabel: '2019–2026 · Saltos Temporais dos Mikaelson',
        label: 'The Originals Temporadas 4 e 5',
        description:
          'The Originals T4 começa após um salto de 5 anos (Hope criança) e T5 ocorre após mais 7 anos (Hope adolescente na Escola Salvatore).',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-originals', season: 4 },
          { showSlug: 'the-originals', season: 5 },
        ],
      },
      {
        id: 'tvdu-chrono-7',
        eraLabel: '2028–2030 · Nova Geração na Escola Salvatore',
        label: 'Legacies (Temporadas 1 a 4)',
        description:
          'Começa 2 anos após os acontecimentos finais de The Originals T5, acompanhando Hope Mikaelson e os alunos da Escola Salvatore.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'legacies', season: 1 },
          { showSlug: 'legacies', season: 2 },
          { showSlug: 'legacies', season: 3 },
          { showSlug: 'legacies', season: 4 },
        ],
      },
    ],
    recommendedBlocks: [
      {
        id: 'tvdu-rec-1',
        eraLabel: 'Fase 1 · Origem em Mystic Falls',
        label: 'The Vampire Diaries (Temporadas 1 a 4)',
        description:
          'Assista às 4 primeiras temporadas completas de TVD antes de iniciar The Originals, evitando interromper o clímax da formatura após S04E20.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-vampire-diaries', season: 1 },
          { showSlug: 'the-vampire-diaries', season: 2 },
          { showSlug: 'the-vampire-diaries', season: 3 },
          { showSlug: 'the-vampire-diaries', season: 4 },
        ],
      },
      {
        id: 'tvdu-rec-2',
        eraLabel: 'Fase 2 · Exibição Paralela até o Crossover',
        label: 'TVD T5–T7E14 e The Originals T1–T3E14 intercalados',
        description:
          'Intercala as duas séries na cadência original até o grande crossover de 2016 (TVD S07E14 → TO S03E14), preservando todas as participações e referências.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'the-vampire-diaries', season: 5 },
          { showSlug: 'the-originals', season: 1 },
          { showSlug: 'the-vampire-diaries', season: 6 },
          { showSlug: 'the-originals', season: 2 },
          { showSlug: 'the-vampire-diaries', season: 7, fromEpisode: 1, toEpisode: 14 },
          { showSlug: 'the-originals', season: 3, fromEpisode: 1, toEpisode: 14 },
        ],
      },
      {
        id: 'tvdu-rec-3',
        eraLabel: 'Fase 3 · Finais de TVD e The Originals T3',
        label: 'The Originals T3E15–E22 → TVD T7E15–T8',
        description:
          'Conclui The Originals T3 antes do salto temporal de TVD e encerra The Vampire Diaries sem spoilers sobre a Escola Salvatore em The Originals T4.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-originals', season: 3, fromEpisode: 15 },
          { showSlug: 'the-vampire-diaries', season: 7, fromEpisode: 15 },
          { showSlug: 'the-vampire-diaries', season: 8 },
        ],
      },
      {
        id: 'tvdu-rec-4',
        eraLabel: 'Fase 4 · Legado Mikaelson',
        label: 'The Originals T4–T5 → Legacies T1–T4',
        description:
          'Encerra a jornada de Klaus e Hayley em Nova Orleans e segue diretamente para Legacies.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-originals', season: 4 },
          { showSlug: 'the-originals', season: 5 },
          { showSlug: 'legacies', season: 1 },
          { showSlug: 'legacies', season: 2 },
          { showSlug: 'legacies', season: 3 },
          { showSlug: 'legacies', season: 4 },
        ],
      },
    ],
  },

  // ==========================================================================
  // 3. UNIVERSO DE THE WALKING DEAD (TWDU)
  // ==========================================================================
  {
    id: 'twdu',
    name: 'Universo de The Walking Dead',
    shortName: 'Universo TWD',
    franchise: 'The Walking Dead Universe (AMC)',
    description:
      'Franquia pós-apocalíptica da AMC reunindo The Walking Dead, Fear the Walking Dead, World Beyond, Tales of the Walking Dead, Dead City, Daryl Dixon e a minissérie The Ones Who Live.',
    sourcesNote:
      'Datas de lançamento verificadas via TVMaze API (AMC). Cronologia interna baseada na linha do tempo documentada pela AMC e por guias verificados da franquia, com marcação explícita de episódios antológicos ou saltos temporais aproximados.',
    shows: [
      {
        slug: 'the-walking-dead',
        name: 'The Walking Dead',
        originalName: 'The Walking Dead',
        tvmazeId: 73,
        tmdbId: 1402,
        premiereYear: 2010,
        role: 'original',
        roleLabel: 'Série original',
        genres: ['Drama', 'Ação & Aventura', 'Ficção Científica'],
        moods: ['Drama & Mistério', 'Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 45,
        defaultStreamingBR: ['Disney+', 'Netflix'],
      },
      {
        slug: 'fear-the-walking-dead',
        name: 'Fear the Walking Dead',
        originalName: 'Fear the Walking Dead',
        tvmazeId: 1824,
        tmdbId: 62286,
        premiereYear: 2015,
        role: 'spinoff',
        roleLabel: 'Derivada / Prequel inicial',
        genres: ['Drama', 'Ação & Aventura', 'Ficção Científica'],
        moods: ['Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 45,
        defaultStreamingBR: ['Prime Video'],
      },
      {
        slug: 'twd-world-beyond',
        name: 'The Walking Dead: World Beyond',
        originalName: 'The Walking Dead: World Beyond',
        tvmazeId: 45194,
        tmdbId: 94305,
        premiereYear: 2020,
        role: 'spinoff',
        roleLabel: 'Derivada (Arco CRM)',
        genres: ['Drama', 'Ficção Científica', 'Mistério'],
        moods: ['Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 45,
        defaultStreamingBR: ['Prime Video'],
      },
      {
        slug: 'tales-of-the-walking-dead',
        name: 'Tales of the Walking Dead',
        originalName: 'Tales of the Walking Dead',
        tvmazeId: 50287,
        tmdbId: 136248,
        premiereYear: 2022,
        role: 'related',
        roleLabel: 'Série antológica',
        genres: ['Drama', 'Mistério', 'Ficção Científica'],
        moods: ['Drama & Mistério'],
        durationCategory: '45',
        avgRuntime: 45,
        defaultStreamingBR: ['Prime Video'],
      },
      {
        slug: 'twd-dead-city',
        name: 'The Walking Dead: Dead City',
        originalName: 'The Walking Dead: Dead City',
        tvmazeId: 60879,
        tmdbId: 194583,
        premiereYear: 2023,
        role: 'spinoff',
        roleLabel: 'Sequência (Maggie & Negan)',
        genres: ['Drama', 'Ação & Aventura'],
        moods: ['Drama & Mistério', 'Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 45,
        defaultStreamingBR: ['Prime Video'],
      },
      {
        slug: 'twd-daryl-dixon',
        name: 'The Walking Dead: Daryl Dixon',
        originalName: 'The Walking Dead: Daryl Dixon',
        tvmazeId: 64501,
        tmdbId: 211684,
        premiereYear: 2023,
        role: 'spinoff',
        roleLabel: 'Sequência (Daryl na França)',
        genres: ['Drama', 'Ação & Aventura'],
        moods: ['Drama & Mistério', 'Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 50,
        defaultStreamingBR: ['Prime Video'],
      },
      {
        slug: 'twd-the-ones-who-live',
        name: 'The Walking Dead: The Ones Who Live',
        originalName: 'The Walking Dead: The Ones Who Live',
        tvmazeId: 64504,
        tmdbId: 206586,
        premiereYear: 2024,
        role: 'miniseries',
        roleLabel: 'Minissérie (Rick & Michonne)',
        genres: ['Drama', 'Ação & Aventura', 'Romance'],
        moods: ['Drama & Mistério', 'Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 52,
        defaultStreamingBR: ['Prime Video'],
      },
    ],
    crossovers: [
      {
        id: 'twdu-morgan-crossover',
        title: 'Travessia de Morgan Jones',
        type: 'crossover',
        importance: 'required',
        shortExplanation:
          'Após o fim da guerra contra os Salvadores em The Walking Dead S08E16, Morgan deixa a Virgínia e cruza o país até o Texas na estreia de Fear the Walking Dead T4.',
        steps: [
          { showSlug: 'the-walking-dead', season: 8, episode: 16, partLabel: 'Parte 1 (TWD)', note: 'Wrath — Morgan decide partir.' },
          { showSlug: 'fear-the-walking-dead', season: 4, episode: 1, partLabel: 'Parte 2 (Fear)', note: "What's Your Story? — Morgan chega ao Texas." },
        ],
      },
      {
        id: 'twdu-dwight-crossover',
        title: 'Chegada de Dwight em Fear the Walking Dead',
        type: 'direct_continuation',
        importance: 'recommended',
        shortExplanation:
          'Banido por Daryl no final de TWD T8, Dwight procura Sherry e reaparece no arco de Morgan em Fear the Walking Dead T5.',
        steps: [
          { showSlug: 'the-walking-dead', season: 8, episode: 16, partLabel: 'Origem', note: 'Dwight parte em busca de Sherry.' },
          { showSlug: 'fear-the-walking-dead', season: 5, episode: 3, partLabel: 'Reaparição', note: "Humbug's Gulch — Dwight encontra o grupo de Morgan." },
        ],
      },
      {
        id: 'twdu-crm-arc',
        title: 'Mistério do Helicóptero e da República Cívica (CRM)',
        type: 'shared_event',
        importance: 'required',
        shortExplanation:
          'Arco central que liga o desaparecimento de Rick Grimes em TWD S09E05 às pistas da CRM em Fear T5, à trama completa de World Beyond e à resolução em The Ones Who Live.',
        steps: [
          { showSlug: 'the-walking-dead', season: 9, episode: 5, partLabel: 'Desaparecimento', note: 'Rick é levado de helicóptero por Jadis/CRM.' },
          { showSlug: 'fear-the-walking-dead', season: 5, episode: 5, partLabel: 'Pista da CRM', note: 'Althea encontra uma soldado da CRM.' },
          { showSlug: 'twd-world-beyond', season: 1, episode: 1, partLabel: 'Expansão CRM', note: 'World Beyond revela a estrutura da República Cívica.' },
          { showSlug: 'twd-the-ones-who-live', season: 1, episode: 1, partLabel: 'Conclusão', note: 'Continuação direta da história de Rick e Michonne.' },
        ],
      },
      {
        id: 'twdu-alpha-prequel',
        title: 'Origem de Alpha (Tales of the Walking Dead)',
        type: 'important_reference',
        importance: 'optional',
        shortExplanation:
          'O episódio "Dee" de Tales of the Walking Dead funciona como prequel direta de Alpha e Lydia antes de liderarem os Sussurradores em TWD T9–T10.',
        steps: [
          { showSlug: 'tales-of-the-walking-dead', season: 1, episode: 3, partLabel: 'Prequel de Alpha', note: 'Passado de Dee e Lydia no início do surto.' },
        ],
      },
    ],
    chronologicalBlocks: [
      {
        id: 'twdu-chrono-1',
        eraLabel: 'Dia 0 a Dia 64 · O Início do Surto',
        label: 'Fear the Walking Dead (Temporadas 1 a 3)',
        description:
          'Mostra o colapso inicial da sociedade em Los Angeles e no México antes e durante o coma de Rick Grimes.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'fear-the-walking-dead', season: 1 },
          { showSlug: 'fear-the-walking-dead', season: 2 },
          { showSlug: 'fear-the-walking-dead', season: 3 },
        ],
      },
      {
        id: 'twdu-chrono-2',
        eraLabel: 'Anos 1 a 2 · Guerra dos Salvadores',
        label: 'The Walking Dead (Temporadas 1 a 8) + Tales S01E03 (Dee)',
        description:
          'Da saída de Rick do hospital até o fim da guerra contra Negan e os Salvadores. O episódio "Dee" de Tales se passa neste início do apocalipse.',
        ordering: 'sequential',
        isApproximate: true,
        approximateReason:
          'O episódio "Dee" (Tales S01E03) ocorre nos primeiros anos do surto, mas sem dia exato oficial frente aos episódios de TWD T1–T2.',
        slices: [
          { showSlug: 'tales-of-the-walking-dead', season: 1, fromEpisode: 3, toEpisode: 3 },
          { showSlug: 'the-walking-dead', season: 1 },
          { showSlug: 'the-walking-dead', season: 2 },
          { showSlug: 'the-walking-dead', season: 3 },
          { showSlug: 'the-walking-dead', season: 4 },
          { showSlug: 'the-walking-dead', season: 5 },
          { showSlug: 'the-walking-dead', season: 6 },
          { showSlug: 'the-walking-dead', season: 7 },
          { showSlug: 'the-walking-dead', season: 8 },
        ],
      },
      {
        id: 'twdu-chrono-3',
        eraLabel: 'Anos 3 a 4 · Travessia de Morgan e Desaparecimento de Rick',
        label: 'Fear TWD T4–T7 + TWD T9E01–E05',
        description:
          'Fear TWD salta no tempo para acompanhar Morgan após TWD T8, enquanto TWD T9E01–E05 mostra o desaparecimento de Rick antes do salto de 6 anos.',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Fear TWD T4–T7 se desenrola em paralelo à saída de Rick e aos primeiros anos do salto de 6 anos de TWD T9, sem datas exatas dia a dia.',
        slices: [
          { showSlug: 'fear-the-walking-dead', season: 4 },
          { showSlug: 'the-walking-dead', season: 9, fromEpisode: 1, toEpisode: 5 },
          { showSlug: 'fear-the-walking-dead', season: 5 },
          { showSlug: 'fear-the-walking-dead', season: 6 },
          { showSlug: 'fear-the-walking-dead', season: 7 },
        ],
      },
      {
        id: 'twdu-chrono-4',
        eraLabel: 'Anos 10 a 12 · Sussurradores, Commonwealth e CRM',
        label: 'TWD T9E06–T11 + World Beyond T1–T2 + Fear TWD T8',
        description:
          'Após o salto de 6 anos em TWD T9E05, World Beyond ocorre cerca de 10 anos após o início do surto e Fear T8 salta 7 anos para se alinhar ao fim desta era.',
        ordering: 'interleave',
        isApproximate: true,
        approximateReason:
          'Os eventos paralelos de TWD T10–T11, World Beyond e Fear T8 compartilham o mesmo período aproximado (~10–12 anos pós-surto).',
        slices: [
          { showSlug: 'the-walking-dead', season: 9, fromEpisode: 6 },
          { showSlug: 'the-walking-dead', season: 10 },
          { showSlug: 'twd-world-beyond', season: 1 },
          { showSlug: 'twd-world-beyond', season: 2 },
          { showSlug: 'the-walking-dead', season: 11 },
          { showSlug: 'fear-the-walking-dead', season: 8 },
        ],
      },
      {
        id: 'twdu-chrono-5',
        eraLabel: 'Antologia (Posições Variadas na Linha do Tempo)',
        label: 'Demais episódios de Tales of the Walking Dead',
        description:
          'Histórias independentes espalhadas por diferentes anos do apocalipse (algumas décadas após o surto).',
        ordering: 'sequential',
        isApproximate: true,
        approximateReason:
          'Os episódios independentes de Tales (E01, E02, E04, E05, E06) ocorrem em anos distintos e alguns não possuem posição canônica fixa em relação à série principal.',
        slices: [
          { showSlug: 'tales-of-the-walking-dead', season: 1, fromEpisode: 1, toEpisode: 2 },
          { showSlug: 'tales-of-the-walking-dead', season: 1, fromEpisode: 4, toEpisode: 6 },
        ],
      },
      {
        id: 'twdu-chrono-6',
        eraLabel: 'Pós-TWD T11 · Novas Jornadas',
        label: 'The Ones Who Live → Daryl Dixon → Dead City',
        description:
          'The Ones Who Live cobre o período de Rick na CRM até o reencontro pós-TWD T11; Daryl Dixon parte logo após TWD T11; Dead City ocorre alguns anos depois.',
        ordering: 'sequential',
        isApproximate: true,
        approximateReason:
          'The Ones Who Live abrange múltiplos anos desde TWD S09E05 até após o final de TWD T11; o intervalo exato entre Daryl Dixon e Dead City é estimado em poucos anos pela produção.',
        slices: [
          { showSlug: 'twd-the-ones-who-live', season: 1 },
          { showSlug: 'twd-daryl-dixon', season: 1 },
          { showSlug: 'twd-daryl-dixon', season: 2 },
          { showSlug: 'twd-daryl-dixon', season: 3 },
          { showSlug: 'twd-dead-city', season: 1 },
          { showSlug: 'twd-dead-city', season: 2 },
        ],
      },
    ],
    recommendedBlocks: [
      {
        id: 'twdu-rec-1',
        eraLabel: 'Fase 1 · Série Principal até a Guerra dos Salvadores',
        label: 'The Walking Dead (T1–T8)',
        description:
          'Começar pela série principal apresenta o mundo pelo olhar de Rick Grimes sem perder o impacto do despertar no hospital.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-walking-dead', season: 1 },
          { showSlug: 'the-walking-dead', season: 2 },
          { showSlug: 'the-walking-dead', season: 3 },
          { showSlug: 'the-walking-dead', season: 4 },
          { showSlug: 'the-walking-dead', season: 5 },
          { showSlug: 'the-walking-dead', season: 6 },
          { showSlug: 'the-walking-dead', season: 7 },
          { showSlug: 'the-walking-dead', season: 8 },
        ],
      },
      {
        id: 'twdu-rec-2',
        eraLabel: 'Fase 2 · Fear the Walking Dead (com Morgan e Dwight)',
        label: 'Fear the Walking Dead (T1–T8)',
        description:
          'Assistir a Fear após TWD T8 conecta imediatamente a saída de Morgan e Dwight com a evolução da derivada.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'fear-the-walking-dead', season: 1 },
          { showSlug: 'fear-the-walking-dead', season: 2 },
          { showSlug: 'fear-the-walking-dead', season: 3 },
          { showSlug: 'fear-the-walking-dead', season: 4 },
          { showSlug: 'fear-the-walking-dead', season: 5 },
          { showSlug: 'fear-the-walking-dead', season: 6 },
          { showSlug: 'fear-the-walking-dead', season: 7 },
          { showSlug: 'fear-the-walking-dead', season: 8 },
        ],
      },
      {
        id: 'twdu-rec-3',
        eraLabel: 'Fase 3 · Conclusão de TWD + Arco da CRM',
        label: 'TWD (T9–T11) → World Beyond → Tales',
        description:
          'Encerra a série principal e aprofunda os segredos da República Cívica (CRM) antes da minissérie de Rick e Michonne.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'the-walking-dead', season: 9 },
          { showSlug: 'the-walking-dead', season: 10 },
          { showSlug: 'the-walking-dead', season: 11 },
          { showSlug: 'twd-world-beyond', season: 1 },
          { showSlug: 'twd-world-beyond', season: 2 },
          { showSlug: 'tales-of-the-walking-dead', season: 1 },
        ],
      },
      {
        id: 'twdu-rec-4',
        eraLabel: 'Fase 4 · Sequências Diretas',
        label: 'The Ones Who Live → Daryl Dixon → Dead City',
        description:
          'Resolve a história de Rick e Michonne e segue para as aventuras solo de Daryl, Carol, Maggie e Negan.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'twd-the-ones-who-live', season: 1 },
          { showSlug: 'twd-daryl-dixon', season: 1 },
          { showSlug: 'twd-daryl-dixon', season: 2 },
          { showSlug: 'twd-daryl-dixon', season: 3 },
          { showSlug: 'twd-dead-city', season: 1 },
          { showSlug: 'twd-dead-city', season: 2 },
        ],
      },
    ],
  },

  // ==========================================================================
  // 4. UNIVERSO GREY'S ANATOMY (SHONDALAND)
  // ==========================================================================
  {
    id: 'shondaland-greys',
    name: "Universo Grey's Anatomy (Shondaland)",
    shortName: "Universo Grey's",
    franchise: 'Shondaland / ABC',
    description:
      "Universo médico e de resgate de Seattle e Los Angeles reunindo Grey's Anatomy, Private Practice e Station 19, com episódios exibidos na mesma noite e crossovers frequentes.",
    sourcesNote:
      'Datas e horários originais verificados via TVMaze API (grade oficial ABC). Crossovers oficiais verificados entre as séries.',
    shows: [
      {
        slug: 'greys-anatomy',
        name: "Grey's Anatomy",
        originalName: "Grey's Anatomy",
        tvmazeId: 67,
        tmdbId: 1416,
        premiereYear: 2005,
        role: 'original',
        roleLabel: 'Série original',
        genres: ['Drama', 'Romance'],
        moods: ['Drama & Mistério', 'Conforto & Leveza'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Disney+'],
      },
      {
        slug: 'private-practice',
        name: 'Private Practice',
        originalName: 'Private Practice',
        tvmazeId: 770,
        tmdbId: 3934,
        premiereYear: 2007,
        role: 'spinoff',
        roleLabel: 'Derivada (Addison)',
        genres: ['Drama', 'Romance'],
        moods: ['Drama & Mistério', 'Conforto & Leveza'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Disney+'],
      },
      {
        slug: 'station-19',
        name: 'Station 19',
        originalName: 'Station 19',
        tvmazeId: 34577,
        tmdbId: 76773,
        premiereYear: 2018,
        role: 'spinoff',
        roleLabel: 'Derivada (Estação 19)',
        genres: ['Ação & Aventura', 'Drama'],
        moods: ['Drama & Mistério', 'Ação & Heróis'],
        durationCategory: '45',
        avgRuntime: 43,
        defaultStreamingBR: ['Disney+'],
      },
    ],
    crossovers: [
      {
        id: 'sg-private-practice-pilot',
        title: 'Piloto Derivado: Addison em Los Angeles',
        type: 'direct_continuation',
        importance: 'required',
        shortExplanation:
          'Addison Montgomery viaja a Los Angeles para visitar os amigos da Oceanside Wellness em episódio duplo de Grey’s Anatomy antes de estrelar Private Practice.',
        steps: [
          { showSlug: 'greys-anatomy', season: 3, episode: 22, partLabel: 'Parte 1', note: 'The Other Side of This Life (1).' },
          { showSlug: 'greys-anatomy', season: 3, episode: 23, partLabel: 'Parte 2', note: 'The Other Side of This Life (2).' },
          { showSlug: 'private-practice', season: 1, episode: 1, partLabel: 'Estreia de PP', note: 'Addison se muda definitivamente para Los Angeles.' },
        ],
      },
      {
        id: 'sg-archer-crossover',
        title: "Crossover Grey's Anatomy & Private Practice (Archer)",
        type: 'crossover',
        importance: 'required',
        shortExplanation:
          'Addison leva o irmão Archer a Seattle para ser operado por Derek Shepherd, cruzando as equipes das duas séries em uma história contínua.',
        steps: [
          { showSlug: 'greys-anatomy', season: 5, episode: 14, partLabel: 'Prólogo', note: 'Beat Your Heart Out.' },
          { showSlug: 'private-practice', season: 2, episode: 15, partLabel: 'Parte 1', note: 'Acceptance — Addison leva Archer para Seattle.' },
          { showSlug: 'greys-anatomy', season: 5, episode: 15, partLabel: 'Parte 2', note: 'Before and After — cirurgia no Seattle Grace.' },
          { showSlug: 'private-practice', season: 2, episode: 16, partLabel: 'Parte 3', note: 'Ex-Life — continuação em Seattle.' },
          { showSlug: 'greys-anatomy', season: 5, episode: 16, partLabel: 'Desfecho', note: 'An Honest Mistake.' },
        ],
      },
      {
        id: 'sg-station19-pilot',
        title: 'Introdução de Station 19 (Ben Warren & Andy Herrera)',
        type: 'direct_continuation',
        importance: 'recommended',
        shortExplanation:
          'Andy Herrera chega ao Grey Sloan Memorial em Grey’s Anatomy S14E13, apresentando a equipe de bombeiros antes da estreia de Station 19.',
        steps: [
          { showSlug: 'greys-anatomy', season: 14, episode: 13, partLabel: 'Introdução', note: 'You Really Got a Hold on Me.' },
          { showSlug: 'station-19', season: 1, episode: 1, partLabel: 'Estreia', note: 'Stuck — início de Station 19.' },
        ],
      },
      {
        id: 'sg-crossover-s15-s2',
        title: 'Crossover Resgate em Seattle (2018)',
        type: 'crossover',
        importance: 'recommended',
        shortExplanation:
          'Uma emergência envolvendo uma criança em Seattle começa em Grey’s Anatomy e continua diretamente em Station 19 na mesma noite.',
        steps: [
          { showSlug: 'greys-anatomy', season: 15, episode: 4, partLabel: 'Parte 1 (Grey’s)', note: 'Momma Knows Best.' },
          { showSlug: 'station-19', season: 2, episode: 2, partLabel: 'Parte 2 (Station 19)', note: 'Under the Surface.' },
        ],
      },
      {
        id: 'sg-bar-crash',
        title: 'Crossover Acidente no Bar do Joe (2020)',
        type: 'crossover',
        importance: 'required',
        shortExplanation:
          'Um carro invade o bar do Joe no final de Grey’s S16E09; o resgate dramático começa na estreia de Station 19 T3 e continua na sequência direta em Grey’s S16E10.',
        steps: [
          { showSlug: 'greys-anatomy', season: 16, episode: 9, partLabel: 'Gancho', note: "Let's All Go to the Bar — o acidente no bar." },
          { showSlug: 'station-19', season: 3, episode: 1, partLabel: 'Parte 1 (Station 19)', note: 'I Know This Bar — operação de resgate.' },
          { showSlug: 'greys-anatomy', season: 16, episode: 10, partLabel: 'Parte 2 (Grey’s)', note: 'Help Me Through the Night — atendimento no hospital.' },
        ],
      },
      {
        id: 'sg-season17-s4-crossover',
        title: 'Evento de Abertura (Station 19 T4 / Grey’s T17)',
        type: 'shared_event',
        importance: 'required',
        shortExplanation:
          'Estreia conjunta retratando o início da pandemia em Seattle, com resgate e chegada dos pacientes conectados entre Station 19 e o episódio duplo de Grey’s Anatomy.',
        steps: [
          { showSlug: 'station-19', season: 4, episode: 1, partLabel: 'Parte 1 (Station 19)', note: 'Nothing Seems the Same.' },
          { showSlug: 'greys-anatomy', season: 17, episode: 1, partLabel: 'Parte 2 (Grey’s)', note: "All Tomorrow's Parties." },
          { showSlug: 'greys-anatomy', season: 17, episode: 2, partLabel: 'Parte 3 (Grey’s)', note: "The Center Won't Hold." },
        ],
      },
    ],
    chronologicalBlocks: [
      {
        id: 'sg-chrono-1',
        eraLabel: '2005–2007 · Início no Seattle Grace',
        label: "Grey's Anatomy (Temporadas 1 a 3)",
        description: 'Primeiros anos de residência de Meredith Grey até a mudança de Addison para Los Angeles.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'greys-anatomy', season: 1 },
          { showSlug: 'greys-anatomy', season: 2 },
          { showSlug: 'greys-anatomy', season: 3 },
        ],
      },
      {
        id: 'sg-chrono-2',
        eraLabel: '2007–2013 · Seattle & Los Angeles em Paralelo',
        label: "Grey's Anatomy (T4–T9) intercalada com Private Practice (T1–T6)",
        description: 'As duas séries se passam no mesmo período e se cruzam em múltiplos crossovers.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'greys-anatomy', season: 4 },
          { showSlug: 'private-practice', season: 1 },
          { showSlug: 'greys-anatomy', season: 5 },
          { showSlug: 'private-practice', season: 2 },
          { showSlug: 'greys-anatomy', season: 6 },
          { showSlug: 'private-practice', season: 3 },
          { showSlug: 'greys-anatomy', season: 7 },
          { showSlug: 'private-practice', season: 4 },
          { showSlug: 'greys-anatomy', season: 8 },
          { showSlug: 'private-practice', season: 5 },
          { showSlug: 'greys-anatomy', season: 9 },
          { showSlug: 'private-practice', season: 6 },
        ],
      },
      {
        id: 'sg-chrono-3',
        eraLabel: '2013–2018 · Era Grey Sloan Memorial',
        label: "Grey's Anatomy (T10–T14E13)",
        description: 'Período entre o final de Private Practice e a entrada de Ben Warren na Estação 19.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'greys-anatomy', season: 10 },
          { showSlug: 'greys-anatomy', season: 11 },
          { showSlug: 'greys-anatomy', season: 12 },
          { showSlug: 'greys-anatomy', season: 13 },
          { showSlug: 'greys-anatomy', season: 14, fromEpisode: 1, toEpisode: 13 },
        ],
      },
      {
        id: 'sg-chrono-4',
        eraLabel: '2018–2024 · Grey Sloan & Estação 19',
        label: "Grey's Anatomy (T14E14–T20) intercalada com Station 19 (T1–T7)",
        description: 'Station 19 e Grey’s Anatomy compartilham o mesmo turno em Seattle e diversos crossovers semanais.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'greys-anatomy', season: 14, fromEpisode: 14 },
          { showSlug: 'station-19', season: 1 },
          { showSlug: 'greys-anatomy', season: 15 },
          { showSlug: 'station-19', season: 2 },
          { showSlug: 'greys-anatomy', season: 16 },
          { showSlug: 'station-19', season: 3 },
          { showSlug: 'greys-anatomy', season: 17 },
          { showSlug: 'station-19', season: 4 },
          { showSlug: 'greys-anatomy', season: 18 },
          { showSlug: 'station-19', season: 5 },
          { showSlug: 'greys-anatomy', season: 19 },
          { showSlug: 'station-19', season: 6 },
          { showSlug: 'greys-anatomy', season: 20 },
          { showSlug: 'station-19', season: 7 },
        ],
      },
      {
        id: 'sg-chrono-5',
        eraLabel: '2024+ · Continuação em Seattle',
        label: "Grey's Anatomy (Temporadas 21+)",
        description: 'Episódios posteriores ao encerramento de Station 19.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'greys-anatomy', season: 21 },
          { showSlug: 'greys-anatomy', season: 22 },
        ],
      },
    ],
    recommendedBlocks: [
      {
        id: 'sg-rec-1',
        eraLabel: 'Fase 1 · Origem',
        label: "Grey's Anatomy T1–T3",
        description: 'Apresenta Meredith, Derek e a saída de Addison para Private Practice.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'greys-anatomy', season: 1 },
          { showSlug: 'greys-anatomy', season: 2 },
          { showSlug: 'greys-anatomy', season: 3 },
        ],
      },
      {
        id: 'sg-rec-2',
        eraLabel: 'Fase 2 · Era Private Practice',
        label: "Grey's T4–T9 e Private Practice T1–T6 intercaladas",
        description: 'Mantém os crossovers de Addison, Archer e Amelia Shepherd na ordem ideal.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'greys-anatomy', season: 4 },
          { showSlug: 'private-practice', season: 1 },
          { showSlug: 'greys-anatomy', season: 5 },
          { showSlug: 'private-practice', season: 2 },
          { showSlug: 'greys-anatomy', season: 6 },
          { showSlug: 'private-practice', season: 3 },
          { showSlug: 'greys-anatomy', season: 7 },
          { showSlug: 'private-practice', season: 4 },
          { showSlug: 'greys-anatomy', season: 8 },
          { showSlug: 'private-practice', season: 5 },
          { showSlug: 'greys-anatomy', season: 9 },
          { showSlug: 'private-practice', season: 6 },
        ],
      },
      {
        id: 'sg-rec-3',
        eraLabel: 'Fase 3 · Transição',
        label: "Grey's Anatomy T10–T14E13",
        description: 'Transição até o episódio introdutório de Station 19.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'greys-anatomy', season: 10 },
          { showSlug: 'greys-anatomy', season: 11 },
          { showSlug: 'greys-anatomy', season: 12 },
          { showSlug: 'greys-anatomy', season: 13 },
          { showSlug: 'greys-anatomy', season: 14, fromEpisode: 1, toEpisode: 13 },
        ],
      },
      {
        id: 'sg-rec-4',
        eraLabel: 'Fase 4 · Noites Integradas de Seattle',
        label: "Station 19 T1–T7 + Grey's T14E14–T20 (e T21+)",
        description: 'Intercala Station 19 antes de Grey’s nas noites de crossover para não perder o início de nenhum resgate.',
        ordering: 'interleave',
        slices: [
          { showSlug: 'station-19', season: 1 },
          { showSlug: 'greys-anatomy', season: 14, fromEpisode: 14 },
          { showSlug: 'station-19', season: 2 },
          { showSlug: 'greys-anatomy', season: 15 },
          { showSlug: 'station-19', season: 3 },
          { showSlug: 'greys-anatomy', season: 16 },
          { showSlug: 'station-19', season: 4 },
          { showSlug: 'greys-anatomy', season: 17 },
          { showSlug: 'station-19', season: 5 },
          { showSlug: 'greys-anatomy', season: 18 },
          { showSlug: 'station-19', season: 6 },
          { showSlug: 'greys-anatomy', season: 19 },
          { showSlug: 'station-19', season: 7 },
          { showSlug: 'greys-anatomy', season: 20 },
          { showSlug: 'greys-anatomy', season: 21 },
          { showSlug: 'greys-anatomy', season: 22 },
        ],
      },
    ],
  },

  // ==========================================================================
  // 5. UNIVERSO BOY MEETS WORLD / GIRL MEETS WORLD
  // ==========================================================================
  {
    id: 'boy-meets-world',
    name: 'Universo Boy Meets World',
    shortName: 'Boy & Girl Meets World',
    franchise: 'Família Matthews',
    description:
      'Continuidade geracional entre o clássico dos anos 90 Boy Meets World e sua sequência direta Girl Meets World, acompanhando Cory, Topanga, Shawn e a filha Riley em Nova York.',
    sourcesNote:
      'Datas de exibição e lista completa de episódios verificadas via TVMaze API (ABC / Disney Channel).',
    shows: [
      {
        slug: 'boy-meets-world',
        name: 'Boy Meets World (O Mundo é dos Jovens)',
        originalName: 'Boy Meets World',
        tvmazeId: 683,
        tmdbId: 1035,
        premiereYear: 1993,
        role: 'original',
        roleLabel: 'Série original',
        genres: ['Comédia', 'Drama', 'Família'],
        moods: ['Nostalgia', 'Conforto & Leveza', 'Dar Risada'],
        durationCategory: '20',
        avgRuntime: 22,
        defaultStreamingBR: ['Disney+'],
      },
      {
        slug: 'girl-meets-world',
        name: 'Garota Conhece o Mundo (Girl Meets World)',
        originalName: 'Girl Meets World',
        tvmazeId: 252,
        tmdbId: 60863,
        premiereYear: 2014,
        role: 'spinoff',
        roleLabel: 'Sequência direta',
        genres: ['Comédia', 'Família'],
        moods: ['Conforto & Leveza', 'Nostalgia'],
        durationCategory: '20',
        avgRuntime: 23,
        defaultStreamingBR: ['Disney+'],
      },
    ],
    crossovers: [
      {
        id: 'bmw-to-gmw',
        title: 'Continuidade Direta: De Filadélfia para Nova York',
        type: 'direct_continuation',
        importance: 'recommended',
        shortExplanation:
          'No final de Boy Meets World, Cory, Topanga, Shawn e Eric se mudam para Nova York; Girl Meets World retoma a história anos depois com Cory como professor e sua filha Riley.',
        steps: [
          { showSlug: 'boy-meets-world', season: 7, episode: 23, partLabel: 'Despedida original', note: 'Brave New World (2) — mudança para Nova York.' },
          { showSlug: 'girl-meets-world', season: 1, episode: 1, partLabel: 'Nova geração', note: 'Início de Girl Meets World com participação do Sr. Feeny.' },
        ],
      },
      {
        id: 'bmw-holiday-reunion',
        title: 'Reunião de Natal da Família Matthews',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'Shawn Hunter e os pais de Cory (Alan e Amy Matthews) retornam em um especial nostálgico de Natal em Girl Meets World.',
        steps: [
          { showSlug: 'girl-meets-world', season: 1, episode: 16, partLabel: 'Reunião especial', note: 'Girl Meets Home for the Holidays.' },
        ],
      },
      {
        id: 'bmw-grand-reunion',
        title: 'Grande Reencontro do Elenco Original',
        type: 'guest_appearance',
        importance: 'recommended',
        shortExplanation:
          'O episódio final de Girl Meets World reúne quase todo o elenco clássico de Boy Meets World — incluindo Sr. Feeny, Eric, Shawn, Minkus, Alan, Amy e Morgan.',
        steps: [
          { showSlug: 'girl-meets-world', season: 3, episode: 21, partLabel: 'Final da série', note: 'Girl Meets Goodbye.' },
        ],
      },
    ],
    chronologicalBlocks: [
      {
        id: 'bmw-chrono-1',
        eraLabel: '1993–2000 · Filadélfia',
        label: 'Boy Meets World (Temporadas 1 a 7)',
        description: 'Da infância à faculdade de Cory, Topanga, Shawn e Eric.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'boy-meets-world', season: 1 },
          { showSlug: 'boy-meets-world', season: 2 },
          { showSlug: 'boy-meets-world', season: 3 },
          { showSlug: 'boy-meets-world', season: 4 },
          { showSlug: 'boy-meets-world', season: 5 },
          { showSlug: 'boy-meets-world', season: 6 },
          { showSlug: 'boy-meets-world', season: 7 },
        ],
      },
      {
        id: 'bmw-chrono-2',
        eraLabel: '2014–2017 · Nova York',
        label: 'Girl Meets World (Temporadas 1 a 3)',
        description: 'Cerca de 14 anos depois, acompanhando Riley Matthews e sua melhor amiga Maya.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'girl-meets-world', season: 1 },
          { showSlug: 'girl-meets-world', season: 2 },
          { showSlug: 'girl-meets-world', season: 3 },
        ],
      },
    ],
    recommendedBlocks: [
      {
        id: 'bmw-rec-1',
        eraLabel: 'Parte 1 · Clássico Original',
        label: 'Boy Meets World (Temporadas 1 a 7)',
        description: 'Constrói todo o peso emocional das reuniões e participações especiais em Girl Meets World.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'boy-meets-world', season: 1 },
          { showSlug: 'boy-meets-world', season: 2 },
          { showSlug: 'boy-meets-world', season: 3 },
          { showSlug: 'boy-meets-world', season: 4 },
          { showSlug: 'boy-meets-world', season: 5 },
          { showSlug: 'boy-meets-world', season: 6 },
          { showSlug: 'boy-meets-world', season: 7 },
        ],
      },
      {
        id: 'bmw-rec-2',
        eraLabel: 'Parte 2 · Continuação',
        label: 'Girl Meets World (Temporadas 1 a 3)',
        description: 'Retoma a família Matthews com reencontros emocionantes ao longo das 3 temporadas.',
        ordering: 'sequential',
        slices: [
          { showSlug: 'girl-meets-world', season: 1 },
          { showSlug: 'girl-meets-world', season: 2 },
          { showSlug: 'girl-meets-world', season: 3 },
        ],
      },
    ],
  },
];

// ============================================================================
// Índices & Helpers Canônicos (Unificação entre Catálogo e Universos)
// ============================================================================

const ALL_UNIVERSE_SHOWS: UniverseShowDefinition[] = SHARED_UNIVERSES.flatMap((u) => u.shows);

const SHOW_BY_TMDB_ID = new Map<number, UniverseShowDefinition>();
const SHOW_BY_NORM_NAME = new Map<string, UniverseShowDefinition>();
const SHOW_BY_SLUG = new Map<string, UniverseShowDefinition>();

for (const show of ALL_UNIVERSE_SHOWS) {
  SHOW_BY_SLUG.set(show.slug, show);
  SHOW_BY_TMDB_ID.set(show.tmdbId, show);
  SHOW_BY_NORM_NAME.set(normTitle(show.name), show);
  SHOW_BY_NORM_NAME.set(normTitle(show.originalName), show);
  // Também indexa nome sem parênteses (ex: "Arqueiro (Arrow)" -> "arqueiro" e "arrow")
  const withoutParens = show.name.replace(/\([^)]*\)/g, '').trim();
  if (withoutParens) SHOW_BY_NORM_NAME.set(normTitle(withoutParens), show);
  const insideParens = show.name.match(/\(([^)]+)\)/)?.[1];
  if (insideParens) SHOW_BY_NORM_NAME.set(normTitle(insideParens), show);
}

// Aliases adicionais comuns em português/inglês
const EXTRA_ALIASES: Record<string, string> = {
  'lendas do amanha': 'legends-of-tomorrow',
  'legends of tomorrow': 'legends-of-tomorrow',
  'dcs legends of tomorrow': 'legends-of-tomorrow',
  'arqueiro': 'arrow',
  'raio negro': 'black-lightning',
  'os originais': 'the-originals',
  'diarios de um vampiro': 'the-vampire-diaries',
  'garota conhece o mundo': 'girl-meets-world',
  'o mundo e dos jovens': 'boy-meets-world',
  'a anatomia de grey': 'greys-anatomy',
  'clinica privada': 'private-practice',
  'estacao 19': 'station-19',
};

export function getUniverseById(universeId: string): UniverseDefinition | undefined {
  return SHARED_UNIVERSES.find((u) => u.id === universeId);
}

export function getUniverseShowBySlug(slug: string): UniverseShowDefinition | undefined {
  return SHOW_BY_SLUG.get(slug);
}

/**
 * Resolve uma chave canônica estável para qualquer série do catálogo:
 * - Se pertencer a algum universo compartilhado conhecido, retorna o slug canônico (ex: "the-flash"),
 *   garantindo progresso 100% unificado entre acompanhamento individual, modos do universo e sorteador!
 * - Caso contrário, retorna `series:<id>` (ou `tmdb:<tmdb_id>` se sincronizada).
 */
export function resolveCanonicalShowKey(
  series: Pick<Series, 'id' | 'name' | 'original_name' | 'tmdb_id'>
): string {
  if (series.tmdb_id && SHOW_BY_TMDB_ID.has(series.tmdb_id)) {
    return SHOW_BY_TMDB_ID.get(series.tmdb_id)!.slug;
  }

  const candidates = [
    series.original_name || '',
    series.name || '',
    (series.name || '').replace(/\([^)]*\)/g, '').trim(),
    (series.name || '').match(/\(([^)]+)\)/)?.[1] || '',
  ]
    .map(normTitle)
    .filter(Boolean);

  for (const key of candidates) {
    const direct = SHOW_BY_NORM_NAME.get(key);
    if (direct) return direct.slug;
    const aliasSlug = EXTRA_ALIASES[key];
    if (aliasSlug) return aliasSlug;
  }

  return `series:${series.id}`;
}

export function makeCanonicalEpisodeKey(
  canonicalShowKey: string,
  seasonNumber: number,
  episodeNumber: number
): string {
  return `${canonicalShowKey}::S${seasonNumber}E${episodeNumber}`;
}

export function parseCanonicalEpisodeKey(
  key: string
): { showKey: string; season: number; episode: number } | null {
  const match = key.match(/^(.+)::S(\d+)E(\d+)$/);
  if (!match) return null;
  return {
    showKey: match[1],
    season: Number(match[2]),
    episode: Number(match[3]),
  };
}

export function findUniversesForSeries(
  series: Pick<Series, 'id' | 'name' | 'original_name' | 'tmdb_id'>
): UniverseDefinition[] {
  const slug = resolveCanonicalShowKey(series);
  if (slug.startsWith('series:')) return [];
  return SHARED_UNIVERSES.filter((u) => u.shows.some((s) => s.slug === slug));
}

const VERIFIED_DATASETS: Record<string, RawUniverseDataset> = {
  arrowverse: arrowverseData as unknown as RawUniverseDataset,
  tvdu: tvduData as unknown as RawUniverseDataset,
  twdu: twduData as unknown as RawUniverseDataset,
  'shondaland-greys': shondalandGreysData as unknown as RawUniverseDataset,
  'boy-meets-world': boyMeetsWorldData as unknown as RawUniverseDataset,
};

/**
 * Retorna imediatamente (síncrono, sem atrasos de rede) o dataset verificado
 * de episódios e datas de exibição de um universo compartilhado.
 */
export function getUniverseRawDataset(universeId: string): RawUniverseDataset | null {
  return VERIFIED_DATASETS[universeId] || null;
}

export async function loadUniverseRawDataset(universeId: string): Promise<RawUniverseDataset> {
  const ds = VERIFIED_DATASETS[universeId];
  if (!ds) {
    throw new Error(`Universo "${universeId}" não encontrado.`);
  }
  return ds;
}
