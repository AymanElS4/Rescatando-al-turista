import { Directive, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject, signal } from '@angular/core';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { GameService } from '../../services/game.service';
import { LevelHubLevel } from '../../services/quest.service';
import { HUB_EXERCISE_TYPE } from '../../features/game/dialogues/level-hub-flow';
import { LEVEL_HUB_CONFIG, hubActivityPill, parseExerciseContent } from './level-hub.config';
import { ORAL_PASSING_SCORE, speechMatchScore } from '../../utils/speech-match';
import confetti from 'canvas-confetti';

/**
 * Lógica común de las actividades de «speaking» de los niveles 3-6.
 *
 * Cada turno es un ejercicio de tipo SELECCION: el turista dice algo (`contenido.pregunta`, con su
 * traducción en `pregunta_es`) y el guía responde. El `contenido` trae además `viajero` y
 * `indicacion` (es) y, en el nivel 6, `parte` (1 = itinerario, 2 = favoritos). Al pasar de una parte
 * a la siguiente se muestra la fase «intermission» con los diálogos configurados para el nivel.
 *
 * Hay dos formas de responder:
 *  - ORAL (principal): con internet, modo «Online» activo y micrófono disponible, el guía dice en
 *    voz alta la frase correcta (la opción correcta del ejercicio). El audio se transcribe con el
 *    backend (`/speech/recognize/`), la coincidencia se calcula aquí (mínimo 50 %, como en el
 *    backend) y, si aprueba, se registra el intento enviando la opción correcta del ejercicio.
 *  - SELECCION (respaldo): sin internet, con el modo «Offline» activado, sin micrófono, o si falla el
 *    micrófono/la red/el backend, el guía elige entre las respuestas escritas. El jugador también
 *    puede pasar a selección manualmente y volver a la voz si las condiciones lo permiten.
 *
 * En ambos casos el intento que se guarda (y se sincroniza después) es el del ejercicio de
 * selección, así que el progreso es el mismo con voz o sin ella.
 */
@Directive()
export abstract class HubSpeakingBase implements OnChanges, OnDestroy {
  protected readonly gameApi = inject(GameApiService);
  protected readonly speech = inject(SpeechService);
  protected readonly audio = inject(AudioSynthesisService);
  protected readonly gameService = inject(GameService);
  protected readonly recorder = inject(AudioRecorderService);

  abstract readonly level: LevelHubLevel;

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly phase = signal<'turns' | 'intermission'>('turns');
  readonly currentIndex = signal(0);
  readonly isSubmitting = signal(false);
  readonly submissionError = signal('');
  /** Opción elegida en el turno actual que resultó incorrecta (se marca en rojo hasta reintentar). */
  readonly wrongOptionId = signal<string | null>(null);
  /** Opción correcta ya acertada en el turno actual. */
  readonly correctOptionId = signal<string | null>(null);

  /** El jugador (o un fallo técnico) pasó a selección; se reinicia al abrir la actividad. */
  readonly selectionForced = signal(false);
  /** Motivo mostrado cuando se pasó a selección por un fallo técnico o por decisión del jugador. */
  readonly selectionNotice = signal('');
  readonly isRecording = signal(false);
  readonly isStartingRecording = signal(false);
  /** Último resultado oral del turno actual (coincidencia y transcripción). */
  readonly oralResult = signal<{ similarity: number; transcription: string; passed: boolean } | null>(null);
  readonly passingScore = ORAL_PASSING_SCORE;

  get config() {
    return LEVEL_HUB_CONFIG[this.level];
  }

  get bgUrl(): string {
    return this.config.bgUrl;
  }

