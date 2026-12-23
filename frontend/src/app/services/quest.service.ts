import { Injectable, signal, effect } from '@angular/core';
import { Quest } from '../models/quest.models';
import type { LevelTwoDialogueLine } from '../features/game/dialogues/level-two-dialogues';

export interface LevelTwoOverlayDialogue {
  lines: readonly LevelTwoDialogueLine[];
  allowSkip?: boolean;
  finishLabel?: string;
  stage?: LevelTwoStage;
  /** Etapa (fondo/NPCs) para los niveles 3-6; se interpreta por cada escena. */
  hubStage?: string;
  cameraShot?: CameraShot;
  onComplete?: () => void;
}

export type ActivityModalType =
  | 'none'
  | 'activity_1_intro'
  | 'activity_2_intro'
  | 'word_search'
  | 'activity_3_intro'
  | 'sentence_matching'
  | 'listening_speaking'
  | 'listening_speaking_cusco'
  | 'level_two_activities'
  | 'level_two_complete'
  | 'level_hub_activities'
  | 'level_hub_complete'
  | 'module_complete';

export type AirportZone = 'interior' | 'exterior_doors' | 'exterior_taxi';
export type CameraShot = 'general' | 'medium';
export type LevelTwoActivityStart = 'passport' | 'travelers' | 'word_search' | 'speaking';
export type LevelTwoStage = 'reception' | 'group';
export type LevelHubLevel = 3 | 4 | 5 | 6;
export type LevelHubActivity = 'search' | 'matching' | 'word_search' | 'speaking';

const INITIAL_QUEST: Quest = {
  id: 'rescue_johns_bag',
  title: 'Llegada al Aeropuerto Jorge Chávez',
  giverName: 'Turista',
  description: 'Ayuda al turista a encontrar su mochila, revisa el clima de Lima, conoce a su familia y recomienda una prenda.',
  status: 'not_started',
  currentStepIndex: 0,
  steps: [
    {
      id: 'step_talk_john',
      instruction: 'Actividad 1: Habla con el turista dentro del aeropuerto.',
      targetNpcOrObject: 'john',
      isCompleted: false
    },
    {
      id: 'step_search_bag',
      instruction: 'Actividad 1: Encuentra la mochila grande azul y rectangular en la faja.',
      targetNpcOrObject: 'suitcase-blue-cross',
      isCompleted: false
    },
    {
      id: 'step_word_search',
      instruction: 'Actividad 2: Resuelve la Sopa de Letras sobre el clima de Lima.',
      targetNpcOrObject: 'word_search',
      isCompleted: false
    },
    {
      id: 'step_sentence_matching',
      instruction: 'Actividad 3: Une con líneas a la familia del turista, profesiones y lugares.',
      targetNpcOrObject: 'sentence_matching',
      isCompleted: false
    },
    {
      id: 'step_speaking_clothes',
      instruction: 'Actividad 4: Recomienda ropa para el clima de Lima y Cusco en Speaking.',
      targetNpcOrObject: 'listening_speaking',
      isCompleted: false
    },
    {
      id: 'step_finish_level',
      instruction: 'Termina el nivel después de ayudar al turista con tu recomendación.',
      targetNpcOrObject: 'john',
      isCompleted: false
    }
  ],
  rewardXp: 250,
  rewardCoins: 100,
  rewardItem: {
    id: 'golden_key_module1',
    name: 'Llave Dorada de San Pedro',
    description: 'Antigua llave forjada en bronce y oro que desbloquea los caminos hacia los siguientes valles.',
    icon: '🗝️',
    category: 'key'
  },
  cosmeticReward: {
    id: 'chullo_dorado',
    name: 'Chullo Sagrado de Guía Experto',
    description: 'Prenda tejida con hilos dorados que distingue a los mejores orientadores turísticos.',
    icon: '🧶',
    category: 'cosmetic'
  }
};

@Injectable({
  providedIn: 'root'
})
export class QuestService {
  public quest = signal<Quest>(this.loadQuest());
  public suitcasesVisible = signal<boolean>(false);
  public hasFoundBackpack = signal<boolean>(false);
  public levelTwoPassportsVisible = signal<boolean>(false);
  public hasFoundLevelTwoPassport = signal<boolean>(false);
  public activeActivityModal = signal<ActivityModalType>('none');
  public levelTwoStartActivity = signal<LevelTwoActivityStart>('passport');
  public levelTwoCameraShot = signal<CameraShot>('general');
  public levelTwoStage = signal<LevelTwoStage>('reception');
  public activeDialogueNpcId = signal<string | null>(null);
  public activeDialogueNodeId = signal<string | null>(null);
  public activeLevelTwoDialogue = signal<LevelTwoOverlayDialogue | null>(null);
  public pendingLevelSelectReturn = signal<boolean>(false);
  public pendingLevelOneReplay = signal<boolean>(false);
  public pendingLevelTwoSelectReturn = signal<boolean>(false);
  public pendingLevelTwoReplay = signal<boolean>(false);

