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
  templateUrl: './word-search.component.html',
  styleUrl: './word-search.component.scss'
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
