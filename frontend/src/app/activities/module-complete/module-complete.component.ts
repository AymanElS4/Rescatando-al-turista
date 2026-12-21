import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel, QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { GameApiService } from '../../services/game-api.service';
import { switchMap } from 'rxjs';

const HUB_COMPLETE_SUMMARY: Record<LevelHubLevel, { title: string; subtitle: string; rewards: { icon: string; name: string; text: string }[]}> = {
  3: {
    title: '¡NIVEL 3 COMPLETADO!',
    subtitle: 'Un día de tour • Guía de Tiempo Libre',
    rewards: [
      { icon: '📷', name: 'Cámara recuperada', text: 'Encontraste la cámara del turista y organizaste su día de tour.' },
      { icon: '🚌', name: 'Insignia de Guía de Transporte', text: 'Dominas los medios de transporte y los horarios del tour.' },
    ],
  },
  4: {
    title: '¡NIVEL 4 COMPLETADO!',
    subtitle: 'Recuerdos del día • Guía Narrador',
    rewards: [
      { icon: '🖼️', name: 'Álbum de recuerdos', text: 'Recuperaste las fotos del día y contaste lo que hicieron los turistas.' },
      { icon: '🗣️', name: 'Insignia de Guía Narrador', text: 'Hablas en pasado para recordar las experiencias del grupo.' },
    ],
  },
  5: {
    title: '¡NIVEL 5 COMPLETADO!',
    subtitle: 'Inti Raymi en Cusco • Guía Cultural',
    rewards: [
      { icon: '☀️', name: 'Folleto del Inti Raymi', text: 'Encontraste el folleto y explicaste la fiesta del sol a los turistas.' },
      { icon: '🦙', name: 'Insignia de Guía Cultural', text: 'Conoces la fauna, las tradiciones y los sitios de Cusco.' },
    ],
  },
  6: {
    title: '¡NIVEL 6 COMPLETADO!',
    subtitle: 'Machu Picchu • Guía Experto',
    rewards: [
      { icon: '🏔️', name: 'Chullo de Machu Picchu', text: 'Recuperaste el chullo del turista y guiaste la visita a la ciudadela.' },
      { icon: '🏆', name: 'Título de Guía Experto', text: '¡Completaste toda la aventura de Rescatando al turista!' },
    ],
  },
};

@Component({
  selector: 'app-module-complete-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './module-complete.component.html',
  styleUrl: './module-complete.component.scss'
})
export class ModuleCompleteModalComponent {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private gameApi = inject(GameApiService);

  public activeModal = this.questService.activeActivityModal;
  public submissionError = '';
  public isSubmitting = false;

  get isLevelTwo(): boolean {
    return this.activeModal() === 'level_two_complete';
  }

  /** Nivel 3-6 que usa la escena hub compartida (null si es el nivel 1 o 2). */
  get hubLevel(): LevelHubLevel | null {
    return this.activeModal() === 'level_hub_complete' ? this.questService.levelHubLevel() : null;
  }

  get hubSummary(): { title: string; subtitle: string; rewards: { icon: string; name: string; text: string }[]} | null {
    const level = this.hubLevel;
    return level ? HUB_COMPLETE_SUMMARY[level] : null;
  }

  get alreadyClaimedHubSoles(): boolean {
    const level = this.hubLevel;
    if (!level) return false;
    const levelId = this.gameApi.levelData(level)?.nivel_id;
    return this.playerService.hasLevelSolesReward(level) ||
      (Boolean(levelId) && this.gameApi.levelRecords().some((record) => record.nivel === levelId));
  }

  get alreadyClaimedSoles(): boolean {
    return this.playerService.hasLevelSolesReward(1) || this.gameApi.levelRecords().length > 0;
  }

  get alreadyClaimedLevelTwoSoles(): boolean {
    const levelTwoId = this.gameApi.levelTwo()?.nivel_id;
    return this.playerService.hasLevelSolesReward(2) ||
      (Boolean(levelTwoId) && this.gameApi.levelRecords().some((record) => record.nivel === levelTwoId));
  }

  public finishModule(): void {
    if (this.hubLevel) {
      this.finishHubLevel(this.hubLevel);
      return;
    }
    if (this.isLevelTwo) {
      this.finishLevelTwo();
      return;
    }
    const firstCompletion = this.questService.quest().status !== 'completed';
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.finalizeLevel().subscribe({
      next: () => {
        this.isSubmitting = false;
        this.applyLevelCompletionRewards(firstCompletion);
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelSelectReturn();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  public replayCurrentLevel(): void {
    if (this.hubLevel) {
      this.replayHubLevel(this.hubLevel);
      return;
    }
    if (this.isLevelTwo) {
      this.replayLevelTwo();
      return;
    }
    this.replayLevelOne();
  }

  private finishHubLevel(level: LevelHubLevel): void {
    const levelId = this.gameApi.levelData(level)?.nivel_id;
    const firstCompletion = !levelId ||
      this.gameApi.progresses().find((item) => item.nivel === levelId)?.estado !== 'COMPLETADO';
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.finalizeLevelByNumber(level).subscribe({
      next: () => {
        this.isSubmitting = false;
        if (firstCompletion) {
          this.playerService.addXp(250);
        }
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelHubSelectReturn();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  private replayHubLevel(level: LevelHubLevel): void {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.resetLevelByNumber(level).pipe(
      switchMap(() => this.gameApi.startLevelByNumber(level)),
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.questService.resetLevelHubSearchState(false);
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelHubReplay();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  private finishLevelTwo(): void {
    const levelTwoId = this.gameApi.levelTwo()?.nivel_id;
    const firstCompletion = !levelTwoId ||
      this.gameApi.progresses().find((item) => item.nivel === levelTwoId)?.estado !== 'COMPLETADO';
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.finalizeLevelTwo().subscribe({
      next: () => {
        this.isSubmitting = false;
        if (firstCompletion) {
          this.playerService.addXp(250);
        }
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelTwoSelectReturn();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  private replayLevelTwo(): void {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.resetLevelTwo().pipe(
      switchMap(() => this.gameApi.startLevelTwo()),
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.questService.resetLevelTwoPassportState(false);
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelTwoReplay();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  public replayLevelOne(): void {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.resetLevel().pipe(
      switchMap(() => this.gameApi.startLevel()),
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.questService.activeActivityModal.set('none');
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  private applyLevelCompletionRewards(firstCompletion: boolean): void {
    if (firstCompletion) {
      this.playerService.addXp(250);
    }
    this.playerService.addItem({
      id: 'golden_key_module1',
      name: 'Llave Dorada de San Pedro',
      description: 'Antigua llave forjada en bronce y oro que desbloquea los caminos hacia los siguientes valles.',
      icon: '🗝️',
      category: 'key'
    });
    this.playerService.applyBackendAttribute({
      id: 'head_chullo_dorado',
      category: 'head',
      price: 0,
      hatValue: 'chullo_dorado',
    });
    this.questService.completeModuleOne();
  }
}