  // Niveles 3-6 (escena base compartida "level hub")
  public levelHubLevel = signal<LevelHubLevel>(3);
  public levelHubStartActivity = signal<LevelHubActivity>('matching');
  public levelHubStage = signal<string>('');
  public levelHubSearchActive = signal<boolean>(false);
  public levelHubSearchFound = signal<boolean>(false);
  public pendingLevelHubSelectReturn = signal<boolean>(false);
  public pendingLevelHubReplay = signal<boolean>(false);

  // Airport Level 1 Zone & Camera State
  public airportZone = signal<AirportZone>('interior');
  public cameraShot = signal<CameraShot>('general');
  public pendingWalkToTaxi = signal<boolean>(false);
  public pendingTaxiAnimation = signal<boolean>(false);
  public taxiParked = signal<boolean>(false);
  public inAirportGameplay = signal<boolean>(false);
  public nearbyInteractTarget = signal<'none' | 'npc' | 'bag' | 'passport'>('none');

  constructor() {
    this.syncFromQuest(true);

    effect(() => {
      try {
        localStorage.setItem('rpg_quest', JSON.stringify(this.quest()));
      } catch { }
    });
  }

  public syncFromQuest(syncZone: boolean = false): void {
    const q = this.quest();
    const backpackFound =
      q.status === 'completed' ||
      q.currentStepIndex >= 2 ||
      Boolean(q.steps[1]?.isCompleted);
    this.hasFoundBackpack.set(backpackFound);
    this.suitcasesVisible.set(q.currentStepIndex === 1 && !backpackFound && q.status !== 'completed');

    if (syncZone) {
      if (q.status === 'completed' || q.currentStepIndex >= 4 || q.currentStepIndex === 2) {
        this.airportZone.set('exterior_taxi');
      } else if (q.currentStepIndex === 3) {
        this.airportZone.set('exterior_doors');
      } else {
        this.airportZone.set('interior');
      }
    }
  }

  public requestLevelSelectReturn(): void {
    this.pendingLevelSelectReturn.set(true);
  }

  public clearLevelSelectReturn(): void {
    this.pendingLevelSelectReturn.set(false);
  }

  public requestLevelOneReplay(): void {
    this.pendingLevelOneReplay.set(true);
  }

  public clearLevelOneReplay(): void {
    this.pendingLevelOneReplay.set(false);
  }

  public requestLevelTwoSelectReturn(): void {
    this.pendingLevelTwoSelectReturn.set(true);
  }

  public clearLevelTwoSelectReturn(): void {
    this.pendingLevelTwoSelectReturn.set(false);
  }

  public requestLevelTwoReplay(): void {
    this.pendingLevelTwoReplay.set(true);
  }

  public clearLevelTwoReplay(): void {
    this.pendingLevelTwoReplay.set(false);
  }

  public requestLevelHubSelectReturn(): void {
    this.pendingLevelHubSelectReturn.set(true);
  }

  public clearLevelHubSelectReturn(): void {
    this.pendingLevelHubSelectReturn.set(false);
  }

  public requestLevelHubReplay(): void {
    this.pendingLevelHubReplay.set(true);
  }

  public clearLevelHubReplay(): void {
    this.pendingLevelHubReplay.set(false);
  }

