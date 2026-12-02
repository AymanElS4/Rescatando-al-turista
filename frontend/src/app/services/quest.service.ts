import { Injectable, signal, effect } from '@angular/core';
import { Quest } from '../models/quest.models';

export type ActivityModalType = 
  | 'none' 
  | 'activity_1_intro' 
  | 'activity_2_intro' 
  | 'word_search' 
  | 'activity_3_intro' 
  | 'sentence_matching' 
  | 'listening_speaking' 
  | 'module_complete';

const INITIAL_QUEST: Quest = {
  id: 'rescue_johns_bag',
  title: 'La Maleta Perdida de John',
  giverName: 'Mr. John',
  description: 'Ayuda al turista extranjero a localizar su equipaje y comprender el vocabulario clave en inglés.',
  status: 'not_started',
  currentStepIndex: 0,
  steps: [
    {
      id: 'step_talk_john',
      instruction: 'Habla con Mr. John en el aeropuerto para saber qué necesita.',
      targetNpcOrObject: 'john',
      isCompleted: false
    },
    {
      id: 'step_search_bag',
      instruction: 'Encuentra la "blue backpack with a cross" en la faja de equipajes.',
      targetNpcOrObject: 'suitcase-blue-cross',
      isCompleted: false
    },
    {
      id: 'step_return_bag',
      instruction: 'Regresa con Mr. John y entrégale su mochila azul.',
      targetNpcOrObject: 'john',
      isCompleted: false
    },
    {
      id: 'step_word_search',
      instruction: 'Resuelve la Sopa de Letras con las palabras clave (Actividad 2).',
      targetNpcOrObject: 'word_search',
      isCompleted: false
    },
    {
      id: 'step_sentence_matching',
      instruction: 'Une con líneas los personajes, profesiones y lugares (Actividad 3).',
      targetNpcOrObject: 'sentence_matching',
      isCompleted: false
    },
    {
      id: 'step_speaking',
      instruction: 'Practica la expresión oral en la sección de Speaking (Actividad 4).',
      targetNpcOrObject: 'listening_speaking',
      isCompleted: false
    },
    {
      id: 'step_receive_rewards',
      instruction: 'Habla con Don Mateo para recibir la Llave Dorada del Valle.',
      targetNpcOrObject: 'mateo',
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
  public activeActivityModal = signal<ActivityModalType>('none');
  public activeDialogueNpcId = signal<string | null>(null);
  public activeDialogueNodeId = signal<string | null>(null);
  public pendingLevelSelectReturn = signal<boolean>(false);

  constructor() {
    this.syncFromQuest();

    effect(() => {
      try {
        localStorage.setItem('rpg_quest', JSON.stringify(this.quest()));
      } catch {}
    });
  }

  public syncFromQuest(): void {
    const q = this.quest();
    const backpackFound =
      q.status === 'completed' ||
      q.currentStepIndex >= 2 ||
      Boolean(q.steps[1]?.isCompleted);
    this.hasFoundBackpack.set(backpackFound);
    this.suitcasesVisible.set(q.currentStepIndex === 1 && !backpackFound && q.status !== 'completed');
  }

  public requestLevelSelectReturn(): void {
    this.pendingLevelSelectReturn.set(true);
  }

  public clearLevelSelectReturn(): void {
    this.pendingLevelSelectReturn.set(false);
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
    } catch {}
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
    try {
      localStorage.removeItem('rpg_quest');
    } catch {}
  }

  public replaySuitcaseActivity(): void {
    this.hasFoundBackpack.set(false);
    this.suitcasesVisible.set(true);
    this.closeDialogue();
    this.activeActivityModal.set('activity_1_intro');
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
      if (npcId === 'john' || npcId === 'mateo') {
        this.activeDialogueNodeId.set('quest_completed');
      } else {
        this.activeDialogueNodeId.set('start');
      }
      return;
    }

    if (npcId === 'john') {
      if (stepIdx === 0) this.activeDialogueNodeId.set('start');
      else if (stepIdx === 1) this.activeDialogueNodeId.set('waiting_for_bag');
      else if (stepIdx === 2) this.activeDialogueNodeId.set('bag_found');
      else if (stepIdx === 3) this.activeDialogueNodeId.set('word_search_intro');
      else if (stepIdx === 4) this.activeDialogueNodeId.set('word_search_done');
      else if (stepIdx === 5) this.activeDialogueNodeId.set('matching_done');
      else this.activeDialogueNodeId.set('all_activities_done');
    } else if (npcId === 'mateo') {
      if (stepIdx >= 6) this.activeDialogueNodeId.set('mateo_reward');
      else this.activeDialogueNodeId.set('start');
    } else {
      this.activeDialogueNodeId.set('start');
    }
  }

  public closeDialogue(): void {
    this.activeDialogueNpcId.set(null);
    this.activeDialogueNodeId.set(null);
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
}
