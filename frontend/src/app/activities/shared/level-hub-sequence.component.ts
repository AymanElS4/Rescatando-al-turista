import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { GameService } from '../../services/game.service';
import { LevelHubActivity, LevelHubLevel, QuestService } from '../../services/quest.service';
import { showHubSuccessFeedback, completeHubActivityDialogue } from '../../features/game/dialogues/level-hub-flow';
import { LEVEL_HUB_CONFIG } from './level-hub.config';
import confetti from 'canvas-confetti';
import { LevelThreeMatchingModalComponent } from '../sentence-matching/nivel-3/level-three-matching.component';
import { LevelFourMatchingModalComponent } from '../sentence-matching/nivel-4/level-four-matching.component';
import { LevelFiveMatchingModalComponent } from '../sentence-matching/nivel-5/level-five-matching.component';
import { LevelSixMatchingModalComponent } from '../sentence-matching/nivel-6/level-six-matching.component';
import { LevelThreeWordSearchModalComponent } from '../word-search/nivel-3/level-three-word-search';
import { LevelFourWordSearchModalComponent } from '../word-search/nivel-4/level-four-word-search';
import { LevelFiveWordSearchModalComponent } from '../word-search/nivel-5/level-five-word-search';
import { LevelSixWordSearchModalComponent } from '../word-search/nivel-6/level-six-word-search';
import { LevelThreeSpeakingModalComponent } from '../speaking/nivel-3/level-three-speaking.component';
import { LevelFourSpeakingModalComponent } from '../speaking/nivel-4/level-four-speaking.component';
import { LevelFiveSpeakingModalComponent } from '../speaking/nivel-5/level-five-speaking.component';
import { LevelSixSpeakingModalComponent } from '../speaking/nivel-6/level-six-speaking.component';

type ModalActivity = Exclude<LevelHubActivity, 'search'>;

/**
 * Secuencia de actividades con modal (unir, sopa de letras y speaking) de los niveles 3 a 6.
 * Equivale a `LevelTwoSequenceComponent`: abre el modal del nivel/actividad indicados y, al
 * completarlo, delega en el flujo compartido (`level-hub-flow`) que muestra la retroalimentación
 * y encadena los diálogos del guion con la siguiente actividad.
 */
@Component({
  selector: 'app-level-hub-sequence',
  standalone: true,
  imports: [
    CommonModule,
    LevelThreeMatchingModalComponent, LevelFourMatchingModalComponent,
    LevelFiveMatchingModalComponent, LevelSixMatchingModalComponent,
    LevelThreeWordSearchModalComponent, LevelFourWordSearchModalComponent,
    LevelFiveWordSearchModalComponent, LevelSixWordSearchModalComponent,
    LevelThreeSpeakingModalComponent, LevelFourSpeakingModalComponent,
    LevelFiveSpeakingModalComponent, LevelSixSpeakingModalComponent,
  ],
  template: `
    <ng-container *ngIf="open">
      <ng-container [ngSwitch]="level">
        <ng-container *ngSwitchCase="3">
          <app-level-three-matching-modal [open]="active === 'matching'" (closed)="close()" (completedActivity)="done('matching')" />
          <app-level-three-word-search-modal [open]="active === 'word_search'" (closed)="close()" (completedActivity)="done('word_search')" />
          <app-level-three-speaking-modal [open]="active === 'speaking'" (closed)="close()" (completedActivity)="done('speaking')" />
        </ng-container>
        <ng-container *ngSwitchCase="4">
          <app-level-four-matching-modal [open]="active === 'matching'" (closed)="close()" (completedActivity)="done('matching')" />
          <app-level-four-word-search-modal [open]="active === 'word_search'" (closed)="close()" (completedActivity)="done('word_search')" />
          <app-level-four-speaking-modal [open]="active === 'speaking'" (closed)="close()" (completedActivity)="done('speaking')" />
        </ng-container>
        <ng-container *ngSwitchCase="5">
          <app-level-five-matching-modal [open]="active === 'matching'" (closed)="close()" (completedActivity)="done('matching')" />
          <app-level-five-word-search-modal [open]="active === 'word_search'" (closed)="close()" (completedActivity)="done('word_search')" />
          <app-level-five-speaking-modal [open]="active === 'speaking'" (closed)="close()" (completedActivity)="done('speaking')" />
        </ng-container>
        <ng-container *ngSwitchCase="6">
          <app-level-six-matching-modal [open]="active === 'matching'" (closed)="close()" (completedActivity)="done('matching')" />
          <app-level-six-word-search-modal [open]="active === 'word_search'" (closed)="close()" (completedActivity)="done('word_search')" />
          <app-level-six-speaking-modal [open]="active === 'speaking'" (closed)="close()" (completedActivity)="done('speaking')" />
        </ng-container>
      </ng-container>
    </ng-container>
  `,
})
export class LevelHubSequenceComponent implements OnChanges {
  private readonly quest = inject(QuestService);
  private readonly gameService = inject(GameService);

  @Input() open = false;
  @Input() level: LevelHubLevel = 3;
  @Input() startAt: LevelHubActivity = 'matching';
  @Output() closed = new EventEmitter<void>();

  active: ModalActivity | 'none' = 'none';

  ngOnChanges(_changes: SimpleChanges): void {
    this.active = this.open && this.startAt !== 'search' ? this.startAt : 'none';
  }

  done(activity: ModalActivity): void {
    const script = LEVEL_HUB_CONFIG[this.level].script;
    this.active = 'none';
    this.quest.activeActivityModal.set('none');
    if (activity === 'speaking') {
      completeHubActivityDialogue(this.quest, script, activity);
      return;
    }
    showHubSuccessFeedback(this.quest, this.gameService, script, activity, () =>
      confetti({ particleCount: 85, spread: 65, origin: { y: 0.6 } }),
    );
  }

  close(): void {
    this.quest.levelTwoCameraShot.set('general');
    this.active = 'none';
    this.closed.emit();
  }
}
