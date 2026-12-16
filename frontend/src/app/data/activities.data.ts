import { WordSearchTarget, SentencePair, SpeakingPhrase } from '../models/activities.models';

export const WORD_SEARCH_TARGETS: WordSearchTarget[] = [
  {
    id: 'sunny',
    word: 'SUNNY',
    translation: 'Soleado',
    icon: '☀️',
    description: 'Día con cielo despejado y mucho sol en Lima.',
    found: false
  },
  {
    id: 'sunscreen',
    word: 'SUNSCREEN',
    translation: 'Bloqueador solar',
    icon: '🧴',
    description: 'Crema para proteger la piel del sol.',
    found: false
  },
  {
    id: 'weather',
    word: 'WEATHER',
    translation: 'Clima',
    icon: '🌤️',
    description: 'Estado atmosférico del día (sol, lluvia, frío).',
    found: false
  },
  {
    id: 'lima',
    word: 'LIMA',
    translation: 'Ciudad de Lima',
    icon: '🏙️',
    description: 'Capital del Perú junto al mar.',
    found: false
  }
];

export const WORD_SEARCH_GRID: string[][] = [
  ['S', 'U', 'N', 'S', 'C', 'R', 'E', 'E', 'N'],
  ['T', 'A', 'P', 'E', 'R', 'U', 'O', 'M', 'A'],
  ['W', 'E', 'A', 'T', 'H', 'E', 'R', 'N', 'D'],
  ['O', 'B', 'L', 'U', 'E', 'C', 'I', 'T', 'Y'],
  ['R', 'C', 'O', 'L', 'D', 'A', 'P', 'R', 'S'],
  ['C', 'L', 'I', 'M', 'A', 'O', 'S', 'T', 'R'],
  ['H', 'O', 'T', 'G', 'U', 'I', 'D', 'E', 'V'],
  ['T', 'S', 'U', 'N', 'N', 'Y', 'K', 'P', 'A'],
  ['R', 'A', 'I', 'N', 'W', 'A', 'R', 'M', 'Z']
];

export const WORD_COORDINATES: Record<string, [number, number][]> = {
  SUNSCREEN: [[0,0], [0,1], [0,2], [0,3], [0,4], [0,5], [0,6], [0,7], [0,8]],
  WEATHER: [[2,0], [2,1], [2,2], [2,3], [2,4], [2,5], [2,6]],
  LIMA: [[5,1], [5,2], [5,3], [5,4]],
  SUNNY: [[7,1], [7,2], [7,3], [7,4], [7,5]]
};

export interface GeneratedWordSearch {
  grid: string[][];
  coordinates: Record<string, [number, number][]>;
}

const WORD_SEARCH_DIRECTIONS: [number, number][] = [
  [0, 1],   // horizontal L -> R
  [1, 0],   // vertical T -> B
  [1, 1],   // diagonal down-right
  [-1, 1],  // diagonal up-right
  [0, -1],  // horizontal R -> L
  [-1, 0],  // vertical B -> T
  [-1, -1], // diagonal up-left
  [1, -1],  // diagonal down-left
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a randomized word search grid keeping the given target words
 * in unpredictable positions and directions on every run.
 */
export function generateWordSearchPuzzle(
  targets: ReadonlyArray<{ word: string }> = WORD_SEARCH_TARGETS,
  rows: number = 9,
  cols: number = rows,
  fallbackGrid: ReadonlyArray<ReadonlyArray<string>> = WORD_SEARCH_GRID,
): GeneratedWordSearch {
  const sortedTargets = [...targets].sort((a, b) => b.word.length - a.word.length);

  for (let attempt = 0; attempt < 60; attempt++) {
    const grid: (string | null)[][] = Array.from({ length: rows }, () =>
      Array<string | null>(cols).fill(null)
    );
    const coordinates: Record<string, [number, number][]> = {};
    let allPlaced = true;

    for (const target of sortedTargets) {
      const word = target.word.toUpperCase();
      const candidates: [number, number][][] = [];

      for (const [dr, dc] of WORD_SEARCH_DIRECTIONS) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const endR = r + dr * (word.length - 1);
            const endC = c + dc * (word.length - 1);
            if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;

            const coords: [number, number][] = [];
            let fits = true;
            for (let i = 0; i < word.length; i++) {
              const nr = r + dr * i;
              const nc = c + dc * i;
              const existing = grid[nr][nc];
              if (existing !== null && existing !== word[i]) {
                fits = false;
                break;
              }
              coords.push([nr, nc]);
            }

            if (fits) {
              candidates.push(coords);
            }
          }
        }
      }

      if (candidates.length === 0) {
        allPlaced = false;
        break;
      }

      const shuffled = shuffleArray(candidates);
      const chosen = shuffled[0];
      coordinates[word] = chosen;
      chosen.forEach(([nr, nc], idx) => {
        grid[nr][nc] = word[idx];
      });
    }

    if (allPlaced) {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const filledGrid: string[][] = grid.map(row =>
        row.map(cell => cell ?? alphabet[Math.floor(Math.random() * alphabet.length)])
      );
      return { grid: filledGrid, coordinates };
    }
  }

  // Fallback to static grid if random attempts somehow fail
  return {
    grid: fallbackGrid.map(row => [...row]),
    coordinates: fallbackGrid === WORD_SEARCH_GRID ? { ...WORD_COORDINATES } : {},
  };
}

