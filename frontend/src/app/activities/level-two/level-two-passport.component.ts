import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { LevelTwoDialogueLine, levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { normalizeLogicalPoint } from '../../utils/coordinate.utils';

interface CounterPassportItem {
  id: 'blue' | 'yellow' | 'red';
  label: string;
  imageUrl: string;
  logicalX: number;
  logicalY: number;
}

const RECEPTION_LOGICAL_WIDTH = 600;
const RECEPTION_LOGICAL_HEIGHT = 300;

const COUNTER_PASSPORTS: readonly CounterPassportItem[] = [
  {
    id: 'blue',
    label: 'Pasaporte azul',
    imageUrl: LEVEL_TWO_ASSETS.passports.blue,
    logicalX: 180,
    logicalY: 150,
  },
  {
    id: 'yellow',
    label: 'Pasaporte amarillo',
    imageUrl: LEVEL_TWO_ASSETS.passports.yellow,
    logicalX: 300,
    logicalY: 150,
  },
  {
    id: 'red',
    label: 'Pasaporte rojo',
    imageUrl: LEVEL_TWO_ASSETS.passports.red,
    logicalX: 420,
    logicalY: 150,
  },
];

@Component({
  selector: 'app-level-two-passport-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  template: `
    <div
      class="lvl1-backdrop"
      *ngIf="open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="l2-passport-title">
      <div class="lvl1-shell l2-shell">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">NIVEL 2 • ACTIVIDAD 1 • RECEPCIÓN</span>
            <h3 id="l2-passport-title">Encontrar el Pasaporte</h3>
          </div>
          <button
            type="button"
            class="lvl1-close-btn"
            (click)="close()"
            aria-label="Cerrar actividad">
            ✕
          </button>
        </div>

        <div class="lvl1-body l2-body">
          <app-level-two-dialogue-panel
            *ngIf="phase() === 'intro'"
            [lines]="introLines()"
            finishLabel="Buscar pasaporte ▶"
            (completed)="phase.set('search')">
          </app-level-two-dialogue-panel>

          <ng-container *ngIf="phase() === 'search'">
            <p class="l2-prompt" *ngIf="exercise() as ex">{{ ex.instruccion || ex.enunciado }}</p>
            <p class="l2-empty" *ngIf="!exercise()?.busqueda_objetos?.objetos?.length">
              No se encontró la actividad de búsqueda de pasaporte en el Nivel 2 del backend.
            </p>

            <div
              class="reception-counter"
              *ngIf="exercise()?.busqueda_objetos?.objetos?.[0] as target"
              role="group"
              aria-label="Mostrador de recepción con tres pasaportes"
              [style.background-image]="'url(' + receptionBackground + ')'">
              <button
                *ngFor="let item of passports"
                type="button"
                class="passport-spot"
                [style.left.%]="(item.logicalX / logicalWidth) * 100"
                [style.top.%]="(item.logicalY / logicalHeight) * 100"
                [class.selected]="selectedPassportId() === item.id"
                [disabled]="isSubmitting()"
                [attr.aria-label]="item.label"
                (click)="inspectPassport(exercise()!, target.objeto_id, item)">
                <img class="passport-image" [src]="item.imageUrl" [alt]="item.label">
              </button>
            </div>

            <div class="l2-feedback l2-feedback-error" *ngIf="feedbackMessage()" role="alert">
              {{ feedbackMessage() }}
            </div>
          </ng-container>

          <ng-container *ngIf="phase() === 'completed'">
            <app-level-two-dialogue-panel
              [lines]="dialogues.completed"
              finishLabel="Finalizar actividad ✔"
              [allowSkip]="false"
              (completed)="finishActivity()">
            </app-level-two-dialogue-panel>
          </ng-container>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .l2-shell {
      max-width: 620px;
    }

    .banner-title-group {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .l2-body {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .l2-prompt {
      margin: 0;
      font-size: 14px;
      font-weight: 800;
      color: #334155;
      text-align: center;
    }

    .l2-empty {
      margin: 0;
      padding: 12px;
      border-radius: 14px;
      background: #fef2f2;
      color: #991b1b;
      font-weight: 700;
      text-align: center;
    }

    .reception-counter {
      position: relative;
      width: 100%;
      aspect-ratio: 1366 / 768;
      border-radius: 14px;
      border: 3px solid #d6b68a;
      background-color: #fef3c7;
      background-size: 100% 100%;
      background-position: center;
      background-repeat: no-repeat;
      overflow: hidden;
      box-shadow: inset 0 4px 12px rgba(120, 53, 15, 0.12);
    }

    .passport-spot {
      position: absolute;
      transform: translate(-50%, -50%);
      width: 8%;
      min-width: 34px;
      max-width: 62px;
      aspect-ratio: 400 / 517;
      padding: 0;
      border: 2px solid rgba(255, 255, 255, 0.8);
      border-radius: 5px;
      background: transparent;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.45);
      cursor: pointer;
      transition: transform 0.12s ease, border-color 0.12s ease;
    }

    .passport-spot:hover:not(:disabled) {
      transform: translate(-50%, -54%) scale(1.08);
      border-color: #f59e0b;
    }

    .passport-spot:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    .passport-spot.selected {
      border-color: #f97316;
    }

    .passport-image {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: inherit;
    }

    .l2-feedback {
      border-radius: 14px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 800;
      text-align: center;
    }

    .l2-feedback-error {
      background: #fee2e2;
      color: #991b1b;
      border: 2px solid #fca5a5;
    }

  `],
})
export class LevelTwoPassportModalComponent implements OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly audio = inject(AudioSynthesisService);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly dialogues = levelTwoDialogues.receptionPassportActivity;
  private cachedIntroColor = '';
  private cachedIntroLines: readonly LevelTwoDialogueLine[] = [];
  readonly passports = COUNTER_PASSPORTS;
  readonly receptionBackground = LEVEL_TWO_ASSETS.backgrounds.reception;
  readonly logicalWidth = RECEPTION_LOGICAL_WIDTH;
  readonly logicalHeight = RECEPTION_LOGICAL_HEIGHT;
  readonly phase = signal<'intro' | 'search' | 'completed'>('intro');
  readonly selectedPassportId = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly feedbackMessage = signal('');
  private wrongAttempts = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.phase.set('intro');
      this.selectedPassportId.set(null);
      this.isSubmitting.set(false);
      this.feedbackMessage.set('');
      this.wrongAttempts = 0;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.close();
    }
  }

  exercise(): BackendExercise | null {
    return this.gameApi.levelTwoExerciseByType('BUSCAR_OBJETOS', 1);
  }

  introLines() {
    const color = this.exercise()?.enunciado.match(/\b(blue|yellow|red)\b/i)?.[0] ?? 'passport';
    if (color === this.cachedIntroColor) {
      return this.cachedIntroLines;
    }
    this.cachedIntroColor = color;
    this.cachedIntroLines = this.dialogues.intro.map((line) => ({
      ...line,
      text: line.text.replace('[color]', color),
    }));
    return this.cachedIntroLines;
  }

  inspectPassport(
    exercise: BackendExercise,
    objetoId: string,
    item: CounterPassportItem,
  ): void {
    if (this.isSubmitting()) return;
    this.selectedPassportId.set(item.id);
    this.isSubmitting.set(true);
    this.feedbackMessage.set('');

    const point = normalizeLogicalPoint(
      item.logicalX,
      item.logicalY,
      this.logicalWidth,
      this.logicalHeight,
    );

    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      objetos_encontrados: [{
        objeto_id: objetoId,
        x: point.x,
        y: point.y,
      }],
    }).subscribe({
      next: (attempt) => {
        this.isSubmitting.set(false);
        if (attempt.completado) {
          this.audio.playSuccess();
          this.phase.set('completed');
          return;
        }
        this.audio.playError();
        const scriptMsg = this.dialogues.incorrectResponses[
          this.wrongAttempts % this.dialogues.incorrectResponses.length
        ];
        this.wrongAttempts++;
        this.feedbackMessage.set(scriptMsg);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.audio.playError();
        this.feedbackMessage.set(this.gameApi.getErrorMessage(error));
      },
    });
  }

  close(): void {
    this.closed.emit();
  }

  finishActivity(): void {
    this.completedActivity.emit();
  }
}
