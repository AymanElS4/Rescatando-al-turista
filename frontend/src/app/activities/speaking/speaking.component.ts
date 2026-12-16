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
  template: `
    <div class="lvl1-backdrop" *ngIf="isOpen()">
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + bgUrl + ')'"></div>

      <div class="lvl1-shell sp-shell animate-float">
        <!-- Warm Orange Cartoon Banner Header -->
        <div class="lvl1-banner">
          <div class="banner-left">
            <div class="guide-portrait-frame">
              <img [src]="guiaPortrait" alt="Guía" class="guide-mini-avatar" />
            </div>
            <div class="banner-titles">
              <span class="lvl1-banner-pill">
                {{ isCuscoStage() ? 'ACTIVIDAD 4 • CUSCO FRÍO Y LLUVIOSO' : 'ACTIVIDAD 4 • LIMA CÁLIDA' }}
              </span>
              <h3>Speaking • Tú eres el Guía</h3>
            </div>
          </div>
          <button type="button" class="lvl1-close-btn" [disabled]="isSubmitting() || isStartingRecording()" (click)="close()" title="Cerrar">✕</button>
        </div>

        <div class="lvl1-body sp-body">
          <!-- Step Progress Pills -->
          <div class="progress-header">
            <span class="step-counter">Frase {{ currentIndex() + 1 }} de {{ phrases().length }}</span>
            <div class="steps-row">
              <span
                *ngFor="let p of phrases(); let i = index"
                class="step-pill"
                [class.active]="currentIndex() === i"
                [class.done]="i < currentIndex()">
              </span>
            </div>
          </div>

          <!-- Centered Phrase Card -->
          <div class="phrase-card">
            <span class="phrase-context">{{ currentPhrase.context }}</span>
            <h2 class="phrase-en">"{{ currentPhrase.en }}"</h2>
            <div class="phrase-meta">
              <span class="phrase-phonetic">[{{ currentPhrase.phonetic }}]</span>
              <span class="phrase-es">{{ currentPhrase.es }}</span>
            </div>

            <button
              type="button"
              class="listen-pill-btn"
              [disabled]="isRecording() || isStartingRecording() || isSubmitting()"
              (click)="listen()">
              <span>🔊 Escuchar Modelo</span>
            </button>
          </div>

          <!-- Mic Practice Trigger -->
          <div class="speaking-area">
            <button
              *ngIf="!isRecording()"
              type="button"
              class="mic-cartoon-btn"
              [disabled]="isSubmitting() || isStartingRecording()"
              (click)="startRecording()">
              <span class="mic-icon">🎤</span>
              <span class="mic-label">
                {{
                  isSubmitting()
                    ? 'Evaluando tu pronunciación…'
                    : (isStartingRecording() ? 'Preparando el micrófono…' : 'Tocar para Hablar (Guía)')
                }}
              </span>
            </button>
            <button
              *ngIf="isRecording()"
              type="button"
              class="mic-cartoon-btn recording"
              (click)="stopRecording()">
              <span class="mic-icon">⏹️</span>
              <span class="mic-label">Terminar grabación y evaluar</span>
              <span class="wave-bars" aria-hidden="true">
                <i></i><i></i><i></i><i></i>
              </span>
            </button>
            <span class="recording-hint" *ngIf="isRecording()">
              {{ isCuscoStage()
                ? 'Pronuncia claramente en inglés una recomendación para el clima frío y lluvioso.'
                : 'Pronuncia claramente en inglés una recomendación para el clima cálido.' }}
            </span>
            <div
              class="evaluation-result"
              *ngIf="evaluationResult() as result"
              [class.passed]="result.passed"
              role="status">
              <strong>
                {{ result.passed ? '¡Aprobado!' : 'Aún no alcanza el mínimo' }}
                • Coincidencia: {{ result.similarity | number:'1.0-2' }}%
              </strong>
              <span *ngIf="result.transcription">
                Se transcribió: “{{ result.transcription }}”
              </span>
              <span *ngIf="!result.passed">
                Necesitas al menos 50% de similitud. Inténtalo otra vez.
              </span>
            </div>
            <span class="recording-hint" *ngIf="submissionError()" role="alert">
              {{ submissionError() }}
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .sp-shell {
      max-width: 500px;
    }

    .banner-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .guide-portrait-frame {
      width: 50px;
      height: 50px;
      border-radius: 16px;
      border: 3px solid #f5dfc0;
      background: #ffffff;
      overflow: hidden;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 3px 8px rgba(124, 45, 18, 0.25);

      .guide-mini-avatar {
        width: 92%;
        height: 92%;
        object-fit: contain;
        object-position: bottom center;
      }
    }

    .banner-titles {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 3px;
    }

    .sp-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .progress-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .step-counter {
      font-size: 11px;
      font-weight: 900;
      color: #9a3412;
      background: #ffedd5;
      border: 1.5px solid #fed7aa;
      border-radius: 999px;
      padding: 2px 10px;
    }

    .steps-row {
      display: flex;
      align-items: center;
      gap: 6px;

      .step-pill {
        width: 18px;
        height: 8px;
        border-radius: 999px;
        background: #e2e8f0;
        transition: all 0.15s ease;

        &.active {
          width: 28px;
          background: #f97316;
        }

        &.done {
          background: #22c55e;
        }
      }
    }

    .phrase-card {
      background: #ffffff;
      border: 3px solid #f5dfc0;
      border-bottom: 5px solid #e7cba3;
      border-radius: 22px;
      padding: 16px 16px 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;

      .phrase-context {
        font-size: 10.5px;
        font-weight: 900;
        color: #0284c7;
        background: #e0f2fe;
        border: 1.5px solid #bae6fd;
        border-radius: 999px;
        padding: 2px 10px;
        text-transform: uppercase;
      }

      .phrase-en {
        font-size: 19px;
        font-weight: 900;
        color: #1e293b;
        margin: 2px 0 0;
        line-height: 1.25;
      }

      .phrase-meta {
        display: flex;
        flex-direction: column;
        gap: 3px;
        align-items: center;
      }

      .phrase-phonetic {
        font-size: 12px;
        font-weight: 700;
        color: #9a3412;
        background: #fff7ed;
        border: 1.5px solid #fed7aa;
        border-radius: 10px;
        padding: 2px 10px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      }

      .phrase-es {
        font-size: 12.5px;
        font-weight: 600;
        color: #475569;
        font-style: italic;
      }
    }

    .listen-pill-btn {
      margin-top: 2px;
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
      border: 3px solid #e0f2fe;
      box-shadow: 0 3px 0 #0369a1;
      color: #ffffff;
      padding: 7px 18px;
      border-radius: 999px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 900;
      cursor: pointer;
      transition: transform 0.12s ease;

      &:hover {
        transform: translateY(-1px);
      }

    }

    .speaking-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .mic-cartoon-btn {
      width: 100%;
      padding: 13px 18px;
      border-radius: 999px;
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 45%, #f97316 100%);
      border: 4px solid #f5dfc0;
      box-shadow: 0 4px 0 #c2410c, 0 8px 18px rgba(15, 23, 42, 0.22);
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(124, 45, 18, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-family: inherit;
      font-weight: 900;
      font-size: 15px;
      cursor: pointer;
      transition: transform 0.12s ease;

      &:hover:not(.recording) {
        transform: translateY(-2px);
      }

      &:disabled {
        cursor: wait;
        opacity: 0.8;
      }

      &.recording {
        background: linear-gradient(180deg, #f87171 0%, #dc2626 100%);
        box-shadow: 0 4px 0 #991b1b, 0 8px 18px rgba(220, 38, 38, 0.35);
        animation: pulseRecord 0.9s infinite alternate;
      }

      .mic-icon {
        font-size: 20px;
      }
    }

    .wave-bars {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      height: 16px;

      i {
        display: block;
        width: 3px;
        height: 8px;
        border-radius: 999px;
        background: #ffffff;
        animation: waveBounce 0.55s ease-in-out infinite alternate;

        &:nth-child(2) { animation-delay: 0.12s; }
        &:nth-child(3) { animation-delay: 0.24s; }
        &:nth-child(4) { animation-delay: 0.36s; }
      }
    }

    @keyframes waveBounce {
      0% { height: 5px; }
      100% { height: 16px; }
    }

    @keyframes pulseRecord {
      0% { transform: scale(1); }
      100% { transform: scale(1.02); }
    }

    .recording-hint {
      font-size: 11.5px;
      color: #dc2626;
      font-weight: 800;
      text-align: center;
    }

    .evaluation-result {
      display: flex;
      flex-direction: column;
      gap: 5px;
      width: 100%;
      padding: 10px 14px;
      border: 2px solid #fca5a5;
      border-radius: 14px;
      background: #fef2f2;
      color: #991b1b;
      font-size: 12px;
      text-align: center;

      &.passed {
        border-color: #86efac;
        background: #f0fdf4;
        color: #166534;
      }

      strong {
        font-size: 13px;
      }
    }
  `]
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