  private loadQuest(): Quest {
    try {
      const saved = localStorage.getItem('rpg_quest');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.steps) && parsed.steps.length === INITIAL_QUEST.steps.length) {
          return parsed;
        }
      }
    } catch { }
    return INITIAL_QUEST;
  }

  public restartLevelOne(): void {
    this.quest.set(INITIAL_QUEST);
    this.suitcasesVisible.set(false);
    this.hasFoundBackpack.set(false);
    this.activeActivityModal.set('none');
    this.activeDialogueNpcId.set(null);
    this.activeDialogueNodeId.set(null);
    this.pendingLevelSelectReturn.set(false);
    this.pendingLevelOneReplay.set(false);
    this.airportZone.set('interior');
    this.cameraShot.set('general');
    this.pendingWalkToTaxi.set(false);
    this.pendingTaxiAnimation.set(false);
    this.taxiParked.set(false);
    try {
      localStorage.removeItem('rpg_quest');
    } catch { }
  }

  public replaySuitcaseActivity(): void {
    this.hasFoundBackpack.set(false);
    this.suitcasesVisible.set(false);
    this.airportZone.set('interior');
    this.cameraShot.set('general');
    this.activeActivityModal.set('none');
    this.openDialogue('john', 'start');
  }

  public startLevelTwoPassportSearch(): void {
    this.hasFoundLevelTwoPassport.set(false);
    this.levelTwoPassportsVisible.set(true);
    this.levelTwoCameraShot.set('general');
    this.activeActivityModal.set('none');
  }

  public resetLevelTwoPassportState(completed: boolean = false): void {
    this.hasFoundLevelTwoPassport.set(completed);
    this.levelTwoPassportsVisible.set(false);
  }

  public startLevelHubSearch(): void {
    this.levelHubSearchFound.set(false);
    this.levelHubSearchActive.set(true);
    this.levelTwoCameraShot.set('general');
    this.activeActivityModal.set('none');
  }

  public resetLevelHubSearchState(completed: boolean = false): void {
    this.levelHubSearchFound.set(completed);
    this.levelHubSearchActive.set(false);
  }

  public openDialogue(npcId: string, nodeId?: string): void {
    this.activeDialogueNpcId.set(npcId);
    if (nodeId) {
      this.activeDialogueNodeId.set(nodeId);
      return;
    }

    const q = this.quest();
    const stepIdx = q.currentStepIndex;

    if (q.status === 'completed') {
      this.activeDialogueNodeId.set('quest_completed');
      return;
    }

    if (npcId === 'john') {
      if (stepIdx === 0) this.activeDialogueNodeId.set('start');
      else if (stepIdx === 1) this.activeDialogueNodeId.set('waiting_for_bag');
      else if (stepIdx === 2) this.activeDialogueNodeId.set('act3_start');
      else if (stepIdx === 3) this.activeDialogueNodeId.set('act2_start');
      else if (stepIdx === 4) this.activeDialogueNodeId.set('act4_lima_1');
      else this.activeDialogueNodeId.set(this.taxiParked() ? 'act4_end_2' : 'act4_end_1');
    } else {
      this.activeDialogueNodeId.set('start');
    }
  }

  public closeDialogue(): void {
    this.activeDialogueNpcId.set(null);
    this.activeDialogueNodeId.set(null);
    this.activeLevelTwoDialogue.set(null);
  }

  public openLevelTwoDialogue(config: LevelTwoOverlayDialogue): void {
    this.activeDialogueNpcId.set(null);
    this.activeDialogueNodeId.set(null);
    if (config.stage) {
      this.levelTwoStage.set(config.stage);
    }
    if (config.hubStage) {
      this.levelHubStage.set(config.hubStage);
    }
    if (config.cameraShot) {
      this.levelTwoCameraShot.set(config.cameraShot);
    }
    this.activeLevelTwoDialogue.set(config);
  }

  public closeLevelTwoDialogue(): void {
    this.activeLevelTwoDialogue.set(null);
    this.levelTwoCameraShot.set('general');
  }

  public advanceQuestStep(): void {
    this.advanceQuestTo(this.quest().currentStepIndex + 1);
  }

  public advanceQuestTo(targetStepIndex: number): void {
    this.quest.update(prev => {
      const clampedTarget = Math.min(prev.steps.length - 1, Math.max(0, targetStepIndex));
      const nextIndex = Math.max(prev.currentStepIndex, clampedTarget);
      const isAlreadyCompleted = prev.status === 'completed';
      const updatedSteps = prev.steps.map((s, idx) => ({
        ...s,
        isCompleted: isAlreadyCompleted || idx < nextIndex
      }));
      const newStatus = isAlreadyCompleted
        ? 'completed'
        : (nextIndex >= prev.steps.length - 1 ? 'ready_to_turn_in' : 'in_progress');
      return {
        ...prev,
        currentStepIndex: nextIndex,
        steps: updatedSteps,
        status: newStatus
      };
    });
    this.syncFromQuest();
  }

  public completeModuleOne(): void {
    this.quest.update(prev => ({
      ...prev,
      currentStepIndex: prev.steps.length - 1,
      status: 'completed',
      steps: prev.steps.map(s => ({ ...s, isCompleted: true }))
    }));
    this.syncFromQuest();
  }

  public syncProgressFromBackend(
    stepIndex: number,
    completed: boolean,
    started: boolean,
    syncZone: boolean = false,
  ): void {
    const isActivelySearchingSuitcases =
      !syncZone &&
      !this.hasFoundBackpack() &&
      (this.suitcasesVisible() || this.activeDialogueNpcId() === 'john');

    if (completed) {
      this.quest.update(prev => ({
        ...prev,
        currentStepIndex: prev.steps.length - 1,
        status: 'completed',
        steps: prev.steps.map(s => ({ ...s, isCompleted: true })),
      }));
      if (!isActivelySearchingSuitcases) {
        this.syncFromQuest(syncZone);
      }
      return;
    }

    const lastIndex = INITIAL_QUEST.steps.length - 1;
    const minActiveStep = !syncZone ? this.quest().currentStepIndex : 0;
    const currentStepIndex = Math.max(0, Math.min(lastIndex, Math.max(stepIndex, minActiveStep)));
    const status = currentStepIndex === 0 && !started
      ? 'not_started'
      : currentStepIndex === lastIndex
        ? 'ready_to_turn_in'
        : 'in_progress';
    this.quest.set({
      ...INITIAL_QUEST,
      currentStepIndex,
      status,
      steps: INITIAL_QUEST.steps.map((step, index) => ({
        ...step,
        isCompleted: index < currentStepIndex,
      })),
    });
    if (!isActivelySearchingSuitcases) {
      this.syncFromQuest(syncZone);
    }
  }
}
