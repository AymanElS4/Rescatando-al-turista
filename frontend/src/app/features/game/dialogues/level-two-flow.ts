import { BackendExercise, GameApiService } from '../../../services/game-api.service';
import { GameService } from '../../../services/game.service';
import { LevelTwoActivityStart, QuestService } from '../../../services/quest.service';
import { LevelTwoDialogueLine, levelTwoDialogues } from './level-two-dialogues';

function parseExerciseContent(contenido: unknown): Record<string, unknown> | null {
  if (typeof contenido === 'string') {
    try {
      const parsed = JSON.parse(contenido);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  if (contenido && typeof contenido === 'object' && !Array.isArray(contenido)) {
    return contenido as Record<string, unknown>;
  }
  return null;
}

export function resolvePassportColor(exercise: BackendExercise | null | undefined): string {
  if (!exercise) return 'blue';

  const fromPrompt = exercise.enunciado.match(/\b(blue|yellow|red)\b/i)?.[0]?.toLowerCase();
  if (fromPrompt) return fromPrompt;

  const content = parseExerciseContent(exercise.contenido);
  const rawColor = content?.['color_correcto_provisional'];
  if (typeof rawColor === 'string' && rawColor.trim()) {
    return rawColor.trim().toLowerCase();
  }

  return 'blue';
}

function buildPassportIntroLines(gameApi?: GameApiService): readonly LevelTwoDialogueLine[] {
  const exercise = gameApi?.levelTwoPassportExercise?.() ?? null;
  const color = resolvePassportColor(exercise);
  return levelTwoDialogues.receptionPassportActivity.intro.map((line) => ({
    ...line,
    text: line.text.replace('[color]', color),
  }));
}

function openActivityModal(questService: QuestService, activity: LevelTwoActivityStart): void {
  questService.levelTwoCameraShot.set('general');
  questService.levelTwoStartActivity.set(activity);
  questService.activeActivityModal.set('level_two_activities');
}

export function startLevelTwoActivityDialogue(
  questService: QuestService,
  gameApi: GameApiService | undefined,
  activity: LevelTwoActivityStart,
): void {
  questService.activeActivityModal.set('none');

  switch (activity) {
    case 'passport':
      questService.resetLevelTwoPassportState(false);
      questService.openLevelTwoDialogue({
        lines: buildPassportIntroLines(gameApi),
        stage: 'reception',
        cameraShot: 'medium',
        finishLabel: 'Buscar pasaporte ▶',
        onComplete: () => questService.startLevelTwoPassportSearch(),
      });
      return;

    case 'travelers':
      questService.openLevelTwoDialogue({
        lines: levelTwoDialogues.receptionTravelersActivity.introReception,
        stage: 'reception',
        cameraShot: 'medium',
        finishLabel: 'Acercarse al grupo ▶',
        onComplete: () => {
          questService.openLevelTwoDialogue({
            lines: levelTwoDialogues.receptionTravelersActivity.introGroup,
            stage: 'group',
            cameraShot: 'medium',
            finishLabel: 'Relacionar viajeros ▶',
            onComplete: () => openActivityModal(questService, 'travelers'),
          });
        },
      });
      return;

    case 'word_search':
      questService.openLevelTwoDialogue({
        lines: [
          ...levelTwoDialogues.hobbiesWordSearchActivity.beforeActivity,
          ...levelTwoDialogues.hobbiesWordSearchActivity.onStart,
        ],
        stage: 'group',
        cameraShot: 'medium',
        finishLabel: 'Ir a la sopa de letras ▶',
        onComplete: () => openActivityModal(questService, 'word_search'),
      });
      return;

    case 'speaking':
      questService.openLevelTwoDialogue({
        lines: levelTwoDialogues.itinerarySpeakingActivity.beforeStart,
        stage: 'group',
        cameraShot: 'medium',
        finishLabel: 'Comenzar turnos ▶',
        onComplete: () => openActivityModal(questService, 'speaking'),
      });
      return;
  }
}

export function completeLevelTwoActivityDialogue(
  questService: QuestService,
  gameApi: GameApiService | undefined,
  gameService: GameService,
  activity: LevelTwoActivityStart,
): void {
  questService.activeActivityModal.set('none');

  switch (activity) {
    case 'passport':
      questService.openLevelTwoDialogue({
        lines: levelTwoDialogues.receptionPassportActivity.completed,
        stage: 'reception',
        cameraShot: 'medium',
        allowSkip: false,
        finishLabel: 'Continuar ▶',
        onComplete: () => startLevelTwoActivityDialogue(questService, gameApi, 'travelers'),
      });
      return;

    case 'travelers':
      questService.openLevelTwoDialogue({
        lines: [levelTwoDialogues.receptionTravelersActivity.completed],
        stage: 'group',
        cameraShot: 'medium',
        allowSkip: false,
        finishLabel: 'Continuar ▶',
        onComplete: () => startLevelTwoActivityDialogue(questService, gameApi, 'word_search'),
      });
      return;

    case 'word_search':
      questService.openLevelTwoDialogue({
        lines: [levelTwoDialogues.hobbiesWordSearchActivity.completed],
        stage: 'group',
        cameraShot: 'medium',
        allowSkip: false,
        finishLabel: 'Continuar ▶',
        onComplete: () => startLevelTwoActivityDialogue(questService, gameApi, 'speaking'),
      });
      return;

    case 'speaking':
      questService.openLevelTwoDialogue({
        lines: levelTwoDialogues.itinerarySpeakingActivity.completed,
        stage: 'group',
        cameraShot: 'medium',
        allowSkip: false,
        finishLabel: 'Finalizar Nivel 2 ✔',
        onComplete: () => {
          questService.levelTwoCameraShot.set('general');
          if (!gameApi?.levelTwo() || typeof gameApi.finalizeLevelTwo !== 'function') {
            return;
          }
          gameApi.finalizeLevelTwo().subscribe({
            next: () => {
              gameService.showFeedback({
                title: '¡Recepción completada!',
                message: 'Organizaste el itinerario con el grupo. ¡Listos para iniciar la excursión!',
                isSuccess: true,
                primaryActionLabel: 'CONTINUAR',
              });
            },
            error: () => undefined,
          });
        },
      });
      return;
  }
}
