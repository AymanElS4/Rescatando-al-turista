import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { LevelTwoActivityStart, QuestService } from '../../services/quest.service';
import { GameApiService } from '../../services/game-api.service';
import { GameService } from '../../services/game.service';
import { completeLevelTwoActivityDialogue } from '../../features/game/dialogues/level-two-flow';
import confetti from 'canvas-confetti';
import { LevelTwoPassportModalComponent } from './level-two-passport.component';
import { LevelTwoTravelersMatchingModalComponent } from '../sentence-matching/nivel-2/level-two-travelers-matching.component';
import { LevelTwoWordSearchModalComponent } from '../word-search/nivel-2/level-two-word-search.component';
import { LevelTwoSpeakingModalComponent } from '../speaking/nivel-2/level-two-speaking.component';

type LevelTwoActivity = 'none' | 'passport' | 'travelers' | 'word_search' | 'speaking';

@Component({
  selector: 'app-level-two-sequence',
  standalone: true,
  imports: [
    LevelTwoPassportModalComponent,
    LevelTwoTravelersMatchingModalComponent,
    LevelTwoWordSearchModalComponent,
    LevelTwoSpeakingModalComponent,
  ],
  template: `
    <app-level-two-passport-modal
      [open]="open && activeActivity() === 'passport'"
      [skipDialoguePhases]="useSceneDialogues"
      (closed)="close()"
      (completedActivity)="handleCompleted('passport')">
    </app-level-two-passport-modal>

    <app-level-two-travelers-matching-modal
      [open]="open && activeActivity() === 'travelers'"
      [skipDialoguePhases]="useSceneDialogues"
      (closed)="close()"
      (completedActivity)="handleCompleted('travelers')">
    </app-level-two-travelers-matching-modal>

    <app-level-two-word-search-modal
      [open]="open && activeActivity() === 'word_search'"
      [skipDialoguePhases]="useSceneDialogues"
      (closed)="close()"
      (completedActivity)="handleCompleted('word_search')">
    </app-level-two-word-search-modal>

    <app-level-two-speaking-modal
      [open]="open && activeActivity() === 'speaking'"
      [skipDialoguePhases]="useSceneDialogues"
      (closed)="close()"
      (completedActivity)="handleCompleted('speaking')">
    </app-level-two-speaking-modal>
  `,
})
export class LevelTwoSequenceComponent implements OnChanges {
  private readonly questService = inject(QuestService);
  private readonly gameApi = inject(GameApiService);
  private readonly gameService = inject(GameService);

  @Input() open = false;
  @Input() startAt: LevelTwoActivityStart = 'passport';
  @Input() useSceneDialogues = false;
  @Output() closed = new EventEmitter<void>();

  readonly activeActivity = signal<LevelTwoActivity>('none');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['startAt']) {
      this.activeActivity.set(this.open ? this.startAt : 'none');
    }
  }

  handleCompleted(activity: LevelTwoActivityStart): void {
    if (this.useSceneDialogues) {
      this.activeActivity.set('none');
      this.questService.activeActivityModal.set('none');

      if (activity === 'speaking') {
        completeLevelTwoActivityDialogue(this.questService, this.gameApi, this.gameService, activity);
        return;
      }

      try {
        confetti({ particleCount: 85, spread: 65, origin: { y: 0.6 } });
      } catch {}

      const feedbackByActivity: Record<Exclude<LevelTwoActivityStart, 'speaking'>, {
        title: string;
        message: string;
        englishPhrase: string;
        tip: string;
      }> = {
        passport: {
          title: '¡BIEN HECHO! • Pasaporte encontrado',
          message: '¡Encontraste el pasaporte del turista en la recepción del hotel!',
          englishPhrase: 'Yes, that’s the one!',
          tip: 'Ahora acompaña al turista a conocer a los cinco viajeros del grupo.',
        },
        travelers: {
          title: '¡EXCELENTE TRABAJO! • Viajeros del grupo',
          message: '¡Relacionaste correctamente a los cinco viajeros con su país y nacionalidad!',
          englishPhrase: 'Leo (Brazil), Emma (Japan), Daniel (Peru), Sophie (Germany), Mateo (Mexico)',
          tip: 'Ahora descubre los pasatiempos favoritos del grupo en la sopa de letras.',
        },
        word_search: {
          title: '¡BIEN HECHO! • Sopa de Letras completada',
          message: '¡Encontraste todos los pasatiempos del grupo en la sopa de letras!',
          englishPhrase: 'We seem to have a lot in common with each other!',
          tip: 'Ahora usa lo que aprendiste para recomendar el itinerario en Speaking.',
        },
      };

      const info = feedbackByActivity[activity];
      this.gameService.showFeedback({
        ...info,
        isSuccess: true,
        primaryActionLabel: 'CONTINUAR ➔',
        onContinue: () =>
          completeLevelTwoActivityDialogue(this.questService, this.gameApi, this.gameService, activity),
      });
      return;
    }

    if (activity === 'passport') this.advanceTo('travelers');
    else if (activity === 'travelers') this.advanceTo('word_search');
    else if (activity === 'word_search') this.advanceTo('speaking');
    else this.finish();
  }

  advanceTo(activity: Exclude<LevelTwoActivity, 'none'>): void {
    this.questService.levelTwoStartActivity.set(activity);
    this.activeActivity.set(activity);
  }

  close(): void {
    this.questService.levelTwoCameraShot.set('general');
    this.activeActivity.set('none');
    this.closed.emit();
  }

  finish(): void {
    this.close();
    if (!this.gameApi.levelTwo() || typeof this.gameApi.finalizeLevelTwo !== 'function') {
      return;
    }
    this.gameApi.finalizeLevelTwo().subscribe({
      next: () => {
        this.gameService.showFeedback({
          title: '¡Recepción completada!',
          message: 'Organizaste el itinerario con el grupo. ¡Listos para iniciar la excursión!',
          isSuccess: true,
          primaryActionLabel: 'CONTINUAR',
        });
      },
      error: () => undefined,
    });
  }
}
