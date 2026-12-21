import { Component, EventEmitter, HostListener, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttemptSubmission, BackendExercise, GameApiService } from '../../../services/game-api.service';
import { AudioSynthesisService } from '../../../services/audio.service';
import { SpeechService } from '../../../services/speech.service';
import { GameService } from '../../../services/game.service';
import { levelTwoDialogues } from '../../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from '../../level-two/level-two-dialogue-panel.component';
import { QuestService } from '../../../services/quest.service';
import { LEVEL_TWO_ASSETS } from '../../../utils/assets.constants';
import { generateWordSearchPuzzle } from '../../../data/activities.data';

type Coord = [number, number];

@Component({
  selector: 'app-level-two-word-search-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  templateUrl: './level-two-word-search.component.html',
  styleUrl: './level-two-word-search.component.scss'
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
