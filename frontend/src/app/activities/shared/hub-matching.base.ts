import { Directive, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { SpeechService } from '../../services/speech.service';
import { GameService } from '../../services/game.service';
import { LevelHubLevel } from '../../services/quest.service';
import { HUB_EXERCISE_TYPE } from '../../features/game/dialogues/level-hub-flow';
import { LEVEL_HUB_CONFIG, hubActivityPill, parseExerciseContent } from './level-hub.config';

type MatchingElement = NonNullable<BackendExercise['unir_lineas']>['elementos'][number];

/**
 * Lógica común de «unir con líneas» de los niveles 3-6.
 * Convención del backend: columna izquierda = elementos PERSONAJE (viajero u hora) y columna
 * derecha = elementos PAIS (foto, actividad, plato...). El enunciado `i` (ordenado) es la frase
 * que acompaña al elemento izquierdo `i`.
 */
@Directive()
export abstract class HubMatchingBase implements OnChanges {
  protected readonly gameApi = inject(GameApiService);
  protected readonly audio = inject(AudioSynthesisService);
  protected readonly speech = inject(SpeechService);
  protected readonly gameService = inject(GameService);

  abstract readonly level: LevelHubLevel;

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly selectedLeftId = signal<string | null>(null);
  readonly pairings = signal<Record<string, string>>({});
  readonly isSubmitting = signal(false);
  readonly feedbackMessage = signal('');
  readonly tipMessage = signal('');

  get config() {
    return LEVEL_HUB_CONFIG[this.level];
  }

  get bgUrl(): string {
    return this.config.bgUrl;
  }

  get pill(): string {
    return hubActivityPill(this.level, 'matching');
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.selectedLeftId.set(null);
      this.pairings.set({});
      this.isSubmitting.set(false);
      this.feedbackMessage.set('');
      this.tipMessage.set('');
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

  exercise(): BackendExercise | null {
    return this.gameApi.levelExerciseByType(this.level, HUB_EXERCISE_TYPE.matching);
  }

  leftLabel(): string {
    const value = parseExerciseContent(this.exercise())['etiqueta_izquierda'];
    return typeof value === 'string' && value.trim() ? value : this.config.matching.leftNoun;
  }

  rightLabel(): string {
    const value = parseExerciseContent(this.exercise())['etiqueta_derecha'];
    return typeof value === 'string' && value.trim() ? value : this.config.matching.rightNoun;
  }

  leftItems(exercise: BackendExercise): MatchingElement[] {
    return (exercise.unir_lineas?.elementos ?? [])
      .filter((item) => item.categoria === 'PERSONAJE')
      .sort((a, b) => a.orden - b.orden);
  }

  rightItems(exercise: BackendExercise): MatchingElement[] {
    return (exercise.unir_lineas?.elementos ?? [])
      .filter((item) => item.categoria === 'PAIS')
      .sort((a, b) => a.contenido.localeCompare(b.contenido));
  }

  /** Frase asociada al elemento izquierdo (lo que dice el viajero o la recepcionista). */
  sentenceFor(exercise: BackendExercise, leftId: string): string {
    const lefts = this.leftItems(exercise);
    const sentences = [...(exercise.unir_lineas?.enunciados ?? [])].sort((a, b) => a.orden - b.orden);
    const index = lefts.findIndex((item) => item.elemento_id === leftId);
    return index >= 0 ? sentences[index]?.texto ?? '' : '';
  }

  leftImage(item: MatchingElement): string {
    return this.config.portraits[item.contenido.toLowerCase()] || item.recurso_visual || '';
  }

  rightImage(item: MatchingElement): string {
    return item.recurso_visual || '';
  }

  selectLeft(id: string): void {
    this.selectedLeftId.set(id);
    this.feedbackMessage.set('');
  }

  assignRight(rightId: string): void {
    const leftId = this.selectedLeftId();
    if (!leftId) return;
    this.pairings.update((current) => {
      const next = { ...current };
      for (const [key, val] of Object.entries(next)) {
        if (val === rightId) delete next[key];
      }
      next[leftId] = rightId;
      return next;
    });
    this.selectedLeftId.set(null);
    this.feedbackMessage.set('');
  }

  pairedCount(): number {
    return Object.keys(this.pairings()).length;
  }

  pairedRightName(exercise: BackendExercise, leftId: string): string | null {
    const rightId = this.pairings()[leftId];
    if (!rightId) return null;
    return this.rightItems(exercise).find((c) => c.elemento_id === rightId)?.contenido ?? null;
  }

  isRightAssigned(rightId: string): boolean {
    return Object.values(this.pairings()).includes(rightId);
  }

  clearPairings(): void {
    this.pairings.set({});
    this.selectedLeftId.set(null);
    this.feedbackMessage.set('');
  }

  listen(text: string): void {
    if (!text) return;
    this.audio.playClick();
    this.speech.speakWithOwner(this, text);
  }

  submitMatchings(exercise: BackendExercise): void {
    if (this.isSubmitting()) return;
    const lefts = this.leftItems(exercise);
    const sentences = [...(exercise.unir_lineas?.enunciados ?? [])].sort((a, b) => a.orden - b.orden);
    if (lefts.length !== sentences.length) {
      this.feedbackMessage.set('Configuración incompleta de enunciados en el backend.');
      return;
    }
    const current = this.pairings();
    const responses = lefts.map((left, index) => ({
      enunciado_union_id: sentences[index].enunciado_union_id,
      personaje: left.elemento_id,
      pais: current[left.elemento_id],
    }));

    this.isSubmitting.set(true);
    this.feedbackMessage.set('');
    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      respuestas_union: responses,
    }).subscribe({
      next: (attempt) => {
        this.isSubmitting.set(false);
        if (attempt.completado) {
          this.audio.playSuccess();
          this.completedActivity.emit();
          return;
        }
        this.audio.playError();
        const message = attempt.retroalimentaciones[0]?.mensaje_es
          || 'Algunas uniones no son correctas. Revísalas e inténtalo de nuevo.';
        this.feedbackMessage.set(message);
        this.tipMessage.set(this.config.matching.tip);
        this.gameService.showFeedback({
          title: '¡Revisa tus uniones!',
          message,
          tip: this.config.matching.tip,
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
}
