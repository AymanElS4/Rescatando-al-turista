import { LevelHubActivity, LevelHubLevel } from '../../services/quest.service';
import type { BackendExercise } from '../../services/game-api.service';
import {
  EXTERIOR_ASSETS,
  LEVEL_FIVE_ASSETS,
  LEVEL_FOUR_ASSETS,
  LEVEL_SIX_ASSETS,
  LEVEL_THREE_ASSETS,
  LEVEL_TWO_ASSETS,
} from '../../utils/assets.constants';
import { LevelHubScript, HUB_ACTIVITY_LABEL } from '../../features/game/dialogues/level-hub-flow';
import { levelThreeScript } from '../../features/game/dialogues/level-three-dialogues';
import { levelFourScript } from '../../features/game/dialogues/level-four-dialogues';
import { levelFiveScript } from '../../features/game/dialogues/level-five-dialogues';
import { levelSixScript, levelSixIntermissionLines } from '../../features/game/dialogues/level-six-dialogues';
import type { LevelTwoDialogueLine } from '../../features/game/dialogues/level-two-dialogues';

/** Configuración visual y textual de las actividades con modal de los niveles 3 a 6. */
export interface LevelHubConfig {
  level: LevelHubLevel;
  script: LevelHubScript;
  /** Fondo (desenfocado) detrás de los modales; el recurso visual se añadirá después. */
  bgUrl: string;
  /** Retratos por nombre (en minúsculas) de los viajeros que aparecen en las actividades. */
  portraits: Record<string, string>;
  guidePortrait: string;
  matching: { title: string; leftNoun: string; rightNoun: string; leftIcon: string; rightIcon: string; hideSentenceText: boolean; tip: string };
  wordSearch: { title: string; subject: string; icon: string };
  speaking: { title: string; roleLabel: string; intermissionLines: readonly LevelTwoDialogueLine[] };
}

const PORTRAIT_KEYS = ['leo', 'emma', 'daniel', 'sophie', 'mateo'] as const;

function portraits(source: Record<(typeof PORTRAIT_KEYS)[number], string>): Record<string, string> {
  return { ...source, ema: source.emma, turista: LEVEL_TWO_ASSETS.sprites.tourist };
}

export const LEVEL_HUB_CONFIG: Record<LevelHubLevel, LevelHubConfig> = {
  3: {
    level: 3,
    script: levelThreeScript,
    bgUrl: LEVEL_THREE_ASSETS.backgrounds.livingRoom,
    portraits: portraits(LEVEL_THREE_ASSETS.tourists),
    guidePortrait: EXTERIOR_ASSETS.guiaPortrait,
    matching: {
      title: 'Horario del tour',
      leftNoun: 'Hora',
      rightNoun: 'Actividad',
      leftIcon: '🕒',
      rightIcon: '🎟️',
      hideSentenceText: true,
      tip: 'Pulsa 🔊 para escuchar a la recepcionista y fíjate en la hora que menciona.',
    },
    wordSearch: { title: 'Sopa de Letras • Transportes', subject: 'transportes', icon: '🚌' },
    speaking: { title: 'Speaking • Tiempo libre', roleLabel: 'dice', intermissionLines: [] },
  },
  4: {
    level: 4,
    script: levelFourScript,
    bgUrl: LEVEL_FOUR_ASSETS.backgrounds.lounge,
    portraits: portraits(LEVEL_FOUR_ASSETS.tourists),
    guidePortrait: EXTERIOR_ASSETS.guiaPortrait,
    matching: {
      title: 'Fotos del día',
      leftNoun: 'Viajero',
      rightNoun: 'Foto',
      leftIcon: '👤',
      rightIcon: '📷',
      hideSentenceText: false,
      tip: 'Lee lo que cuenta cada viajero (pasado simple) y elige la foto del lugar que visitó.',
    },
    wordSearch: { title: 'Sopa de Letras • Pasado simple', subject: 'verbos en pasado', icon: '⏪' },
    speaking: { title: 'Speaking • Recuerdos del día', roleLabel: 'dice', intermissionLines: [] },
  },
  5: {
    level: 5,
    script: levelFiveScript,
    bgUrl: LEVEL_FIVE_ASSETS.backgrounds.mainSquare,
    portraits: portraits(LEVEL_FIVE_ASSETS.tourists),
    guidePortrait: EXTERIOR_ASSETS.guiaPortrait,
    matching: {
      title: 'Actividades del Inti Raymi',
      leftNoun: 'Viajero',
      rightNoun: 'Actividad',
      leftIcon: '👤',
      rightIcon: '🎒',
      hideSentenceText: false,
      tip: 'Lee lo que dice cada viajero y busca la actividad que le interesa.',
    },
    wordSearch: { title: 'Sopa de Letras • Animales', subject: 'animales', icon: '🦙' },
    speaking: { title: 'Speaking • Sobre tu país', roleLabel: 'dice', intermissionLines: [] },
  },
  6: {
    level: 6,
    script: levelSixScript,
    bgUrl: LEVEL_SIX_ASSETS.backgrounds.restaurant,
    portraits: portraits(LEVEL_SIX_ASSETS.tourists),
    guidePortrait: EXTERIOR_ASSETS.guiaPortrait,
    matching: {
      title: 'Platos del restaurante',
      leftNoun: 'Viajero',
      rightNoun: 'Plato',
      leftIcon: '👤',
      rightIcon: '🍽️',
      hideSentenceText: false,
      tip: 'Lee lo que pide cada viajero y elige el plato que mejor encaja.',
    },
    wordSearch: { title: 'Sopa de Letras • Comida', subject: 'comida', icon: '🍴' },
    speaking: { title: 'Speaking • Machu Picchu', roleLabel: 'dice', intermissionLines: levelSixIntermissionLines },
  },
};

/** Texto de la píldora del banner, p. ej. «ACTIVIDAD 2 • UNIR CON LÍNEAS» (según el orden del guion). */
export function hubActivityPill(level: LevelHubLevel, activity: LevelHubActivity): string {
  const script = LEVEL_HUB_CONFIG[level].script;
  const index = script.order.indexOf(activity);
  return `ACTIVIDAD ${index + 1} • ${HUB_ACTIVITY_LABEL[activity].toUpperCase()}`;
}

/** `contenido` puede llegar como objeto o como texto JSON: se normaliza siempre a objeto. */
export function parseExerciseContent(exercise: BackendExercise | null | undefined): Record<string, unknown> {
  const raw = exercise?.contenido as unknown;
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}