  get pill(): string {
    return hubActivityPill(this.level, 'speaking');
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.phase.set('turns');
      this.currentIndex.set(0);
      this.selectionForced.set(false);
      this.selectionNotice.set('');
      this.resetTurnState();
    } else if (changes['open']?.previousValue) {
      this.speech.cancel(this);
      this.recorder.cancel();
      this.isRecording.set(false);
    }
  }

  ngOnDestroy(): void {
    this.recorder.cancel();
    this.speech.cancel(this);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && !this.isSubmitting()) {
      this.close();
    }
  }

  private resetTurnState(): void {
    this.isSubmitting.set(false);
    this.submissionError.set('');
    this.wrongOptionId.set(null);
    this.correctOptionId.set(null);
    this.oralResult.set(null);
    this.isRecording.set(false);
    this.isStartingRecording.set(false);
  }

  // ---- Modo de respuesta: oral (principal) o selección (respaldo) ----

  /** Frase que el guía debe decir: el texto de la opción correcta del turno actual. */
  targetPhrase(exercise: BackendExercise | null = this.currentExercise()): string {
    return exercise ? this.gameApi.burnedCorrectOption(exercise.ejercicio_id)?.texto ?? '' : '';
  }

  /** Razón por la que no se puede usar la voz ahora (cadena vacía si se puede). */
  oralUnavailableReason(): string {
    if (!this.gameService.settings().isOnlineMode) {
      return 'El juego está en modo Offline: responde eligiendo la respuesta.';
    }
    if (!this.gameApi.isOnline()) {
      return 'Sin conexión a internet: responde eligiendo la respuesta.';
    }
    if (!this.recorder.isSupported()) {
      return 'Este navegador no permite grabar audio: responde eligiendo la respuesta.';
    }
    if (!this.targetPhrase()) {
      return 'Este turno no tiene frase de voz: responde eligiendo la respuesta.';
    }
    return '';
  }

  canUseOral(): boolean {
    return !this.oralUnavailableReason();
  }

  /** Modo con el que se responde ahora: voz si hay condiciones y no se forzó la selección. */
  mode(): 'oral' | 'selection' {
    return this.canUseOral() && !this.selectionForced() ? 'oral' : 'selection';
  }

  /** Aviso (si lo hay) sobre por qué se está respondiendo con selección. */
  selectionReason(): string {
    if (this.mode() === 'oral') return '';
    return this.oralUnavailableReason() || this.selectionNotice();
  }

  /** Cambia manualmente a selección (la voz no se pierde: se puede volver mientras haya condiciones). */
  switchToSelection(reason = 'Elegiste responder con selección.'): void {
    this.recorder.cancel();
    this.isRecording.set(false);
    this.isStartingRecording.set(false);
    this.oralResult.set(null);
    this.selectionNotice.set(reason);
    this.selectionForced.set(true);
  }

  switchToOral(): void {
    if (!this.canUseOral()) return;
    this.selectionNotice.set('');
    this.selectionForced.set(false);
  }

  async startRecording(): Promise<void> {
    if (this.isSubmitting() || this.isRecording() || this.isStartingRecording() || this.mode() !== 'oral') return;
    this.audio.playClick();
    this.speech.cancel(this);
    this.isStartingRecording.set(true);
    this.oralResult.set(null);
    this.submissionError.set('');
    try {
      await this.recorder.start();
      this.isRecording.set(true);
    } catch (error) {
      this.switchToSelection(
        `No se pudo usar el micrófono${error instanceof Error && error.message ? ` (${error.message})` : ''}. Responde eligiendo la respuesta.`,
      );
    } finally {
      this.isStartingRecording.set(false);
    }
  }

  async stopRecording(): Promise<void> {
    if (this.isSubmitting() || !this.isRecording()) return;
    const exercise = this.currentExercise();
    const target = this.targetPhrase(exercise);
    this.isRecording.set(false);
    if (!exercise || !target) {
      this.recorder.cancel();
      this.switchToSelection('Este turno no tiene frase de voz. Responde eligiendo la respuesta.');
      return;
    }
    this.isSubmitting.set(true);
    let audioBlob: Blob;
    try {
      audioBlob = await this.recorder.stop();
    } catch (error) {
      this.isSubmitting.set(false);
      this.switchToSelection(
        `No se pudo procesar la grabación${error instanceof Error && error.message ? ` (${error.message})` : ''}. Responde eligiendo la respuesta.`,
      );
      return;
    }
    this.gameApi.recognizeSpeech(audioBlob).subscribe({
      next: (result) => {
        const transcription = result.transcripcion ?? '';
        const similarity = speechMatchScore(target, transcription);
        const passed = similarity >= ORAL_PASSING_SCORE;
        this.oralResult.set({ similarity, transcription, passed });
        if (passed) {
          const option = this.gameApi.burnedCorrectOption(exercise.ejercicio_id)!;
          this.isSubmitting.set(false);
          this.submitChoice(option.opcion_id, { similarity, transcription });
          return;
        }
        this.isSubmitting.set(false);
        this.audio.playError();
        this.gameService.showFeedback({
          title: 'REINTENTO NECESARIO',
          message: `La coincidencia fue ${this.formatScore(similarity)}%. Necesitas al menos ${ORAL_PASSING_SCORE}% para aprobar. ${
            transcription
              ? `El modelo transcribió: “${transcription}”.`
              : 'No se reconoció una frase; habla con claridad e inténtalo de nuevo.'
          }`,
          englishPhrase: target,
          isSuccess: false,
          tip: 'Escucha de nuevo la frase modelo y vuelve a grabar, o elige la respuesta escrita.',
          primaryActionLabel: 'REINTENTAR',
          secondaryActionLabel: 'ELEGIR LA RESPUESTA',
          onRetry: () => this.oralResult.set(null),
          onSecondaryAction: () => this.switchToSelection('Elegiste responder con selección.'),
        });
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.audio.playError();
        this.switchToSelection(`No se pudo evaluar tu voz (${this.gameApi.getErrorMessage(error)}) Responde eligiendo la respuesta.`);
      },
    });
  }

  private formatScore(value: number): string {
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(value);
  }

  /** Ejercicios de selección (lo que dice el turista) obligatorios del nivel, en orden. */
  oralExercises(): BackendExercise[] {
    return this.gameApi.levelExercisesByType(this.level, HUB_EXERCISE_TYPE.speaking).filter((e) => e.obligatorio);
  }

  currentExercise(): BackendExercise | null {
    return this.oralExercises()[this.currentIndex()] ?? null;
  }

  isLastTurn(): boolean {
    return this.currentIndex() >= this.oralExercises().length - 1;
  }

  private meta(exercise: BackendExercise): Record<string, unknown> {
    return parseExerciseContent(exercise);
  }

  private text(exercise: BackendExercise, key: string): string {
    const value = this.meta(exercise)[key];
    return typeof value === 'string' ? value.trim() : '';
  }

  travelerName(exercise: BackendExercise): string {
    return this.text(exercise, 'viajero') || 'Turista';
  }

  travelerImage(exercise: BackendExercise): string {
    return this.config.portraits[this.travelerName(exercise).toLowerCase()] ?? '';
  }

  /** Lo que dice el turista (en inglés). */
  question(exercise: BackendExercise): string {
    return this.text(exercise, 'pregunta') || exercise.enunciado;
  }

  /** Traducción al español de lo que dice el turista. */
  questionSpanish(exercise: BackendExercise): string {
    return this.text(exercise, 'pregunta_es');
  }

  hint(exercise: BackendExercise): string {
    return this.text(exercise, 'indicacion') || exercise.instruccion;
  }

  options(exercise: BackendExercise): BackendExercise['opciones'] {
    return exercise.opciones ?? [];
  }

  partOf(exercise: BackendExercise | null | undefined): number | null {
    if (!exercise) return null;
    const part = this.meta(exercise)['parte'];
    return typeof part === 'number' ? part : null;
  }

  listen(phrase: string): void {
    this.audio.playClick();
    this.speech.speakWithOwner(this, phrase);
  }

  /** Envía la opción elegida como respuesta del guía (modo selección). */
  choose(optionId: string): void {
    this.audio.playClick();
    this.submitChoice(optionId);
  }

  /** Registra el intento de la opción dada; `oral` indica que salió de una respuesta por voz aprobada. */
  private submitChoice(optionId: string, oral?: { similarity: number; transcription: string }): void {
    const exercise = this.currentExercise();
    if (!exercise || this.isSubmitting() || this.correctOptionId()) return;
    this.isSubmitting.set(true);
    this.submissionError.set('');
    this.wrongOptionId.set(null);
    this.gameApi.submitAttempt({ ejercicio: exercise.ejercicio_id, opcion_seleccionada: optionId }).subscribe({
      next: (attempt) => {
        this.isSubmitting.set(false);
        const chosen = this.options(exercise).find((option) => option.opcion_id === optionId);
        if (attempt.completado) {
          this.correctOptionId.set(optionId);
          this.audio.playSuccess();
          try {
            confetti({ particleCount: 45, spread: 50 });
          } catch {
            /* decorativo */
          }
          const isLast = this.isLastTurn();
          this.gameService.showFeedback({
            title: isLast ? '¡ACTIVIDAD DE SPEAKING COMPLETADA!' : '¡BIEN HECHO!',
            message: oral
              ? `Coincidencia: ${this.formatScore(oral.similarity)}%. ${
                oral.transcription ? `El modelo transcribió: “${oral.transcription}”. ` : ''
              }${chosen?.explicacion_es ?? ''}`.trim()
              : chosen?.explicacion_es || '¡Correcto! Elegiste la respuesta adecuada.',
            englishPhrase: chosen?.texto,
            isSuccess: true,
            primaryActionLabel: isLast ? 'CONTINUAR ➔' : 'SIGUIENTE ▶',
            tipLabel: isLast ? 'Resumen:' : 'Siguiente paso:',
            tip: isLast
              ? '¡Has respondido a todos los turistas de este nivel!'
              : 'Tu respuesta quedó guardada. Escucha lo que dice el siguiente turista.',
            onContinue: () => this.advanceTurn(),
          });
        } else {
          this.wrongOptionId.set(optionId);
          this.audio.playError();
          const feedback = attempt.retroalimentaciones?.[0]?.mensaje_es || chosen?.explicacion_es;
          this.gameService.showFeedback({
            title: 'REINTENTO NECESARIO',
            message: feedback || 'Esa no es la respuesta correcta. Escucha de nuevo al turista e inténtalo otra vez.',
            englishPhrase: chosen?.texto,
            isSuccess: false,
            tip: 'Lee de nuevo lo que dice el turista y elige otra respuesta.',
            onRetry: () => this.wrongOptionId.set(null),
          });
        }
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.audio.playError();
        this.submissionError.set(this.gameApi.getErrorMessage(error));
      },
    });
  }

  advanceTurn(): void {
    if (this.isLastTurn()) {
      this.completedActivity.emit();
      return;
    }
    const current = this.currentExercise();
    const next = this.oralExercises()[this.currentIndex() + 1];
    this.currentIndex.update((index) => index + 1);
    this.resetTurnState();
    const changesPart = this.partOf(current) !== null && this.partOf(current) !== this.partOf(next);
    if (changesPart && this.config.speaking.intermissionLines.length) {
      this.phase.set('intermission');
    }
  }

  endIntermission(): void {
    this.phase.set('turns');
  }

  close(): void {
    this.speech.cancel(this);
    this.recorder.cancel();
    this.isRecording.set(false);
    this.closed.emit();
  }
}
