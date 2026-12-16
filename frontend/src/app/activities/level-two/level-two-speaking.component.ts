import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameService } from '../../services/game.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { EXTERIOR_ASSETS, LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { QuestService } from '../../services/quest.service';
import confetti from 'canvas-confetti';

const LEVEL_TWO_PHRASE_HELPERS: Record<string, { phonetic: string; es: string }> = {
  leo: {
    phonetic: 'ai re-kuh-MEND VI-zi-ting thuh LOH-kuhl FARM-haus',
    es: 'Te recomiendo visitar la granja local.',
  },
  emma: {
    phonetic: 'ai re-kuh-MEND STO-ping bai thuh MAR-ket.',
    es: 'Te recomiendo pasar por el mercado.',
  },
  daniel: {
    phonetic: 'aid re-kuh-MEND VI-zi-ting thuh LOH-kuhl park.',
    es: 'Te recomendaría visitar el parque local.',
  },
  sophie: {
    phonetic: 'aid re-kuh-MEND GOH-ing too thuh LOH-kuhl taun skwer',
    es: 'Te recomendaría ir a la plaza del pueblo local.',
  },
  mateo: {
    phonetic: 'aid re-kuh-MEND GOH-ing too thuh VYOO-point.',
    es: 'Te recomendaría ir al mirador.',
  },
};

