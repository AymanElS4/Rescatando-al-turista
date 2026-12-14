import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameService } from '../../services/game.service';
import { LevelTwoDialogueLine, levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { resolvePassportColor } from '../../features/game/dialogues/level-two-flow';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { normalizeLogicalPoint } from '../../utils/coordinate.utils';

interface CounterPassportItem {
  id: 'blue' | 'yellow' | 'red';
  label: string;
  imageUrl: string;
  logicalX: number;
  logicalY: number;
  displayLeftPct: number;
  displayTopPct: number;
  keywords: readonly string[];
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
    displayLeftPct: 35,
    displayTopPct: 44,
    keywords: ['azul', 'blue'],
  },
  {
    id: 'yellow',
    label: 'Pasaporte amarillo',
    imageUrl: LEVEL_TWO_ASSETS.passports.yellow,
    logicalX: 300,
    logicalY: 150,
    displayLeftPct: 50,
    displayTopPct: 44,
    keywords: ['amarillo', 'yellow'],
  },
  {
    id: 'red',
    label: 'Pasaporte rojo',
    imageUrl: LEVEL_TWO_ASSETS.passports.red,
    logicalX: 420,
    logicalY: 150,
    displayLeftPct: 65,
    displayTopPct: 44,
    keywords: ['rojo', 'red'],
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
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + receptionBackground + ')'"></div>

      <div class="lvl1-shell l2-shell animate-float">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">ACTIVIDAD 1 • RECEPCIÓN DEL HOTEL</span>
            <h3 id="l2-passport-title">Búsqueda del Pasaporte</h3>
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
            <p class="l2-empty" *ngIf="!hasPassportExercise()">
              No se encontró la actividad de búsqueda de pasaporte en el Nivel 2 del backend.
            </p>

            <div
              class="reception-counter"
              *ngIf="hasPassportExercise() && exercise() as ex"
              role="group"
              aria-label="Mostrador de recepción con tres pasaportes"
              [style.background-image]="'url(' + receptionBackground + ')'">
              <button
                *ngFor="let item of passports"
                type="button"
                class="passport-spot"
                [style.left.%]="item.displayLeftPct"
                [style.top.%]="item.displayTopPct"
                [class.selected]="selectedPassportId() === item.id"
                [disabled]="isSubmitting()"
                [attr.aria-label]="item.label"
                (click)="inspectPassport(ex, targetObjectId(ex), item)">
                <img class="passport-image" [src]="item.imageUrl" [alt]="item.label">
              </button>
            </div>

            <div class="l2-feedback l2-feedback-error" *ngIf="feedbackMessage()" role="alert">
              <div>{{ feedbackMessage() }}</div>
              <small class="l2-tip" *ngIf="tipMessage()">💡 {{ tipMessage() }}</small>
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
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .l2-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .l2-prompt {
      margin: 0;
      padding: 8px 12px;
      border-radius: 14px;
      background: #fff7ed;
      border: 2px solid #fed7aa;
      font-size: 13px;
      font-weight: 800;
      color: #9a3412;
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
      width: 9%;
      min-width: 36px;
      max-width: 64px;
      aspect-ratio: 79 / 111;
      padding: 0;
      border: 2px solid rgba(255, 255, 255, 0.88);
      border-radius: 5px;
      background: transparent;
      box-shadow: 0 3px 8px rgba(15, 23, 42, 0.45);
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
      object-fit: contain;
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

    .l2-tip {
      display: block;
      margin-top: 6px;
      color: #9a3412;
      font-size: 12px;
      font-weight: 700;
    }

  `],
})
export class LevelTwoPassportModalComponent implements OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly audio = inject(AudioSynthesisService);
  private readonly gameService = inject(GameService);

  @Input() open = false;
  @Input() skipDialoguePhases = false;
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
  readonly tipMessage = signal('');
  private wrongAttempts = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.phase.set(this.skipDialoguePhases ? 'search' : 'intro');
      this.selectedPassportId.set(null);
      this.isSubmitting.set(false);
      this.feedbackMessage.set('');
      this.tipMessage.set('');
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
    return (
      this.gameApi.levelTwoExerciseByType('BUSCAR_OBJETOS', 1) ??
      this.gameApi.levelTwoExerciseByType('SELECCION', 1)
    );
  }

  hasPassportExercise(): boolean {
    const ex = this.exercise();
    if (!ex) return false;
    return Boolean(
      ex.busqueda_objetos?.objetos?.length ||
      (ex.tipo === 'SELECCION' && ex.opciones?.length),
    );
  }

  targetObjectId(ex: BackendExercise): string {
    return ex.busqueda_objetos?.objetos?.[0]?.objeto_id ?? '';
  }

  introLines() {
    const ex = this.exercise();
    const color = ex ? resolvePassportColor(ex) : 'passport';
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

  private resolveMatchingOptionId(ex: BackendExercise, item: CounterPassportItem): string | null {
    const options = ex.opciones ?? [];
    const byKeyword = options.find((opt) =>
      item.keywords.some((kw) => opt.texto.toLowerCase().includes(kw)),
    );
    if (byKeyword) return byKeyword.opcion_id;
    const index = this.passports.findIndex((p) => p.id === item.id);
    return options[index]?.opcion_id ?? null;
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

    let attempt$;
    if (exercise.tipo === 'SELECCION' && !objetoId) {
      const optionId = this.resolveMatchingOptionId(exercise, item);
      if (!optionId) {
        this.isSubmitting.set(false);
        this.feedbackMessage.set('No se encontró la opción correspondiente en el backend.');
        return;
      }
      attempt$ = this.gameApi.submitAttempt({
        ejercicio: exercise.ejercicio_id,
        opcion_seleccionada: optionId,
      });
    } else {
      const point = normalizeLogicalPoint(
        item.logicalX,
        item.logicalY,
        this.logicalWidth,
        this.logicalHeight,
      );
      attempt$ = this.gameApi.submitAttempt({
        ejercicio: exercise.ejercicio_id,
        objetos_encontrados: [{
          objeto_id: objetoId,
          x: point.x,
          y: point.y,
        }],
      });
    }

    attempt$.subscribe({
      next: (attempt) => {
        this.isSubmitting.set(false);
        if (attempt.completado) {
          this.audio.playSuccess();
          if (this.skipDialoguePhases) {
            this.completedActivity.emit();
          } else {
            this.phase.set('completed');
          }
          return;
        }
        this.audio.playError();
        const scriptMsg = this.dialogues.incorrectResponses[
          this.wrongAttempts % this.dialogues.incorrectResponses.length
        ];
        const color = resolvePassportColor(exercise);
        const colorEs = color === 'yellow' ? 'amarillo' : color === 'red' ? 'rojo' : 'azul';
        const tip = `El turista mencionó que su pasaporte es el de color ${colorEs}.`;
        this.wrongAttempts++;
        this.feedbackMessage.set(scriptMsg);
        this.tipMessage.set(`Consejo: ${tip}`);
        this.gameService.showFeedback({
          title: '¡Ese no es su pasaporte!',
          message: scriptMsg,
          tip,
          isSuccess: false,
          primaryActionLabel: 'VOLVER A INTENTAR ↺',
          onRetry: () => undefined,
        });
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
