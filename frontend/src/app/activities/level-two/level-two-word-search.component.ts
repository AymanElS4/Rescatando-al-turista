import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttemptSubmission, BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';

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
      <div class="lvl1-shell l2-ws-shell">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">NIVEL 2 • ACTIVIDAD 3 • PASATIEMPOS</span>
            <h3 id="l2-ws-title">Sopa de Letras de Pasatiempos</h3>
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
                  <ng-container *ngFor="let row of soup.matriz; let rIdx = index">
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
                  <span class="selection-word">
                    {{ selectedCoords().length ? 'Selección: ' + currentFormedWord() : 'Desliza o haz clic en inicio y fin de la palabra' }}
                  </span>
                  <button
                    type="button"
                    class="l2-btn l2-btn-secondary"
                    [disabled]="selectedCoords().length === 0"
                    (click)="clearSelection()">
                    Limpiar
                  </button>
                </div>
              </div>

              <div class="targets-col">
                <div class="targets-header">
                  <strong>Palabras ({{ foundWords().length }} / {{ soup.palabras.length }})</strong>
                </div>
                <div class="targets-list">
                  <div
                    *ngFor="let word of soup.palabras"
                    class="target-item"
                    [class.found]="isWordFound(word.palabra)">
                    <div>
                      <strong [class.crossed]="isWordFound(word.palabra)">{{ word.palabra }}</strong>
                      <small>{{ word.traduccion }}</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="l2-feedback l2-feedback-error" *ngIf="feedbackMessage()" role="alert">
              {{ feedbackMessage() }}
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
    .l2-ws-shell {
      max-width: 760px;
    }

    .banner-title-group {
      display: flex;
      flex-direction: column;
      gap: 3px;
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
      grid-template-columns: 1.4fr 1fr;
      gap: 16px;
      align-items: start;
    }

    .grid-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
    }

    .word-grid {
      width: 100%;
      max-width: 390px;
      display: grid;
      gap: 3px;
      background: #fef3c7;
      padding: 8px;
      border-radius: 16px;
      border: 3px solid #f5dfc0;
      touch-action: none;
      user-select: none;
    }

    .grid-cell {
      aspect-ratio: 1;
      border-radius: 6px;
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      font-family: 'Outfit', system-ui, sans-serif;
      font-weight: 900;
      font-size: 11px;
      color: #1e293b;
      cursor: pointer;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .grid-cell.selected {
      background: #fde047;
      border-color: #ca8a04;
    }

    .grid-cell.found {
      background: #bbf7d0;
      border-color: #16a34a;
      color: #14532d;
    }

    .selection-bar {
      width: 100%;
      max-width: 390px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }

    .targets-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .targets-list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 6px;
      max-height: 360px;
      overflow-y: auto;
    }

    .target-item {
      padding: 7px 10px;
      border-radius: 12px;
      border: 2px solid #e2e8f0;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      font-size: 12px;
    }

    .target-item.found {
      background: #f0fdf4;
      border-color: #22c55e;
    }

    .target-item small {
      display: block;
      font-size: 11px;
      color: #64748b;
    }

    .crossed {
      text-decoration: line-through;
      color: #15803d;
    }

    .l2-btn {
      border-radius: 10px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 800;
      padding: 6px 10px;
      cursor: pointer;
      border: 2px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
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

    @media (max-width: 680px) {
      .ws-layout {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class LevelTwoWordSearchModalComponent implements OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly audio = inject(AudioSynthesisService);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly dialogues = levelTwoDialogues.hobbiesWordSearchActivity;
  readonly phase = signal<'before' | 'start_dialogues' | 'puzzle' | 'completed'>('before');
  readonly selectedCoords = signal<Coord[]>([]);
  readonly foundWords = signal<string[]>([]);
  readonly feedbackMessage = signal('');
  readonly isSubmitting = signal(false);

  private pointerDown = false;
  private startCoord: Coord | null = null;
  private clickAnchor: Coord | null = null;
  private foundAnswers: Record<string, NonNullable<AttemptSubmission['palabras_encontradas']>[number]> = {};

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.phase.set('before');
      this.selectedCoords.set([]);
      this.foundWords.set([]);
      this.foundAnswers = {};
      this.feedbackMessage.set('');
      this.isSubmitting.set(false);
      this.pointerDown = false;
      this.startCoord = null;
      this.clickAnchor = null;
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
    const matrix = this.exercise()?.sopa_letras?.matriz ?? [];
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
      this.feedbackMessage.set('Esa selección no coincide con ninguno de los pasatiempos.');
      this.clearSelection();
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
    }).subscribe({
      next: (attempt) => {
        this.isSubmitting.set(false);
        if (attempt.completado) {
          this.phase.set('completed');
          return;
        }
        this.audio.playError();
        this.feedbackMessage.set(
          attempt.retroalimentaciones[0]?.mensaje_es ?? 'Algunas coordenadas no coinciden en el servidor.',
        );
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

  close(): void {
    this.closed.emit();
  }

  finishActivity(): void {
    this.completedActivity.emit();
  }
}