@Component({
  selector: 'app-level-two-speaking-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  template: `
    <div
      class="lvl1-backdrop"
      *ngIf="open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="l2-speaking-title">
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + bgUrl + ')'"></div>

      <div class="lvl1-shell sp-shell animate-float">
        <div class="lvl1-banner">
          <div class="banner-left">
            <div class="guide-portrait-frame">
              <img [src]="guiaPortrait" alt="Guía" class="guide-mini-avatar" />
            </div>
            <div class="banner-titles">
              <span class="lvl1-banner-pill">ACTIVIDAD 4 • ITINERARIO DEL GRUPO</span>
              <h3 id="l2-speaking-title">Speaking • Tú eres el Guía</h3>
            </div>
          </div>
          <button
            type="button"
            class="lvl1-close-btn"
            [disabled]="isSubmitting() || isStartingRecording()"
            (click)="close()"
            aria-label="Cerrar actividad">
            ✕
          </button>
        </div>

        <div class="lvl1-body sp-body">
          <app-level-two-dialogue-panel
            *ngIf="phase() === 'before'"
            [lines]="dialogues.beforeStart"
            finishLabel="Comenzar turnos ▶"
            (completed)="startTurns()">
          </app-level-two-dialogue-panel>

          <ng-container *ngIf="phase() === 'turns'">
            <p class="l2-empty" *ngIf="oralExercises().length === 0">
              No se encontraron los ejercicios orales del Nivel 2 en el backend.
            </p>

            <ng-container *ngIf="currentExercise() as ex">
              <div class="progress-header">
                <span class="step-counter">Frase {{ currentIndex() + 1 }} de {{ oralExercises().length }}</span>
                <div class="steps-row" *ngIf="oralExercises().length > 0">
                  <span
                    *ngFor="let item of oralExercises(); let i = index"
                    class="step-pill"
                    [class.active]="currentIndex() === i"
                    [class.done]="i < currentIndex()">
                  </span>
                </div>
                <span class="traveler-pill">{{ currentTravelerName(ex) }}</span>
              </div>

              <div class="traveler-card">
                <div class="traveler-portrait-frame">
                  <img
                    class="traveler-portrait"
                    [src]="currentTravelerImage(ex)"
                    [alt]="currentTravelerName(ex)">
                </div>
                <div>
                  <span class="shot-badge">{{ currentTravelerName(ex) }} pregunta</span>
                  <p>“{{ currentTravelerPreference(ex) }}”</p>
                </div>
              </div>

              <div class="phrase-card">
                <span class="phrase-context">Tu recomendación como guía</span>
                <h2 class="phrase-en">“{{ currentTargetPhrase(ex) }}”</h2>
                <div class="phrase-meta">
                  <span class="phrase-phonetic">[{{ currentTargetPhonetic(ex) }}]</span>
                  <span class="phrase-es">{{ currentTargetSpanish(ex) }}</span>
                </div>
                <button
                  type="button"
                  class="listen-pill-btn"
                  [disabled]="isRecording() || isStartingRecording() || isSubmitting()"
                  (click)="listen(currentTargetPhrase(ex))">
                  <span>🔊 Escuchar Modelo</span>
                </button>
              </div>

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
                  Pronuncia claramente en inglés tu recomendación para {{ currentTravelerName(ex) }}.
                </span>
              </div>

              <div
                class="evaluation-result"
                *ngIf="evaluationResult() as result"
                [class.passed]="result.passed"
                [class.failed]="!result.passed"
                role="status">
                <strong>
                  {{ result.passed ? '¡Aprobado!' : 'Aún no alcanza el mínimo' }}
                  • Coincidencia: {{ result.similarity | number:'1.0-2' }}%
                </strong>
                <span *ngIf="result.transcription">Se transcribió: “{{ result.transcription }}”</span>
                <span *ngIf="!result.passed">💡 Consejo: Escucha el audio modelo con "🔊 Escuchar Modelo" y pronuncia la frase completa con claridad.</span>
                <div *ngIf="result.passed" class="next-turn-wrap">
                  <button
                    type="button"
                    class="listen-pill-btn next-turn-btn"
                    (click)="advanceTurn()">
                    {{ isLastTurn() ? 'Ver cierre del nivel ▶' : 'Siguiente viajero ▶' }}
                  </button>
                </div>
              </div>

              <div class="l2-feedback l2-feedback-error" *ngIf="submissionError()" role="alert">
                {{ submissionError() }}
              </div>
            </ng-container>
          </ng-container>

          <ng-container *ngIf="phase() === 'completed'">
            <app-level-two-dialogue-panel
              [lines]="dialogues.completed"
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
    .sp-shell {
      max-width: 520px;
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

    .l2-empty {
      margin: 0;
      padding: 12px;
      border-radius: 14px;
      background: #fef2f2;
      color: #991b1b;
      font-weight: 700;
      text-align: center;
    }

    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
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

    .traveler-pill {
      font-size: 11px;
      font-weight: 900;
      padding: 2px 10px;
      border-radius: 999px;
      background: #e0f2fe;
      border: 1.5px solid #bae6fd;
      color: #0369a1;
    }

    .traveler-card {
      display: flex;
      gap: 12px;
      align-items: center;
      background: #fffcf5;
      border: 2.5px solid #f5dfc0;
      border-radius: 18px;
      padding: 10px 14px;
    }

    .traveler-portrait-frame {
      width: 64px;
      aspect-ratio: 1204 / 1504;
      flex: 0 0 auto;
      border-radius: 14px;
      background: linear-gradient(180deg, #fff7ed 0%, #ffedd5 100%);
      border: 2px solid #fed7aa;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      overflow: hidden;
      padding: 4px;
    }

    .traveler-portrait {
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 2px 3px rgba(15, 23, 42, 0.2));
    }

    .shot-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #9a3412;
      background: #ffedd5;
      border: 1.5px solid #fed7aa;
      padding: 2px 8px;
      border-radius: 999px;
      margin-bottom: 4px;
    }

    .traveler-card p {
      margin: 2px 0 0;
      font-size: 13px;
      font-weight: 700;
      color: #334155;
    }

    .phrase-card {
      background: #ffffff;
      border: 3px solid #f5dfc0;
      border-bottom: 5px solid #e7cba3;
      border-radius: 22px;
      padding: 14px 16px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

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
      margin: 2px 0 0;
      font-size: 18px;
      font-weight: 900;
      color: #1e293b;
      line-height: 1.25;
    }

    .phrase-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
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

      &:hover:not(:disabled) {
        transform: translateY(-1px);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .next-turn-btn {
      background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
      border-color: #dcfce7;
      box-shadow: 0 3px 0 #15803d;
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

      &:hover:not(.recording):not(:disabled) {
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

    .next-turn-wrap {
      margin-top: 6px;
    }

    .l2-feedback-error {
      border-radius: 14px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 800;
      text-align: center;
      background: #fee2e2;
      color: #991b1b;
      border: 2px solid #fca5a5;
    }
  `],
})
export class LevelTwoSpeakingModalComponent implements OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly recorder = inject(AudioRecorderService);
  private readonly speech = inject(SpeechService);
  private readonly audio = inject(AudioSynthesisService);
  private readonly questService = inject(QuestService);
  private readonly gameService = inject(GameService);

  @Input() open = false;
  @Input() skipDialoguePhases = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly dialogues = levelTwoDialogues.itinerarySpeakingActivity;
  readonly guiaPortrait = EXTERIOR_ASSETS.guiaPortrait;
  readonly bgUrl = LEVEL_TWO_ASSETS.backgrounds.reception;
  readonly phase = signal<'before' | 'turns' | 'completed'>('before');
  readonly currentIndex = signal(0);
  readonly isRecording = signal(false);
  readonly isStartingRecording = signal(false);
  readonly isSubmitting = signal(false);
  readonly submissionError = signal('');
  readonly evaluationResult = signal<{
    similarity: number;
    transcription: string;
    passed: boolean;
  } | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.questService.levelTwoStage.set('group');
      this.questService.levelTwoCameraShot.set('general');
      this.phase.set(this.skipDialoguePhases ? 'turns' : 'before');
      this.currentIndex.set(0);
      this.isRecording.set(false);
      this.isStartingRecording.set(false);
      this.isSubmitting.set(false);
      this.submissionError.set('');
      this.evaluationResult.set(null);
    } else if (changes['open']?.previousValue) {
      this.speech.cancel(this);
    }
  }

  startTurns(): void {
    this.questService.levelTwoCameraShot.set('medium');
    this.phase.set('turns');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && !this.isSubmitting() && !this.isStartingRecording()) {
      this.close();
    }
  }

  oralExercises(): BackendExercise[] {
    return (this.gameApi.levelTwo()?.ejercicios ?? [])
      .filter((exercise) => exercise.tipo === 'ORAL' && exercise.obligatorio)
      .sort((a, b) => a.orden - b.orden);
  }

  currentExercise(): BackendExercise | null {
    return this.oralExercises()[this.currentIndex()] ?? null;
  }

  isLastTurn(): boolean {
    return this.currentIndex() >= this.oralExercises().length - 1;
  }

  currentTravelerName(exercise: BackendExercise): string {
    const meta = exercise.contenido as Record<string, unknown>;
    if (typeof meta?.['viajero'] === 'string') {
      return meta['viajero'];
    }
    return this.dialogues.travelerPrompts[this.currentIndex()]?.traveler ?? 'Viajero';
  }

  currentTravelerImage(exercise: BackendExercise): string {
    const traveler = this.currentTravelerName(exercise).toLowerCase();
    const images: Record<string, string> = {
      leo: LEVEL_TWO_ASSETS.tourists.leo,
      emma: LEVEL_TWO_ASSETS.tourists.emma,
      daniel: LEVEL_TWO_ASSETS.tourists.daniel,
      sophie: LEVEL_TWO_ASSETS.tourists.sophie,
      mateo: LEVEL_TWO_ASSETS.tourists.mateo,
    };
    return images[traveler] ?? '';
  }

  currentTravelerPreference(exercise: BackendExercise): string {
    const meta = exercise.contenido as Record<string, unknown>;
    if (typeof meta?.['preferencia'] === 'string') {
      return meta['preferencia'];
    }
    return this.dialogues.travelerPrompts[this.currentIndex()]?.preference ?? '';
  }

  currentTargetPhrase(exercise: BackendExercise): string {
    return exercise.frases_objetivo?.[0] ?? exercise.enunciado;
  }

  currentTargetPhonetic(exercise: BackendExercise): string {
    const meta = exercise.contenido as Record<string, unknown>;
    if (typeof meta?.['fonetica'] === 'string' && meta['fonetica'].trim()) {
      return meta['fonetica'].trim();
    }
    const traveler = this.currentTravelerName(exercise).toLowerCase();
    return LEVEL_TWO_PHRASE_HELPERS[traveler]?.phonetic ?? this.currentTargetPhrase(exercise);
  }

  currentTargetSpanish(exercise: BackendExercise): string {
    const meta = exercise.contenido as Record<string, unknown>;
    if (typeof meta?.['traduccion'] === 'string' && meta['traduccion'].trim()) {
      return meta['traduccion'].trim();
    }
    const traveler = this.currentTravelerName(exercise).toLowerCase();
    return LEVEL_TWO_PHRASE_HELPERS[traveler]?.es ?? '';
  }

  listen(phrase: string): void {
    this.audio.playClick();
    this.speech.speakWithOwner(this, phrase);
  }

  async startRecording(): Promise<void> {
    if (this.isSubmitting() || this.isRecording() || this.isStartingRecording()) return;
    this.isStartingRecording.set(true);
    this.submissionError.set('');
    this.evaluationResult.set(null);
    try {
      await this.recorder.start();
      this.isRecording.set(true);
    } catch (error) {
      this.submissionError.set(
        error instanceof Error ? error.message : 'No se pudo acceder al micrófono.',
      );
    } finally {
      this.isStartingRecording.set(false);
    }
  }

  async stopRecording(): Promise<void> {
    if (this.isSubmitting() || !this.isRecording()) return;
    const exercise = this.currentExercise();
    if (!exercise) {
      this.recorder.cancel();
      this.isRecording.set(false);
      this.submissionError.set('El backend no tiene configurada esta frase.');
      return;
    }

    this.isSubmitting.set(true);
    this.isRecording.set(false);
    try {
      const audio = await this.recorder.stop();
      this.gameApi.evaluateSpeech(exercise.ejercicio_id, audio).subscribe({
        next: (result) => {
          this.isSubmitting.set(false);
          const rawSimilarity = Number(result.puntuacion_coincidencia);
          const similarity = Number.isFinite(rawSimilarity) ? rawSimilarity : 0;
          this.evaluationResult.set({
            similarity,
            transcription: result.transcripcion,
            passed: result.completado,
          });
          const targetPhrase = this.currentTargetPhrase(exercise);
          const similarityLabel = new Intl.NumberFormat('es-ES', {
            maximumFractionDigits: 2,
          }).format(similarity);
          if (result.completado) {
            this.audio.playSuccess();
            try {
              confetti({ particleCount: 45, spread: 50 });
            } catch {}
            const isLast = this.isLastTurn();
            this.gameService.showFeedback({
              title: isLast
                ? '¡ACTIVIDAD DE SPEAKING COMPLETADA!'
                : `¡BIEN HECHO! • Turno de ${this.currentTravelerName(exercise)}`,
              message: `Coincidencia: ${similarityLabel}%. ${
                result.transcripcion ? `Se transcribió: “${result.transcripcion}”.` : ''
              }`,
              englishPhrase: targetPhrase,
              isSuccess: true,
              primaryActionLabel: isLast ? 'CONTINUAR ➔' : 'SIGUIENTE VIAJERO ▶',
              tipLabel: isLast ? 'Resumen:' : 'Siguiente paso:',
              tip: isLast
                ? '¡Has recomendado el itinerario perfecto para los cinco viajeros!'
                : 'Tu recomendación quedó guardada. Continúa con el siguiente viajero.',
              onContinue: () => this.advanceTurn(),
            });
          } else {
            this.audio.playError();
            this.gameService.showFeedback({
              title: 'REINTENTO NECESARIO',
              message: `La coincidencia fue ${similarityLabel}%. Necesitas al menos 50% para aprobar. ${
                result.transcripcion
                  ? `Se transcribió: “${result.transcripcion}”.`
                  : 'No se reconoció una frase; habla con claridad e inténtalo de nuevo.'
              }`,
              englishPhrase: targetPhrase,
              isSuccess: false,
              tip: 'Revisa la guía de pronunciación, escucha la frase modelo y vuelve a grabar.',
              onRetry: () => {
                this.evaluationResult.set(null);
                this.submissionError.set('');
              },
            });
          }
        },
        error: (error: unknown) => {
          this.isSubmitting.set(false);
          this.audio.playError();
          this.submissionError.set(this.gameApi.getErrorMessage(error));
        },
      });
    } catch (error) {
      this.isSubmitting.set(false);
      this.submissionError.set(
        error instanceof Error ? error.message : 'No se pudo procesar la grabación.',
      );
    }
  }

  advanceTurn(): void {
    if (!this.isLastTurn()) {
      this.currentIndex.update((index) => index + 1);
      this.evaluationResult.set(null);
      this.submissionError.set('');
      return;
    }
    this.questService.levelTwoCameraShot.set('general');
    if (this.skipDialoguePhases) {
      this.completedActivity.emit();
      return;
    }
    this.phase.set('completed');
  }

  close(): void {
    this.recorder.cancel();
    this.questService.levelTwoCameraShot.set('general');
    this.closed.emit();
  }

  finishActivity(): void {
    this.questService.levelTwoCameraShot.set('general');
    this.completedActivity.emit();
  }
}
