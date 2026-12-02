import { WordSearchTarget, SentencePair, SpeakingPhrase } from '../models/activities.models';

export const WORD_SEARCH_TARGETS: WordSearchTarget[] = [
  {
    id: 'backpack',
    word: 'BACKPACK',
    translation: 'Mochila / Maleta',
    icon: '🎒',
    description: 'Bolsa con correas usada por los viajeros.',
    found: false
  },
  {
    id: 'blue',
    word: 'BLUE',
    translation: 'Azul',
    icon: '🔵',
    description: 'Color primario, color del cielo despejado.',
    found: false
  },
  {
    id: 'circle',
    word: 'CIRCLE',
    translation: 'Círculo',
    icon: '⭕',
    description: 'Figura geométrica redonda y cerrada.',
    found: false
  },
  {
    id: 'cloudy',
    word: 'CLOUDY',
    translation: 'Nublado',
    icon: '☁️',
    description: 'Estado del clima cubierto de nubes.',
    found: false
  }
];

export const WORD_SEARCH_GRID = [
  ['B', 'A', 'C', 'K', 'P', 'A', 'C', 'K'],
  ['T', 'O', 'U', 'R', 'S', 'U', 'C', 'O'],
  ['B', 'L', 'U', 'E', 'A', 'N', 'I', 'L'],
  ['P', 'E', 'R', 'U', 'M', 'A', 'R', 'D'],
  ['F', 'I', 'N', 'D', 'O', 'P', 'C', 'S'],
  ['C', 'L', 'O', 'U', 'D', 'Y', 'L', 'U'],
  ['W', 'O', 'R', 'D', 'G', 'U', 'E', 'N'],
  ['S', 'H', 'A', 'P', 'E', 'S', 'K', 'Y']
];

export const WORD_COORDINATES: Record<string, [number, number][]> = {
  BACKPACK: [[0,0], [0,1], [0,2], [0,3], [0,4], [0,5], [0,6], [0,7]],
  BLUE: [[2,0], [2,1], [2,2], [2,3]],
  CIRCLE: [[1,6], [2,6], [3,6], [4,6], [5,6], [6,6]],
  CLOUDY: [[5,0], [5,1], [5,2], [5,3], [5,4], [5,5]]
};

export const SENTENCE_PAIRS: SentencePair[] = [
  {
    id: 'pair_1',
    familyEn: 'My father',
    familyEs: 'Mi padre',
    professionEn: 'is a pilot',
    professionEs: 'es piloto',
    placeEn: 'at the airport.',
    placeEs: 'en el aeropuerto.'
  },
  {
    id: 'pair_2',
    familyEn: 'My mother',
    familyEs: 'Mi madre',
    professionEn: 'is a tour guide',
    professionEs: 'es guía turística',
    placeEn: 'in the historic center.',
    placeEs: 'en el centro histórico.'
  },
  {
    id: 'pair_3',
    familyEn: 'My brother',
    familyEs: 'Mi hermano',
    professionEn: 'is a chef',
    professionEs: 'es chef',
    placeEn: 'at the local restaurant.',
    placeEs: 'en el restaurante local.'
  }
];

export const SPEAKING_PHRASES: SpeakingPhrase[] = [
  {
    id: 'phrase_1',
    en: 'Excuse me, where is baggage claim?',
    es: 'Disculpe, ¿dónde está el reclamo de equipaje?',
    phonetic: 'ik-SKYOOZ mee, wear iz BAG-ij klaym?',
    context: 'Preguntar por el área de maletas'
  },
  {
    id: 'phrase_2',
    en: 'It is a blue backpack with a cross.',
    es: 'Es una mochila azul con una cruz.',
    phonetic: 'it iz uh bloo BAK-pak with uh kros.',
    context: 'Describir el objeto perdido'
  },
  {
    id: 'phrase_3',
    en: 'Welcome to Peru, enjoy your stay!',
    es: '¡Bienvenido a Perú, disfrute su estancia!',
    phonetic: 'WEL-kuhm too puh-ROO, en-JOY yor stay!',
    context: 'Despedida cordial de bienvenida'
  }
];