export const SENTENCE_PAIRS: SentencePair[] = [
  {
    id: 'pair_bianca',
    familyEn: 'My daughter Bianca',
    familyEs: 'Mi hija Bianca',
    professionEn: 'is a receptionist',
    professionEs: 'es recepcionista',
    placeEn: 'in a very cozy hotel in the city.',
    placeEs: 'en un hotel muy acogedor de la ciudad.'
  },
  {
    id: 'pair_jason',
    familyEn: 'My cousin Jason',
    familyEs: 'Mi primo Jason',
    professionEn: 'is a chef',
    professionEs: 'es chef',
    placeEn: 'in a local restaurant.',
    placeEs: 'en un restaurante local.'
  },
  {
    id: 'pair_shawn',
    familyEn: 'My uncle Shawn',
    familyEs: 'Mi tío Shawn',
    professionEn: 'is a police officer',
    professionEs: 'es oficial de policía',
    placeEn: 'around touristic places.',
    placeEs: 'en los lugares turísticos.'
  }
];

export const SPEAKING_LIMA_PHRASES: SpeakingPhrase[] = [
  {
    id: 'lima_1',
    en: 'I recommend you to wear a tanktop.',
    es: 'Te recomiendo usar una camiseta sin mangas.',
    phonetic: 'ai re-kuh-MEND yoo too wear uh TANK-top.',
    context: 'Clima cálido de Lima • Recomendación 1'
  },
  {
    id: 'lima_2',
    en: 'You should wear sunglasses as well.',
    es: 'Deberías usar lentes de sol también.',
    phonetic: 'yoo shud wear SUN-gla-sez az wel.',
    context: 'Clima cálido de Lima • Recomendación 2'
  },
  {
    id: 'lima_3',
    en: 'Wearing shorts is the best for this kind of weather.',
    es: 'Usar shorts es lo mejor para este tipo de clima.',
    phonetic: 'WEAR-ing shorts iz thuh best for this kaind ov WE-ther.',
    context: 'Clima cálido de Lima • Recomendación 3'
  },
  {
    id: 'lima_4',
    en: 'A cap over your head will protect you from the sun.',
    es: 'Una gorra en tu cabeza te protegerá del sol.',
    phonetic: 'uh kap OH-ver yor hed wil pruh-TEKT yoo from thuh sun.',
    context: 'Clima cálido de Lima • Recomendación 4'
  }
];

export const SPEAKING_CUSCO_PHRASES: SpeakingPhrase[] = [
  {
    id: 'cusco_1',
    en: 'You should wear a warm jumper.',
    es: 'Deberías usar un suéter abrigador.',
    phonetic: 'yoo shud wear uh warm JUM-per.',
    context: 'Clima frío y lluvioso de Cusco • Recomendación 1'
  },
  {
    id: 'cusco_2',
    en: 'You should wear cotton gloves as well.',
    es: 'Deberías usar guantes de algodón también.',
    phonetic: 'yoo shud wear KO-ton gluvz az wel.',
    context: 'Clima frío y lluvioso de Cusco • Recomendación 2'
  },
  {
    id: 'cusco_3',
    en: 'Wearing a poncho is the best for this kind of weather.',
    es: 'Usar un poncho es lo mejor para este tipo de clima.',
    phonetic: 'WEAR-ing uh PON-cho iz thuh best for this kaind ov WE-ther.',
    context: 'Clima frío y lluvioso de Cusco • Recomendación 3'
  },
  {
    id: 'cusco_4',
    en: 'A pair of fuzzy socks is recommended for cold weather.',
    es: 'Un par de medias afelpadas es recomendable para el clima frío.',
    phonetic: 'uh pair ov FU-zee soks iz re-kuh-MEN-ded for kold WE-ther.',
    context: 'Clima frío y lluvioso de Cusco • Recomendación 4'
  },
  {
    id: 'cusco_5',
    en: 'A hoodie should keep you protected in case of rain.',
    es: 'Una polera con capucha te mantendrá protegido en caso de lluvia.',
    phonetic: 'uh HU-dee shud keep yoo pruh-TEK-ted in kays ov rayn.',
    context: 'Clima frío y lluvioso de Cusco • Recomendación 5'
  }
];

export const SPEAKING_PHRASES: SpeakingPhrase[] = [
  ...SPEAKING_LIMA_PHRASES,
  ...SPEAKING_CUSCO_PHRASES
];
