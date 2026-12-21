import { Component, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { SPEAKING_CUSCO_PHRASES, SPEAKING_LIMA_PHRASES } from '../../data/activities.data';
import { SpeakingPhrase } from '../../models/activities.models';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { GameApiService } from '../../services/game-api.service';
import { EXTERIOR_ASSETS } from '../../utils/assets.constants';
import confetti from 'canvas-confetti';

@Component({
  selector: 'app-speaking-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './speaking.component.html',
  styleUrl: './speaking.component.scss'
})
export class SpeakingModalComponent implements OnDestroy {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);
  private recorder = inject(AudioRecorderService);
  private gameApi = inject(GameApiService);

  public activeModal = this.questService.activeActivityModal;
  public guiaPortrait = EXTERIOR_ASSETS.guiaPortrait;
  public bgUrl = EXTERIOR_ASSETS.taxiBg;

  public isCuscoStage = computed(() =>
    this.activeModal() === 'listening_speaking_cusco',
  );
  public isOpen = computed(() =>
    this.activeModal() === 'listening_speaking' || this.isCuscoStage(),
  );
  public phrases = computed(() =>
    (this.isCuscoStage() ? SPEAKING_CUSCO_PHRASES : SPEAKING_LIMA_PHRASES)
      .slice(0, 1),
  );

  public currentIndex = signal(0);
  public isRecording = signal(false);
  public isStartingRecording = signal(false);
  public isSubmitting = signal(false);
  public submissionError = signal('');
  public evaluationResult = signal<{
    similarity: number;
    transcription: string;
    passed: boolean;
  } | null>(null);
  private firstCompletionInSession = false;

  constructor() {
    effect(() => {
      const modal = this.activeModal();
      if (modal === 'listening_speaking' || modal === 'listening_speaking_cusco') {
        this.currentIndex.set(0);
        this.isRecording.set(false);
        this.isStartingRecording.set(false);
        this.submissionError.set('');
        this.evaluationResult.set(null);
        this.firstCompletionInSession = untracked(() => {
          const resetAtValue = this.gameApi.progress()?.fecha_reinicio;
          const resetAt = resetAtValue ? Date.parse(resetAtValue) : 0;
          return !this.oralExercises.length ||
            !this.oralExercises.every((exercise) =>
              this.gameApi.attempts().some((attempt) =>
                attempt.ejercicio === exercise.ejercicio_id &&
                attempt.completado &&
                (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
              ),
            );
        });
      } else {
        this.speech.cancel(this);
      }
    });
  }

  get currentPhrase(): SpeakingPhrase {
    const list = this.phrases();
    const phrase = list[Math.min(this.currentIndex(), list.length - 1)];
    const backendText = this.currentExercise()?.frases_objetivo?.[0] ??
      this.currentExercise()?.enunciado;
    return backendText
      ? { ...phrase, en: backendText }
      : phrase;
  }

  public listen(): void {
    this.audio.playClick();
    this.speech.speakWithOwner(this, this.currentPhrase.en);
  }

  private get oralExercises() {
    return (this.gameApi.level()?.ejercicios ?? [])
      .filter((exercise) => exercise.tipo === 'ORAL' && exercise.obligatorio)
      .sort((left, right) => left.orden - right.orden);
  }

  private currentExercise() {
    return this.oralExercises[this.isCuscoStage() ? 1 : 0] ?? null;
  }

  public async startRecording(): Promise<void> {
    if (this.isSubmitting() || this.isRecording() || this.isStartingRecording()) return;
    this.isStartingRecording.set(true);
    this.evaluationResult.set(null);
    this.submissionError.set('');
    try {
      await this.recorder.start();
      this.isRecording.set(true);
    } catch (error) {
      this.submissionError.set(error instanceof Error
        ? error.message
        : 'No se pudo acceder al micrófono.');
    } finally {
      this.isStartingRecording.set(false);
    }
  }

  public async stopRecording(): Promise<void> {
    if (this.isSubmitting() || !this.isRecording()) return;
    const exercise = this.currentExercise();
    if (!exercise) {
      this.recorder.cancel();
      this.isRecording.set(false);
      this.submissionError.set('El backend no tiene configurada esta frase de pronunciación.');
      return;
    }

    this.isSubmitting.set(true);
    this.isRecording.set(false);
    try {
      const audio = await this.recorder.stop();
      this.gameApi.evaluateSpeech(exercise.ejercicio_id, audio).subscribe({
        next: (result) => {
          this.isSubmitting.set(false);
          const similarity = Number(result.puntuacion_coincidencia);
          if (!Number.isFinite(similarity)) {
            this.audio.playError();
            this.submissionError.set('El backend devolvió una puntuación de similitud no válida.');
            return;
          }
          this.evaluationResult.set({
            similarity,
            transcription: result.transcripcion,
            passed: result.completado,
          });
          if (result.completado) {
            this.onPhrasePassed(similarity, result.transcripcion);
            return;
          }
          this.audio.playError();
          this.showRetryFeedback(similarity, result.transcripcion);
        },
        error: (error: unknown) => {
          this.isSubmitting.set(false);
          this.submissionError.set(this.gameApi.getErrorMessage(error));
        },
      });
    } catch (error) {
      this.isSubmitting.set(false);
      this.submissionError.set(error instanceof Error
        ? error.message
        : 'No se pudo procesar la grabación.');
    }
  }

  private showRetryFeedback(similarity: number, transcription: string): void {
    const similarityLabel = new Intl.NumberFormat('es-ES', {
      maximumFractionDigits: 2,
    }).format(similarity);
    this.gameService.showFeedback({
      title: 'REINTENTO NECESARIO',
      message: `La coincidencia fue ${similarityLabel}%. Necesitas al menos 50% para aprobar. ${
        transcription
          ? `El modelo transcribió: “${transcription}”.`
          : 'No se reconoció una frase; habla con claridad e inténtalo de nuevo.'
      }`,
      englishPhrase: this.currentPhrase.en,
      isSuccess: false,
      tip: 'Escucha de nuevo la frase modelo y vuelve a grabar tu respuesta.',
      onRetry: () => {
        this.evaluationResult.set(null);
        this.submissionError.set('');
      },
    });
  }

  private onPhrasePassed(similarity: number, transcription: string): void {
    this.audio.playSuccess();
    try {
      confetti({ particleCount: 45, spread: 50 });
    } catch {}

    const list = this.phrases();
    if (this.currentIndex() < list.length - 1) {
      this.currentIndex.update((index) => index + 1);
      this.listen();
      return;
    }

    const isCuscoStage = this.isCuscoStage();
    if (isCuscoStage && this.firstCompletionInSession) {
      this.playerService.addXp(200);
    }
    const similarityLabel = new Intl.NumberFormat('es-ES', {
      maximumFractionDigits: 2,
    }).format(similarity);

    this.gameService.showFeedback({
      title: isCuscoStage
        ? '¡ACTIVIDAD DE SPEAKING COMPLETADA!'
        : '¡RECOMENDACIÓN DE LIMA APROBADA!',
      message: `Coincidencia: ${similarityLabel}%. ${
        transcription ? `El modelo transcribió: “${transcription}”.` : ''
      }`,
      isSuccess: true,
      primaryActionLabel: isCuscoStage ? 'CONTINUAR' : 'CONTINUAR A CUSCO',
      ...(!isCuscoStage && {
        secondaryActionLabel: 'SALIR DE LA ACTIVIDAD',
        onSecondaryAction: () => this.closeActivity(),
      }),
      tipLabel: 'Siguiente paso:',
      tip: isCuscoStage
        ? 'Las dos recomendaciones quedaron guardadas. Continúa para escuchar la respuesta del turista.'
        : 'Tu recomendación de Lima quedó guardada. Continúa para conocer el clima de Cusco.',
      onContinue: () => {
        this.closeActivity();
        this.questService.openDialogue(
          'john',
          isCuscoStage ? 'act4_end_1' : 'act4_cusco_1',
        );
      }
    });
  }

  private closeActivity(): void {
    this.currentIndex.set(0);
    this.isRecording.set(false);
    this.recorder.cancel();
    this.questService.activeActivityModal.set('none');
    this.questService.cameraShot.set('general');
  }

  public close(): void {
    if (this.isSubmitting()) return;
    this.recorder.cancel();
    this.isRecording.set(false);
    this.speech.cancel(this);
    this.questService.activeActivityModal.set('none');
  }

  ngOnDestroy(): void {
    this.recorder.cancel();
    this.speech.cancel(this);
  }
}
