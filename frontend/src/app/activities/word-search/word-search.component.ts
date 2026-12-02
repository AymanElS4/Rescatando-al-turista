import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { WORD_SEARCH_GRID, WORD_SEARCH_TARGETS, WORD_COORDINATES } from '../../data/activities.data';
import confetti from 'canvas-confetti';

type Coordinate = [number, number];

@Component({
  selector: 'app-word-search-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop" *ngIf="activeModal() === 'word_search'">
      <div class="airport-bg"></div>

      <div class="rpg-box modal-box animate-float">
        <!-- Header -->
        <div class="modal-header">
          <div>
            <span class="badge">Actividad 2 • Vocabulario</span>
            <h3>Sopa de Letras (Word Search)</h3>
          </div>
          <button type="button" class="close-x" (click)="close()">✕</button>
        </div>

        <!-- 8x8 Grid with touch/pointer selection -->
        <div 
          class="word-grid"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)">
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

        <!-- Current Selection Info -->
        <div class="selection-bar">
          <div class="selection-display">
            <span *ngIf="selectedCoords.length > 0">
              Selección: <strong>{{ currentFormedWord }}</strong>
            </span>
            <span *ngIf="selectedCoords.length === 0" class="placeholder">
              Desliza en línea recta sobre las letras de la palabra
            </span>
          </div>

          <button 
            type="button" 
            class="rpg-btn rpg-btn-secondary clear-btn"
            [disabled]="selectedCoords.length === 0"
            (click)="clearSelection()">
            ↺
          </button>
        </div>

        <!-- Target Words Checklist -->
        <div class="targets-grid">
          <div 
            *ngFor="let target of targets"
            class="target-card"
            [class.completed]="isWordFound(target.word)">
            <span class="target-icon">{{ target.icon }}</span>
            <div class="target-text">
              <span class="word-en" [class.crossed]="isWordFound(target.word)">{{ target.word }}</span>
              <span class="word-es">{{ target.translation }}</span>
            </div>
            <button type="button" class="audio-btn" (click)="speak(target.word)">🔊</button>
          </div>
        </div>

        <div class="progress-status">
          Progreso: {{ foundWords.length }} de {{ targets.length }} palabras identificadas
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 160;
      padding: 14px;
      overflow: hidden;
    }

    .airport-bg {
      position: absolute;
      inset: 0;
      background-image: url('/assets/airport_exterior.svg');
      background-size: cover;
      background-position: center;
      filter: brightness(0.35) blur(2px);
      z-index: 1;
    }

    .modal-box {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 430px;
      padding: 16px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background-color: rgba(255, 251, 235, 0.96);
      backdrop-filter: blur(8px);
      border: 4px solid #b45309;
      box-shadow: 0 12px 30px rgba(0,0,0,0.6);
      max-height: 92vh;
      overflow-y: auto;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #fde68a;
      padding-bottom: 8px;

      .badge {
        font-size: 10px;
        font-weight: 900;
        background-color: #fed7aa;
        color: #9a3412;
        padding: 2px 8px;
        border-radius: 8px;
        text-transform: uppercase;
      }

      h3 {
        font-size: 16px;
        font-weight: 900;
        color: #78350f;
        margin: 4px 0 0 0;
      }
    }

    .close-x {
      background: #fef3c7;
      border: 2px solid #b45309;
      border-radius: 8px;
      padding: 4px 8px;
      cursor: pointer;
      font-weight: 800;
      font-size: 12px;
    }

    .word-grid {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 5px;
      background-color: #fef3c7;
      padding: 10px;
      border-radius: 12px;
      border: 3px solid #b45309;
      touch-action: none;
      user-select: none;
    }

    .grid-cell {
      aspect-ratio: 1;
      border-radius: 8px;
      background-color: #ffffff;
      color: #1e293b;
      border: 2px solid #cbd5e1;
      font-weight: 800;
      font-size: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.1s ease;

      &.found {
        background-color: #bbf7d0;
        color: #14532d;
        border-color: #16a34a;
      }

      &.selected {
        background-color: #e2e8f0;
        border-color: #94a3b8;
        transform: scale(1.08);
      }

      &.error {
        background-color: #fecaca;
        color: #991b1b;
        border-color: #dc2626;
      }
    }

    .selection-bar {
      display: flex;
      gap: 8px;
      align-items: center;

      .selection-display {
        flex: 1;
        background: #ffffff;
        border: 2px dashed #94a3b8;
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 700;
        color: #1e293b;
        min-height: 34px;
        display: flex;
        align-items: center;

        .placeholder {
          color: #94a3b8;
          font-size: 11px;
        }
      }

      .clear-btn {
        padding: 6px 12px;
      }
    }

    .targets-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
      border-top: 2px solid #fde68a;
      padding-top: 8px;
    }

    .target-card {
      padding: 6px 8px;
      border-radius: 8px;
      background-color: #ffffff;
      border: 2px solid #fde68a;
      display: flex;
      align-items: center;
      gap: 8px;

      &.completed {
        background-color: #dcfce7;
        border-color: #16a34a;
      }

      .target-icon {
        font-size: 20px;
      }

      .target-text {
        flex: 1;
        display: flex;
        flex-direction: column;

        .word-en {
          font-size: 12px;
          font-weight: 800;
          color: #1e293b;

          &.crossed {
            text-decoration: line-through;
            color: #15803d;
          }
        }

        .word-es {
          font-size: 9px;
          color: #64748b;
        }
      }

      .audio-btn {
        background: none;
        border: none;
        cursor: pointer;
        font-size: 14px;
      }
    }

    .progress-status {
      font-size: 10px;
      color: #64748b;
      text-align: center;
    }
  `]
})
export class WordSearchModalComponent {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);

  public activeModal = this.questService.activeActivityModal;
  public grid = WORD_SEARCH_GRID;
  public targets = WORD_SEARCH_TARGETS;

  public foundWords: string[] = [];
  public selectedCoords: Coordinate[] = [];
  public selectionIsIncorrect: boolean = false;
  private pointerDown: boolean = false;
  private startCoord: Coordinate | null = null;
  private wrongAttempts: number = 0;

  get currentFormedWord(): string {
    return this.selectedCoords.map(([r, c]) => this.grid[r][c]).join('');
  }

  public isCoordSelected(r: number, c: number): boolean {
    return this.selectedCoords.some(([row, col]) => row === r && col === c);
  }

  public isCoordFound(r: number, c: number): boolean {
    return this.foundWords.some(word => {
      const coords = WORD_COORDINATES[word];
      return coords && coords.some(([row, col]) => row === r && col === c);
    });
  }

  public isWordFound(word: string): boolean {
    return this.foundWords.includes(word);
  }

  public onPointerDown(event: PointerEvent): void {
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

  public onPointerUp(event: PointerEvent): void {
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
      this.speech.speak(matched.word.toLowerCase());
      this.selectedCoords = [];

      if (this.foundWords.length === this.targets.length) {
        this.onAllWordsFound();
      }
    } else if (this.selectedCoords.length > 1) {
      this.wrongAttempts++;
      this.selectionIsIncorrect = true;
      setTimeout(() => this.clearSelection(), 700);
    }
  }

  private onAllWordsFound(): void {
    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch {}

    const attempts = 1 + this.wrongAttempts;
    const wasLevelCompleted = this.questService.quest().status === 'completed';
    const firstCompletion = !this.questService.quest().steps[3]?.isCompleted;
    if (firstCompletion) {
      this.playerService.addXp(120);
      this.playerService.unlockBadge({
        id: 'word_sleuth',
        title: 'Detective de Palabras',
        description: 'Encontraste todas las palabras clave del aeropuerto.',
        icon: '🔤'
      });
    }

    const grade = this.gameService.recordActivityGrade({
      levelId: 1,
      activityType: 'word_search',
      title: 'Actividad 2: Sopa de Letras',
      attempts,
      notes: `Palabras halladas con ${this.wrongAttempts} ${this.wrongAttempts === 1 ? 'error' : 'errores'}.`,
    });

    if (!wasLevelCompleted) {
      this.questService.advanceQuestTo(4);
    }

    this.gameService.showFeedback({
      title: `¡BIEN HECHO! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
      message: `¡Excelente! Completaste la sopa de letras en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}.`,
      englishPhrase: 'Backpack, Blue, Circle, Cloudy',
      isSuccess: true,
      tip: wasLevelCompleted
        ? 'Actividad rejugada. Tu nota fue actualizada en la Bitácora.'
        : 'Ahora continúa con la actividad de relacionar columnas.',
      onContinue: () => {
        this.foundWords = [];
        this.wrongAttempts = 0;
        this.clearSelection();
        this.questService.activeActivityModal.set('none');
        if (!wasLevelCompleted) {
          this.questService.openDialogue('john', 'word_search_done');
        }
      }
    });
  }

  public clearSelection(): void {
    this.selectedCoords = [];
    this.selectionIsIncorrect = false;
  }

  public speak(word: string): void {
    this.speech.speak(word);
  }

  public close(): void {
    this.questService.activeActivityModal.set('none');
  }
}
