import { ExerciseType, GameApiService } from '../../../services/game-api.service';
import { GameService } from '../../../services/game.service';
import { LevelHubActivity, LevelHubLevel, QuestService } from '../../../services/quest.service';
import type { LevelTwoDialogueLine } from './level-two-dialogues';

/**
 * Flujo compartido de los niveles 3 a 6.
 *
 * Cada nivel define un `LevelHubScript` (ver `level-N-dialogues.ts`) con los diálogos del guion y
 * este módulo se encarga de encadenar: diálogo de introducción -> actividad -> retroalimentación
 * -> diálogo de cierre -> siguiente actividad (o pantalla final del nivel).
 */

export interface HubDialogueBlock {
  lines: readonly LevelTwoDialogueLine[];
  /** Etapa (fondo/posición de NPCs) que la escena del nivel debe mostrar durante el bloque. */
  stage: string;
  finishLabel?: string;
}

export interface HubFeedbackText {
  title: string;
  message: string;
  englishPhrase?: string;
  tip?: string;
}

export interface HubActivityScript {
  intro: readonly HubDialogueBlock[];
  completed: readonly HubDialogueBlock[];
  success: HubFeedbackText;
}

export interface LevelHubScript {
  level: LevelHubLevel;
  /** Orden en el que se juegan las actividades (el mismo que `orden` de los ejercicios en el backend). */
  order: readonly LevelHubActivity[];
  activities: Record<LevelHubActivity, HubActivityScript>;
  /** Respuestas del turista cuando el jugador elige un objeto incorrecto (se rotan). */
  incorrectResponses: readonly string[];
  searchWrongTitle: string;
  searchWrongTip: string;
  /** Etiqueta del último botón del nivel. */
  completeLabel: string;
}

export const HUB_EXERCISE_TYPE: Record<LevelHubActivity, ExerciseType> = {
  search: 'BUSCAR_OBJETOS',
  matching: 'UNIR_CON_LINEAS',
  word_search: 'SOPA_DE_LETRAS',
  speaking: 'SELECCION',
};

export const HUB_ACTIVITY_LABEL: Record<LevelHubActivity, string> = {
  search: 'Búsqueda',
  matching: 'Unir con líneas',
  word_search: 'Sopa de letras',
  speaking: 'Speaking',
};

export function hubLine(speaker: string, text: string): LevelTwoDialogueLine {
  return { speaker, initials: speaker.charAt(0).toUpperCase(), text };
}

function openHubActivityModal(quest: QuestService, script: LevelHubScript, activity: LevelHubActivity): void {
  quest.levelHubLevel.set(script.level);
  quest.levelTwoCameraShot.set('general');
  quest.levelHubStartActivity.set(activity);
  quest.activeActivityModal.set('level_hub_activities');
}

function runBlocks(
  quest: QuestService,
  blocks: readonly HubDialogueBlock[],
  allowSkip: boolean,
  onDone: () => void,
  index = 0,
): void {
  const block = blocks[index];
  if (!block) {
    onDone();
    return;
  }
  quest.openLevelTwoDialogue({
    lines: block.lines,
    hubStage: block.stage,
    cameraShot: 'medium',
    allowSkip,
    finishLabel: block.finishLabel ?? 'Continuar ▶',
    onComplete: () => runBlocks(quest, blocks, allowSkip, onDone, index + 1),
  });
}

/** Diálogos previos de una actividad y apertura de la actividad al terminarlos. */
export function startHubActivityDialogue(
  quest: QuestService,
  script: LevelHubScript,
  activity: LevelHubActivity,
): void {
  quest.activeActivityModal.set('none');
  quest.levelHubLevel.set(script.level);
  if (activity === 'search') {
    quest.resetLevelHubSearchState(false);
  }
  runBlocks(quest, script.activities[activity].intro, true, () => {
    if (activity === 'search') {
      quest.startLevelHubSearch();
    } else {
      openHubActivityModal(quest, script, activity);
    }
  });
}

/** Diálogos de cierre de una actividad; encadena con la siguiente o con la pantalla final. */
export function completeHubActivityDialogue(
  quest: QuestService,
  script: LevelHubScript,
  activity: LevelHubActivity,
): void {
  quest.activeActivityModal.set('none');
  quest.levelHubLevel.set(script.level);
  const index = script.order.indexOf(activity);
  const next = index >= 0 ? script.order[index + 1] : undefined;
  const blocks = script.activities[activity].completed;

  const afterBlocks = () => {
    if (next) {
      startHubActivityDialogue(quest, script, next);
      return;
    }
    quest.levelTwoCameraShot.set('general');
    quest.activeActivityModal.set('level_hub_complete');
  };

  if (!blocks.length) {
    afterBlocks();
    return;
  }
  const lastIndex = blocks.length - 1;
  const decorated = blocks.map((block, i) =>
    i === lastIndex && !next ? { ...block, finishLabel: script.completeLabel } : block,
  );
  runBlocks(quest, decorated, false, afterBlocks);
}

/** Primera actividad del nivel que el jugador todavía no ha completado en el backend. */
export function resolveNextHubActivity(
  gameApi: GameApiService | undefined,
  script: LevelHubScript,
): LevelHubActivity {
  if (!gameApi) {
    return script.order[0];
  }
  for (const activity of script.order) {
    const exercise = gameApi.levelExerciseByType(script.level, HUB_EXERCISE_TYPE[activity]);
    if (exercise && !gameApi.isLevelExerciseCompleted(script.level, exercise)) {
      return activity;
    }
  }
  return script.order[script.order.length - 1];
}

/** ¿Se puede abrir la actividad o falta completar la anterior? Devuelve el ejercicio pendiente. */
export function getHubPrerequisite(
  gameApi: GameApiService | undefined,
  script: LevelHubScript,
  activity: LevelHubActivity,
) {
  return gameApi?.getIncompleteLevelPrerequisiteByType(script.level, HUB_EXERCISE_TYPE[activity]) ?? null;
}

/** Retroalimentación al completar una actividad con modal (unir, sopa, speaking). */
export function showHubSuccessFeedback(
  quest: QuestService,
  gameService: GameService,
  script: LevelHubScript,
  activity: LevelHubActivity,
  confettiFn?: () => void,
): void {
  try {
    confettiFn?.();
  } catch {
    /* el confeti es decorativo */
  }
  const info = script.activities[activity].success;
  gameService.showFeedback({
    ...info,
    isSuccess: true,
    primaryActionLabel: 'CONTINUAR ➔',
    onContinue: () => completeHubActivityDialogue(quest, script, activity),
  });
}

/** Inicio y cierre de la actividad de búsqueda de un nivel (diálogos + estado de la escena). */
export interface HubSearchFlow {
  start: (quest: QuestService) => void;
  complete: (quest: QuestService) => void;
}

export function createHubSearchFlow(script: LevelHubScript): HubSearchFlow {
  return {
    start: (quest) => startHubActivityDialogue(quest, script, 'search'),
    complete: (quest) => completeHubActivityDialogue(quest, script, 'search'),
  };
}