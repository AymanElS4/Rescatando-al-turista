import { Component, HostListener, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameApiService, AttemptSubmission } from '../../services/game-api.service';
import { WordSearchTarget } from '../../models/activities.models';
import {
  WORD_SEARCH_TARGETS,
  generateWordSearchPuzzle,
} from '../../data/activities.data';
import { EXTERIOR_ASSETS } from '../../utils/assets.constants';
import confetti from 'canvas-confetti';

type Coordinate = [number, number];

@Component({
  selector: 'app-word-search-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="lvl1-backdrop" *ngIf="activeModal() === 'word_search'">
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + bgUrl + ')'"></div>

      <div class="lvl1-shell ws-shell animate-float">
        <!-- Warm Orange Cartoon Banner Header -->
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">ACTIVIDAD 2 • CLIMA DE LIMA</span>
            <h3>Sopa de Letras</h3>
          </div>
          <button type="button" class="lvl1-close-btn" (click)="close()" title="Cerrar">✕</button>
        </div>

        <!-- Clean White/Ivory Centered Content -->
        <div class="lvl1-body">
          <div class="ws-layout">
            <!-- 9x9 Letter Grid -->
            <div class="grid-col">
              <div
                class="word-grid"
                (pointerdown)="onPointerDown($event)"
                (pointermove)="onPointerMove($event)">
                <ng-container *ngFor="let row of grid; let rIdx = index">
                  <button
                    *ngFor="let letter of row; let cIdx = index"
                    type="button"
                    class="grid-cell"
                    [attr.data-row]="rIdx"
                    [attr.data-col]="cIdx"
                    [class.found]="isCoordFound(rIdx, cIdx)"
                    [class.selected]="isCoordSelected(rIdx, cIdx)"
                    [class.error]="selectionIsIncorrect && isCoordSelected(rIdx, cIdx)">
                    {{ letter }}
                  </button>
                </ng-container>
              </div>

              <div class="selection-bar">
                <div class="selection-display">
                  <span *ngIf="selectedCoords.length > 0" class="selection-word">
                    Selección: <strong>{{ currentFormedWord }}</strong>
                  </span>
                  <span *ngIf="selectedCoords.length === 0" class="placeholder">
                    Desliza en línea recta sobre las letras
                  </span>
                </div>
                <button
                  type="button"
                  class="clear-pill-btn"
                  [disabled]="selectedCoords.length === 0"
                  (click)="clearSelection()"
                  title="Limpiar selección">
                  ↺
                </button>
              </div>
            </div>

            <!-- Target Words Checklist -->
            <div class="targets-col">
              <div class="targets-header">
                <span class="targets-title">Palabras a encontrar</span>
                <span class="progress-chip">{{ foundWords.length }} / {{ targets.length }}</span>
              </div>

              <div class="targets-grid">
                <div
                  *ngFor="let target of targets"
                  class="target-card"
                  [class.completed]="isWordFound(target.word)">
                  <div class="target-icon-wrap">{{ target.icon }}</div>
                  <div class="target-text">
                    <span class="word-en" [class.crossed]="isWordFound(target.word)">{{ target.word }}</span>
                    <span class="word-es">{{ target.translation }}</span>
                  </div>
                  <button
                    type="button"
                    class="audio-pill-btn"
                    (click)="speak(target.word)"
                    title="Escuchar pronunciación">
                    🔊
                  </button>
                </div>
              </div>

              <div class="tip-pill">
                {{ selectionErrorTip || '💡 Desliza sobre las palabras ocultas de la cuadrícula.' }}
              </div>
              <p *ngIf="submissionError" class="tip-pill" role="alert">{{ submissionError }}</p>
              <button
                *ngIf="foundWords.length === targets.length && submissionError"
                type="button"
                class="clear-pill-btn"
                [disabled]="isSubmitting"
                (click)="submitCompletedPuzzle()">
                {{ isSubmitting ? 'Guardando…' : 'Reintentar guardado' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .ws-shell {
      max-width: 670px;
    }

    .banner-title-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .ws-layout {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 16px;
      align-items: center;
    }

    .grid-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .word-grid {
      width: 100%;
      max-width: 332px;
      display: grid;
      grid-template-columns: repeat(9, 1fr);
      gap: 4px;
      background: #fef3c7;
      padding: 8px;
      border-radius: 20px;
      border: 3.5px solid #f5dfc0;
      box-shadow: inset 0 2px 5px rgba(180, 83, 9, 0.12), 0 4px 12px rgba(15, 23, 42, 0.08);
      touch-action: none;
      user-select: none;
    }

    .grid-cell {
      aspect-ratio: 1;
      border-radius: 8px;
      background: #ffffff;
      color: #1e293b;
      border: 1.5px solid #e2e8f0;
      border-bottom: 3px solid #cbd5e1;
      font-family: 'Outfit', system-ui, sans-serif;
      font-weight: 900;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.08s ease, background-color 0.12s ease, border-color 0.12s ease;
      padding: 0;

      &.found {
        background: linear-gradient(180deg, #dcfce7 0%, #bbf7d0 100%);
        color: #14532d;
        border-color: #22c55e;
        border-bottom-color: #15803d;
      }

      &.selected {
        background: linear-gradient(180deg, #fef08a 0%, #fbbf24 100%);
        color: #78350f;
        border-color: #f59e0b;
        border-bottom-color: #d97706;
        transform: scale(1.07);
      }

      &.error {
        background: linear-gradient(180deg, #fee2e2 0%, #fca5a5 100%);
        color: #991b1b;
        border-color: #ef4444;
        border-bottom-color: #b91c1c;
      }
    }

    .selection-bar {
      width: 100%;
      max-width: 332px;
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .selection-display {
      flex: 1;
      background: #ffffff;
      border: 2.5px solid #f5dfc0;
      border-radius: 14px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
      min-height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;

      .selection-word strong {
        color: #ea580c;
        font-weight: 900;
        letter-spacing: 0.05em;
      }

      .placeholder {
        color: #94a3b8;
        font-size: 11px;
      }
    }

    .clear-pill-btn {
      width: 36px;
      height: 34px;
      border-radius: 12px;
      border: 2.5px solid #f5dfc0;
      background: #fff7ed;
      color: #c2410c;
      font-size: 15px;
      font-weight: 900;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;

      &:disabled {
        opacity: 0.45;
        cursor: default;
      }
    }

    .targets-col {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .targets-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .targets-title {
      font-size: 12px;
      font-weight: 900;
      color: #9a3412;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .progress-chip {
      background: linear-gradient(180deg, #fbbf24 0%, #f97316 100%);
      color: #ffffff;
      border: 2px solid #f5dfc0;
      border-radius: 999px;
      padding: 2px 10px;
      font-size: 11px;
      font-weight: 900;
    }

    .targets-grid {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .target-card {
      padding: 8px 10px;
      border-radius: 16px;
      background: #ffffff;
      border: 2.5px solid #f5dfc0;
      border-bottom: 4px solid #e7cba3;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: all 0.15s ease;

      &.completed {
        background: #ecfdf5;
        border-color: #22c55e;
        border-bottom-color: #16a34a;
      }
    }

    .target-icon-wrap {
      width: 36px;
      height: 36px;
      border-radius: 12px;
      background: #fff7ed;
      border: 2px solid #fed7aa;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      flex-shrink: 0;
    }

    .target-card.completed .target-icon-wrap {
      background: #dcfce7;
      border-color: #86efac;
    }

    .target-text {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;

      .word-en {
        font-size: 13px;
        font-weight: 900;
        color: #1e293b;
        letter-spacing: 0.03em;

        &.crossed {
          text-decoration: line-through;
          color: #15803d;
        }
      }

      .word-es {
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
      }
    }

    .audio-pill-btn {
      width: 32px;
      height: 32px;
      border-radius: 10px;
      border: 2px solid #bae6fd;
      background: #e0f2fe;
      color: #0284c7;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: transform 0.12s ease;

      &:hover {
        transform: scale(1.08);
      }
    }

    .tip-pill {
      background: #fff7ed;
      border: 2px solid #fed7aa;
      border-radius: 14px;
      padding: 7px 10px;
      font-size: 11px;
      font-weight: 700;
      color: #9a3412;
      line-height: 1.35;
      text-align: center;
    }

    @media (max-width: 768px) {
      .ws-layout {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      .word-grid {
        max-width: 292px;
      }

      .selection-bar {
        max-width: 292px;
      }

      .targets-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 6px;
      }

      .target-card {
        padding: 6px 8px;
        gap: 7px;
      }

      .target-icon-wrap {
        width: 30px;
        height: 30px;
        font-size: 15px;
      }

      .target-text .word-en {
        font-size: 11.5px;
      }

      .target-text .word-es {
        font-size: 9.5px;
      }
    }

    :host-context(.adventure-page--phone-frame) {
      .ws-layout {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      .word-grid {
        max-width: 292px;
      }

      .selection-bar {
        max-width: 292px;
      }

      .targets-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 6px;
      }

      .target-card {
        padding: 6px 8px;
        gap: 7px;
      }

      .target-icon-wrap {
        width: 30px;
        height: 30px;
        font-size: 15px;
      }

      .target-text .word-en {
        font-size: 11.5px;
      }

      .target-text .word-es {
        font-size: 9.5px;
      }
    }
  `]
})
export class WordSearchModalComponent {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);
  private gameApi = inject(GameApiService);

  public activeModal = this.questService.activeActivityModal;
  public bgUrl = EXTERIOR_ASSETS.taxiBg;

  public grid: string[][] = [];
  public wordCoordinates: Record<string, Coordinate[]> = {};

  public foundWords: string[] = [];
  public selectedCoords: Coordinate[] = [];
  public selectionIsIncorrect: boolean = false;
  public selectionErrorTip: string = '';
  private pointerDown: boolean = false;
  private startCoord: Coordinate | null = null;
  private wrongAttempts: number = 0;
  public foundCoordinates: Record<string, NonNullable<AttemptSubmission['palabras_encontradas']>[number]> = {};
  public submissionError = '';
  public isSubmitting = false;
  private completedWhenSubmissionStarted = false;
  private firstCompletionWhenSubmissionStarted = false;

  get targets(): WordSearchTarget[] {
    const words = this.gameApi.exerciseByType('SOPA_DE_LETRAS')?.sopa_letras?.palabras;
    if (!words?.length) {
      return WORD_SEARCH_TARGETS;
    }
    return words.map((word) => {
      const local = WORD_SEARCH_TARGETS.find((target) => target.word === word.palabra.toUpperCase());
      return {
        id: word.palabra_id,
        word: word.palabra.toUpperCase(),
        translation: word.traduccion || local?.translation || word.palabra,
        icon: local?.icon ?? '🔎',
        description: word.pista || local?.description || '',
        found: false,
      };
    });
  }

  constructor() {
    this.resetPuzzle();

    effect(() => {
      if (this.activeModal() === 'word_search') {
        this.resetPuzzle();
      } else {
        this.speech.cancel(this);
      }
    });
  }

  private resetPuzzle(): void {
    const exercise = this.gameApi.exerciseByType('SOPA_DE_LETRAS');
    const configuredGrid = exercise?.sopa_letras?.matriz;
    const rows = exercise?.sopa_letras?.filas || configuredGrid?.length || 9;
    const cols = exercise?.sopa_letras?.columnas || configuredGrid?.[0]?.length || 9;
    const generated = generateWordSearchPuzzle(this.targets, rows, cols, configuredGrid);
    this.grid = generated.grid;
    this.wordCoordinates = generated.coordinates;
    this.foundWords = [];
    this.foundCoordinates = {};
    this.wrongAttempts = 0;
    this.submissionError = '';
    this.selectionErrorTip = '';
    this.isSubmitting = false;
    this.clearSelection();
  }

  get currentFormedWord(): string {
    return this.selectedCoords.map(([r, c]) => this.grid[r]?.[c] ?? '').join('');
  }

  public isCoordSelected(r: number, c: number): boolean {
    return this.selectedCoords.some(([row, col]) => row === r && col === c);
  }

  public isCoordFound(r: number, c: number): boolean {
    return this.foundWords.some((word) => {
      const answer = this.foundCoordinates[word];
      if (answer) {
        return this.calculateLine(
          [answer.fila_inicio, answer.columna_inicio],
          [answer.fila_fin, answer.columna_fin],
        )?.some(([row, column]) => row === r && column === c) ?? false;
      }
      return this.wordCoordinates[word]?.some(([row, column]) => row === r && column === c) ?? false;
    });
  }

  public isWordFound(word: string): boolean {
    return this.foundWords.includes(word);
  }

  public onPointerDown(event: PointerEvent): void {
    if (this.isSubmitting) return;
    const target = (event.target as HTMLElement).closest('[data-row]');
    if (!target) return;
    const r = Number(target.getAttribute('data-row'));
    const c = Number(target.getAttribute('data-col'));
    this.pointerDown = true;
    this.startCoord = [r, c];
    this.selectedCoords = [[r, c]];
    this.selectionIsIncorrect = false;
  }

  public onPointerMove(event: PointerEvent): void {
    if (!this.pointerDown || !this.startCoord) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const target = element?.closest('[data-row]');
    if (!target) return;
    const r = Number(target.getAttribute('data-row'));
    const c = Number(target.getAttribute('data-col'));

    const line = this.calculateLine(this.startCoord, [r, c]);
    if (line) {
      this.selectedCoords = line;
    }
  }

  @HostListener('window:pointerup', ['$event'])
  public onPointerUp(_event: PointerEvent): void {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    this.validateSelection();
  }

  private calculateLine(start: Coordinate, end: Coordinate): Coordinate[] | null {
    const dr = end[0] - start[0];
    const dc = end[1] - start[1];
    const absR = Math.abs(dr);
    const absC = Math.abs(dc);

    if (dr !== 0 && dc !== 0 && absR !== absC) return null;

    const steps = Math.max(absR, absC);
    const stepR = Math.sign(dr);
    const stepC = Math.sign(dc);

    return Array.from({ length: steps + 1 }, (_, i) => [
      start[0] + stepR * i,
      start[1] + stepC * i
    ]);
  }

  private validateSelection(): void {
    const formed = this.currentFormedWord;
    const reversed = formed.split('').reverse().join('');

    const matched = this.targets.find(t =>
      !this.foundWords.includes(t.word) && (t.word === formed || t.word === reversed)
    );

    if (matched) {
      this.foundWords.push(matched.word);
      const [startRow, startColumn] = this.selectedCoords[0];
      const [endRow, endColumn] = this.selectedCoords[this.selectedCoords.length - 1];
      this.foundCoordinates[matched.word] = {
        palabra_id: matched.id,
        fila_inicio: startRow,
        columna_inicio: startColumn,
        fila_fin: endRow,
        columna_fin: endColumn,
      };
      this.audio.playSuccess();
      this.speech.speakWithOwner(this, matched.word.toLowerCase());
      this.selectedCoords = [];
      this.selectionErrorTip = '';

      if (this.foundWords.length === this.targets.length) {
        this.onAllWordsFound();
      }
    } else if (this.selectedCoords.length > 1) {
      this.wrongAttempts++;
      this.audio.playError();
      this.selectionIsIncorrect = true;
      this.selectionErrorTip = '⚠️ Esa selección no coincide. Consejo: busca las palabras del clima en línea recta horizontal o vertical.';
      setTimeout(() => this.clearSelection(), 650);
    } else {
      this.clearSelection();
    }
  }

  private onAllWordsFound(): void {
    this.completedWhenSubmissionStarted = this.questService.quest().status === 'completed';
    this.firstCompletionWhenSubmissionStarted = !this.questService.quest().steps[2]?.isCompleted;
    this.submitCompletedPuzzle();
  }

  public submitCompletedPuzzle(): void {
    const prerequisite = this.gameApi.getIncompletePrerequisite('SOPA_DE_LETRAS');
    if (prerequisite) {
      this.submissionError = `Completa primero el ejercicio: ${prerequisite.enunciado}`;
      return;
    }

    const exercise = this.gameApi.exerciseByType('SOPA_DE_LETRAS');
    if (!exercise?.sopa_letras) {
      this.submissionError = 'El backend no tiene configurada la sopa de letras para este nivel.';
      return;
    }
    const answers = this.targets.map((target) => this.foundCoordinates[target.word]).filter(Boolean);
    if (answers.length !== this.targets.length) {
      this.submissionError = 'Faltan coordenadas de palabras encontradas. Resuelve la sopa otra vez.';
      return;
    }

    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      palabras_encontradas: answers,
      matriz: this.grid,
    }).subscribe({
      next: (attempt) => {
        this.isSubmitting = false;
        if (!attempt.completado) {
          this.submissionError = attempt.retroalimentaciones[0]?.mensaje_es ??
            'El backend no pudo validar las palabras. Revisa la sopa e inténtalo otra vez.';
          return;
        }

        try {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        } catch {}

        const attempts = 1 + this.wrongAttempts;
        if (this.firstCompletionWhenSubmissionStarted) {
          this.playerService.addXp(120);
          this.playerService.unlockBadge({
            id: 'word_sleuth',
            title: 'Pronosticador del Clima',
            description: 'Identificaste el clima soleado de Lima en la sopa de letras.',
            icon: '☀️'
          });
        }
        const grade = this.gameService.calculateGradeFromAttempts(attempts);
        const wasLevelCompleted = this.completedWhenSubmissionStarted;
        this.gameService.showFeedback({
          title: `¡BIEN HECHO! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
          message: wasLevelCompleted
            ? `¡Excelente! Completaste la sopa de letras del clima en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}.`
            : '¡Terminaste la sopa de letras! ¿Quieres continuar con la actividad de unir con líneas?',
          englishPhrase: 'Sunny! It seems I’ll be needing sunscreen for today!',
          isSuccess: true,
          tipLabel: wasLevelCompleted ? 'Estado:' : 'Siguiente actividad:',
          tip: wasLevelCompleted
            ? 'Actividad rejugada. Tu nota fue actualizada en la Bitácora.'
            : 'Conoce a la familia del turista y relaciona a cada familiar con su ocupación y lugar de trabajo.',
          primaryActionLabel: wasLevelCompleted ? 'CONTINUAR ➔' : 'IR AL EJERCICIO 3 ➔',
          secondaryActionLabel: 'SALIR DE LA ACTIVIDAD',
          onContinue: () => {
            this.resetPuzzle();
            this.questService.activeActivityModal.set('none');
            if (!wasLevelCompleted) {
              this.questService.openDialogue('john', 'act3_done');
            }
          },
          onSecondaryAction: () => {
            this.resetPuzzle();
            this.questService.activeActivityModal.set('none');
          },
        });
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  public clearSelection(): void {
    this.selectedCoords = [];
    this.selectionIsIncorrect = false;
  }

  public speak(word: string): void {
    this.speech.speakWithOwner(this, word);
  }

  public close(): void {
    this.questService.activeActivityModal.set('none');
  }
}
