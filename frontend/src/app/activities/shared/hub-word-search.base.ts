import { Directive, EventEmitter, HostListener, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { AttemptSubmission, BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { SpeechService } from '../../services/speech.service';
import { GameService } from '../../services/game.service';
import { LevelHubLevel } from '../../services/quest.service';
import { generateWordSearchPuzzle } from '../../data/activities.data';
import { HUB_EXERCISE_TYPE } from '../../features/game/dialogues/level-hub-flow';
import { LEVEL_HUB_CONFIG, hubActivityPill, parseExerciseContent } from './level-hub.config';

type Coord = [number, number];

/**
 * Lógica común de la sopa de letras de los niveles 3-6. Cada nivel solo declara `level`
 * y enlaza su propia plantilla/estilos (ver `activities/word-search/nivel-N`).
 * El puzzle viene del backend (`sopa_letras`); las etiquetas visibles (p. ej. «sea lion» para
 * SEALION) vienen de `contenido.etiquetas`.
 */
@Directive()
export abstract class HubWordSearchBase implements OnInit, OnChanges {
  protected readonly gameApi = inject(GameApiService);
  protected readonly audio = inject(AudioSynthesisService);
  protected readonly speech = inject(SpeechService);
  protected readonly gameService = inject(GameService);

  abstract readonly level: LevelHubLevel;

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly grid = signal<string[][]>([]);
  readonly selectedCoords = signal<Coord[]>([]);
  readonly foundWords = signal<string[]>([]);
  readonly feedbackMessage = signal('');
  readonly isSubmitting = signal(false);

  private pointerDown = false;
  private startCoord: Coord | null = null;
  private clickAnchor: Coord | null = null;
  private foundAnswers: Record<string, NonNullable<AttemptSubmission['palabras_encontradas']>[number]> = {};

  get config() {
    return LEVEL_HUB_CONFIG[this.level];
  }

  get bgUrl(): string {
    return this.config.bgUrl;
  }

  get pill(): string {
    return hubActivityPill(this.level, 'word_search');
  }

  ngOnInit(): void {
    if (!this.grid().length) {
      this.generateDynamicGrid();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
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
    return this.gameApi.levelExerciseByType(this.level, HUB_EXERCISE_TYPE.word_search);
  }

  /** Texto visible de una palabra (el backend guarda solo A-Z: SEALION -> «sea lion»). */
  displayLabel(word: string): string {
    const labels = parseExerciseContent(this.exercise())['etiquetas'];
    if (labels && typeof labels === 'object') {
      const label = (labels as Record<string, unknown>)[word.toUpperCase()];
      if (typeof label === 'string' && label.trim()) return label;
    }
    return word;
  }

  activeMatrix(): string[][] {
    const current = this.grid();
    if (current.length) return current;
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
    this.grid.set(generateWordSearchPuzzle(targets, rows, cols, soup.matriz).grid);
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
    if (line.length) this.selectedCoords.set(line);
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
      const message = 'Esa selección no coincide con ninguna de las palabras de la lista.';
      this.feedbackMessage.set(message);
      this.clearSelection();
      this.gameService.showFeedback({
        title: '¡Inténtalo de nuevo!',
        message,
        tip: `Busca las palabras de la lista (${this.config.wordSearch.subject}) en línea recta.`,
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
          this.completedActivity.emit();
          return;
        }
        this.audio.playError();
        const message = attempt.retroalimentaciones[0]?.mensaje_es ?? 'Algunas coordenadas no coinciden en el servidor.';
        this.feedbackMessage.set(message);
        this.gameService.showFeedback({
          title: 'Revisa tu sopa de letras',
          message,
          tip: 'Vuelve a marcar las palabras de la lista en línea recta.',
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
    if (dr !== 0 && dc !== 0 && absR !== absC) return [];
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
    this.speech.speakWithOwner(this, this.displayLabel(word));
  }

  close(): void {
    this.closed.emit();
  }
}
