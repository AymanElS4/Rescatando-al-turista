import { Component, EventEmitter, HostListener, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttemptSubmission, BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { SpeechService } from '../../services/speech.service';
import { GameService } from '../../services/game.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { QuestService } from '../../services/quest.service';
import { LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { generateWordSearchPuzzle } from '../../data/activities.data';

type Coord = [number, number];

@Component({
  selector: 'app-level-two-word-search-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  template: `
    <div
      class="lvl1-backdrop"
      *ngIf="open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="l2-ws-title">
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + bgUrl + ')'"></div>

      <div class="lvl1-shell ws-shell animate-float">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">ACTIVIDAD 3 • PASATIEMPOS</span>
            <h3 id="l2-ws-title">Sopa de Letras</h3>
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
            *ngIf="phase() === 'before'"
            [lines]="dialogues.beforeActivity"
            finishLabel="Escuchar al grupo ▶"
            (completed)="phase.set('start_dialogues')">
          </app-level-two-dialogue-panel>

          <app-level-two-dialogue-panel
            *ngIf="phase() === 'start_dialogues'"
            [lines]="dialogues.onStart"
            finishLabel="Ir a la sopa de letras ▶"
            (completed)="phase.set('puzzle')">
          </app-level-two-dialogue-panel>

          <ng-container *ngIf="phase() === 'puzzle'">
            <p class="l2-empty" *ngIf="!exercise()?.sopa_letras">
              No se encontró la sopa de letras del Nivel 2 en el backend.
            </p>

            <div class="ws-layout" *ngIf="exercise()?.sopa_letras as soup">
              <div class="grid-col">
                <div
                  class="word-grid"
                  [style.grid-template-columns]="'repeat(' + soup.columnas + ', 1fr)'"
                  (pointerdown)="onPointerDown($event)"
                  (pointermove)="onPointerMove($event)">
                  <ng-container *ngFor="let row of activeMatrix(); let rIdx = index">
                    <button
                      *ngFor="let letter of row; let cIdx = index"
                      type="button"
                      class="grid-cell"
                      [attr.data-row]="rIdx"
                      [attr.data-col]="cIdx"
                      [class.found]="isCoordFound(rIdx, cIdx)"
                      [class.selected]="isCoordSelected(rIdx, cIdx)"
                      (click)="onCellClick(rIdx, cIdx)">
                      {{ letter }}
                    </button>
                  </ng-container>
                </div>

                <div class="selection-bar">
                  <div class="selection-display">
                    <span *ngIf="selectedCoords().length > 0" class="selection-word">
                      Selección: <strong>{{ currentFormedWord() }}</strong>
                    </span>
                    <span *ngIf="selectedCoords().length === 0" class="placeholder">
                      Desliza o toca inicio y fin de cada palabra
                    </span>
                  </div>
                  <button
                    type="button"
                    class="clear-pill-btn"
                    [disabled]="selectedCoords().length === 0"
                    (click)="clearSelection()"
                    title="Limpiar selección">
                    ↺
                  </button>
                </div>
              </div>

              <div class="targets-col">
                <div class="targets-header">
                  <span class="targets-title">Palabras a encontrar</span>
                  <span class="progress-chip">{{ foundWords().length }} / {{ soup.palabras.length }}</span>
                </div>
                <div class="targets-grid">
                  <div
                    *ngFor="let word of soup.palabras"
                    class="target-card"
                    [class.completed]="isWordFound(word.palabra)">
                    <div class="target-icon-wrap">{{ hobbyIcon(word.palabra) }}</div>
                    <div class="target-text">
                      <span class="word-en" [class.crossed]="isWordFound(word.palabra)">{{ word.palabra }}</span>
                      <span class="word-es">{{ word.traduccion }}</span>
                    </div>
                    <button
                      type="button"
                      class="audio-pill-btn"
                      (click)="speak(word.palabra)"
                      title="Escuchar pronunciación">
                      🔊
                    </button>
                  </div>
                </div>

                <div class="tip-pill" *ngIf="!feedbackMessage()">
                  💡 Desliza sobre los pasatiempos ocultos en línea recta.
                </div>
                <div class="l2-feedback l2-feedback-error" *ngIf="feedbackMessage()" role="alert">
                  <div>{{ feedbackMessage() }}</div>
                  <small class="l2-tip">💡 Consejo: Busca los pasatiempos de la lista en línea recta horizontal o vertical.</small>
                </div>
              </div>
            </div>
          </ng-container>

          <ng-container *ngIf="phase() === 'completed'">
            <app-level-two-dialogue-panel
              [lines]="[dialogues.completed]"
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
    .ws-shell {
      max-width: 720px;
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

    .l2-empty {
      margin: 0;
      padding: 12px;
      border-radius: 14px;
      background: #fef2f2;
      color: #991b1b;
      font-weight: 700;
      text-align: center;
    }

    .ws-layout {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      gap: 16px;
      align-items: center;
    }

    .grid-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
    }

    .word-grid {
      width: 100%;
      max-width: 356px;
      display: grid;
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
      font-size: 12px;
      cursor: pointer;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.08s ease, background-color 0.12s ease, border-color 0.12s ease;
    }

    .grid-cell.selected {
      background: linear-gradient(180deg, #fef08a 0%, #fbbf24 100%);
      color: #78350f;
      border-color: #f59e0b;
      border-bottom-color: #d97706;
      transform: scale(1.06);
    }

    .grid-cell.found {
      background: linear-gradient(180deg, #dcfce7 0%, #bbf7d0 100%);
      color: #14532d;
      border-color: #22c55e;
      border-bottom-color: #15803d;
    }

    .selection-bar {
      width: 100%;
      max-width: 356px;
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
    }

    .selection-word strong {
      color: #ea580c;
      font-weight: 900;
      letter-spacing: 0.05em;
    }

    .placeholder {
      color: #94a3b8;
      font-size: 11px;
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
    }

    .clear-pill-btn:disabled {
      opacity: 0.45;
      cursor: default;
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
      max-height: 310px;
      overflow-y: auto;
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
    }

    .target-card.completed {
      background: #ecfdf5;
      border-color: #22c55e;
      border-bottom-color: #16a34a;
    }

    .target-icon-wrap {
      width: 34px;
      height: 34px;
      border-radius: 11px;
      background: #fff7ed;
      border: 2px solid #fed7aa;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 17px;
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
    }

    .word-en {
      font-size: 12.5px;
      font-weight: 900;
      color: #1e293b;
      letter-spacing: 0.03em;
    }

    .word-en.crossed {
      text-decoration: line-through;
      color: #15803d;
    }

    .word-es {
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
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
    }

    .audio-pill-btn:hover {
      transform: scale(1.08);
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

    .l2-feedback {
      border-radius: 14px;
      padding: 8px 12px;
      font-size: 12px;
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
      margin-top: 4px;
      color: #9a3412;
      font-weight: 700;
    }

    @media (max-width: 680px) {
      .ws-layout {
        grid-template-columns: 1fr;
        gap: 10px;
      }
    }
  `],
})
export class LevelTwoWordSearchModalComponent implements OnInit, OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly audio = inject(AudioSynthesisService);
  private readonly speech = inject(SpeechService);
  private readonly questService = inject(QuestService);
  private readonly gameService = inject(GameService);

  @Input() open = false;
  @Input() skipDialoguePhases = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly bgUrl = LEVEL_TWO_ASSETS.backgrounds.reception;
  readonly dialogues = levelTwoDialogues.hobbiesWordSearchActivity;
  readonly phase = signal<'before' | 'start_dialogues' | 'puzzle' | 'completed'>('before');
  readonly grid = signal<string[][]>([]);
  readonly selectedCoords = signal<Coord[]>([]);
  readonly foundWords = signal<string[]>([]);
  readonly feedbackMessage = signal('');
  readonly isSubmitting = signal(false);

  private pointerDown = false;
  private startCoord: Coord | null = null;
  private clickAnchor: Coord | null = null;
  private foundAnswers: Record<string, NonNullable<AttemptSubmission['palabras_encontradas']>[number]> = {};

  ngOnInit(): void {
    if (!this.grid().length) {
      this.generateDynamicGrid();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.questService.levelTwoStage.set('group');
      this.questService.levelTwoCameraShot.set('general');
      this.phase.set(this.skipDialoguePhases ? 'puzzle' : 'before');
      this.generateDynamicGrid();
      this.selectedCoords.set([]);
      this.foundWords.set([]);
      this.foundAnswers = {};
      this.feedbackMessage.set('');
      this.isSubmitting.set(false);
      this.pointerDown = false;
      this.startCoord = null;
      this.clickAnchor = null;
    } else if (changes['open']?.previousValue) {
      this.speech.cancel(this);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.close();
    }
  }

  @HostListener('window:pointerup')
  onPointerUp(): void {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    this.validateSelection();
  }

  exercise(): BackendExercise | null {
    return this.gameApi.levelTwoExerciseByType('SOPA_DE_LETRAS', 3);
  }

  activeMatrix(): string[][] {
    const current = this.grid();
    if (current.length) {
      return current;
    }
    return this.exercise()?.sopa_letras?.matriz ?? [];
  }

  generateDynamicGrid(): void {
    const soup = this.exercise()?.sopa_letras;
    if (!soup) {
      this.grid.set([]);
      return;
    }
    const rows = soup.filas || soup.matriz.length || 12;
    const cols = soup.columnas || soup.matriz[0]?.length || 12;
    const targets = soup.palabras.map((word) => ({ word: word.palabra }));
    const generated = generateWordSearchPuzzle(targets, rows, cols, soup.matriz);
    this.grid.set(generated.grid);
  }

  onPointerDown(event: PointerEvent): void {
    const coord = this.coordFromEvent(event);
    if (!coord) return;
    this.pointerDown = true;
    this.startCoord = coord;
    this.selectedCoords.set([coord]);
    this.feedbackMessage.set('');
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.pointerDown || !this.startCoord) return;
    const coord = this.coordFromEvent(event);
    if (!coord) return;
    const line = this.calculateLine(this.startCoord, coord);
    if (line.length) {
      this.selectedCoords.set(line);
    }
  }

  onCellClick(row: number, col: number): void {
    if (this.pointerDown) return;
    if (!this.clickAnchor) {
      this.clickAnchor = [row, col];
      this.selectedCoords.set([[row, col]]);
      return;
    }
    const line = this.calculateLine(this.clickAnchor, [row, col]);
    this.clickAnchor = null;
    if (!line.length) {
      this.clearSelection();
      return;
    }
    this.selectedCoords.set(line);
    this.validateSelection();
  }

  clearSelection(): void {
    this.selectedCoords.set([]);
    this.startCoord = null;
    this.clickAnchor = null;
  }

  currentFormedWord(): string {
    const matrix = this.activeMatrix();
    return this.selectedCoords().map(([r, c]) => matrix[r]?.[c] ?? '').join('');
  }

  isCoordSelected(row: number, col: number): boolean {
    return this.selectedCoords().some(([r, c]) => r === row && c === col);
  }

  isCoordFound(row: number, col: number): boolean {
    return this.foundWords().some((word) => {
      const answer = this.foundAnswers[word];
      if (!answer) return false;
      return this.calculateLine(
        [answer.fila_inicio, answer.columna_inicio],
        [answer.fila_fin, answer.columna_fin],
      ).some(([r, c]) => r === row && c === col);
    });
  }

  isWordFound(word: string): boolean {
    return this.foundWords().includes(word.toUpperCase());
  }

  private validateSelection(): void {
    const coords = this.selectedCoords();
    const exercise = this.exercise();
    const soup = exercise?.sopa_letras;
    if (!exercise || !soup || coords.length < 2) {
      this.clearSelection();
      return;
    }

    const formed = this.currentFormedWord().toUpperCase();
    const reversed = formed.split('').reverse().join('');
    const matched = soup.palabras.find((item) => {
      const target = item.palabra.toUpperCase();
      return !this.isWordFound(target) && (target === formed || target === reversed);
    });

    if (!matched) {
      this.audio.playError();
      const message = 'Esa selección no coincide con ninguno de los pasatiempos.';
      this.feedbackMessage.set(message);
      this.clearSelection();
      this.gameService.showFeedback({
        title: '¡Inténtalo de nuevo!',
        message,
        tip: 'Busca los pasatiempos de la lista en línea recta horizontal o vertical.',
        isSuccess: false,
        primaryActionLabel: 'VOLVER A INTENTAR ↺',
        onRetry: () => undefined,
      });
      return;
    }

    const key = matched.palabra.toUpperCase();
    const [startRow, startCol] = coords[0];
    const [endRow, endCol] = coords[coords.length - 1];
    this.foundAnswers[key] = {
      palabra_id: matched.palabra_id,
      fila_inicio: startRow,
      columna_inicio: startCol,
      fila_fin: endRow,
      columna_fin: endCol,
    };
    this.foundWords.update((list) => [...list, key]);
    this.audio.playSuccess();
    this.feedbackMessage.set('');
    this.clearSelection();

    if (this.foundWords().length === soup.palabras.length) {
      this.submitCompletedPuzzle(exercise);
    }
  }

  submitCompletedPuzzle(exercise: BackendExercise): void {
    if (this.isSubmitting()) return;
    this.isSubmitting.set(true);
    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      palabras_encontradas: Object.values(this.foundAnswers),
      matriz: this.activeMatrix(),
    }).subscribe({
      next: (attempt) => {
        this.isSubmitting.set(false);
        if (attempt.completado) {
          if (this.skipDialoguePhases) {
            this.completedActivity.emit();
          } else {
            this.phase.set('completed');
          }
          return;
        }
        this.audio.playError();
        const message = attempt.retroalimentaciones[0]?.mensaje_es ?? 'Algunas coordenadas no coinciden en el servidor.';
        this.feedbackMessage.set(message);
        this.gameService.showFeedback({
          title: 'Revisa tu sopa de letras',
          message,
          tip: 'Vuelve a marcar los pasatiempos de la lista en línea recta.',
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

  private coordFromEvent(event: PointerEvent): Coord | null {
    const el = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const cell = el?.closest('[data-row][data-col]') as HTMLElement | null;
    if (!cell) return null;
    const row = Number(cell.dataset['row']);
    const col = Number(cell.dataset['col']);
    return Number.isInteger(row) && Number.isInteger(col) ? [row, col] : null;
  }

  private calculateLine(start: Coord, end: Coord): Coord[] {
    const dr = end[0] - start[0];
    const dc = end[1] - start[1];
    const absR = Math.abs(dr);
    const absC = Math.abs(dc);
    if (dr !== 0 && dc !== 0 && absR !== absC) {
      return [];
    }
    const steps = Math.max(absR, absC);
    const stepR = dr === 0 ? 0 : dr / absR;
    const stepC = dc === 0 ? 0 : dc / absC;
    const result: Coord[] = [];
    for (let i = 0; i <= steps; i++) {
      result.push([start[0] + i * stepR, start[1] + i * stepC]);
    }
    return result;
  }

  speak(word: string): void {
    this.audio.playClick();
    this.speech.speakWithOwner(this, word);
  }

  hobbyIcon(word: string): string {
    const upper = word.toUpperCase();
    if (upper.includes('MUSIC')) return '🎵';
    if (upper.includes('PHOTO')) return '📷';
    if (upper.includes('DANC')) return '💃';
    if (upper.includes('READ')) return '📖';
    if (upper.includes('SPORT') || upper.includes('SOCCER') || upper.includes('FOOTBALL')) return '⚽';
    if (upper.includes('FARM') || upper.includes('ANIMAL')) return '🐄';
    if (upper.includes('NATURE') || upper.includes('LANDSCAPE')) return '🏔️';
    return '🔎';
  }

  close(): void {
    this.closed.emit();
  }

  finishActivity(): void {
    this.completedActivity.emit();
  }
}
