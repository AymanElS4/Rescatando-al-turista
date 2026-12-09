import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { LEVEL_TWO_ASSETS } from '../../utils/assets.constants';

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
      <div class="lvl1-shell l2-sp-shell">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">NIVEL 2 • ACTIVIDAD 4 • SPEAKING</span>
            <h3 id="l2-speaking-title">Recomendar el Itinerario</h3>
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

        <div class="lvl1-body l2-body">
          <app-level-two-dialogue-panel
            *ngIf="phase() === 'before'"
            [lines]="dialogues.beforeStart"
            finishLabel="Comenzar turnos ▶"
            (completed)="phase.set('turns')">
          </app-level-two-dialogue-panel>

          <ng-container *ngIf="phase() === 'turns'">
            <p class="l2-empty" *ngIf="oralExercises().length === 0">
              No se encontraron los ejercicios orales del Nivel 2 en el backend.
            </p>

            <ng-container *ngIf="currentExercise() as ex">
              <div class="progress-header">
                <span class="step-counter">Turno {{ currentIndex() + 1 }} de {{ oralExercises().length }}</span>
                <span class="traveler-pill">{{ currentTravelerName(ex) }}</span>
              </div>

              <div class="traveler-card">
                <img
                  class="traveler-portrait"
                  [src]="currentTravelerImage(ex)"
                  [alt]="currentTravelerName(ex)">
                <div>
                  <strong>{{ currentTravelerName(ex) }} dice:</strong>
                  <p>“{{ currentTravelerPreference(ex) }}”</p>
                </div>
              </div>

              <div class="phrase-card">
                <span class="phrase-context">Tu recomendación como guía</span>
                <h4 class="phrase-en">“{{ currentTargetPhrase(ex) }}”</h4>
                <button
                  type="button"
                  class="l2-btn l2-btn-secondary"
                  [disabled]="isRecording() || isStartingRecording() || isSubmitting()"
                  (click)="listen(currentTargetPhrase(ex))">
                  🔊 Escuchar modelo
                </button>
              </div>

              <div class="speaking-actions">
                <button
                  *ngIf="!isRecording()"
                  type="button"
                  class="l2-btn l2-btn-primary"
                  [disabled]="isSubmitting() || isStartingRecording()"
                  (click)="startRecording()">
                  {{
                    isSubmitting()
                      ? 'Evaluando pronunciación…'
                      : (isStartingRecording() ? 'Preparando micrófono…' : '🎤 Grabar respuesta')
                  }}
                </button>
                <button
                  *ngIf="isRecording()"
                  type="button"
                  class="l2-btn l2-btn-danger"
                  (click)="stopRecording()">
                  ⏹️ Detener y evaluar
                </button>
              </div>

              <div
                class="evaluation-result"
                *ngIf="evaluationResult() as result"
                [class.passed]="result.passed"
                [class.failed]="!result.passed"
                role="status">
                <strong>
                  {{ result.passed ? '¡Turno aprobado!' : 'Inténtalo otra vez' }}
                  • Coincidencia: {{ result.similarity | number:'1.0-2' }}%
                </strong>
                <p *ngIf="result.transcription">Se transcribió: “{{ result.transcription }}”</p>
                <div *ngIf="result.passed" class="next-turn-wrap">
                  <button
                    type="button"
                    class="l2-btn l2-btn-primary"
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
    .l2-sp-shell {
      max-width: 560px;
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

    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .step-counter,
    .traveler-pill {
      font-size: 11px;
      font-weight: 900;
      padding: 3px 10px;
      border-radius: 999px;
    }

    .step-counter {
      background: #ffedd5;
      color: #9a3412;
    }

    .traveler-pill {
      background: #e0f2fe;
      color: #0369a1;
    }

    .traveler-card {
      display: flex;
      gap: 10px;
      align-items: center;
      background: #f8fafc;
      border: 2px solid #cbd5e1;
      border-radius: 16px;
      padding: 10px 12px;
    }

    .traveler-portrait {
      width: 52px;
      height: 66px;
      flex: 0 0 auto;
      object-fit: contain;
      filter: drop-shadow(0 2px 2px rgba(15, 23, 42, 0.18));
    }

    .traveler-card p {
      margin: 2px 0 0;
      font-size: 13px;
      color: #334155;
    }

    .initials-avatar {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: linear-gradient(135deg, #0284c7, #1d4ed8);
      color: #ffffff;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .phrase-card {
      background: #ffffff;
      border: 3px solid #f5dfc0;
      border-radius: 18px;
      padding: 14px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .phrase-context {
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      color: #9a3412;
    }

    .phrase-en {
      margin: 0;
      font-size: 17px;
      font-weight: 900;
      color: #1e293b;
    }

    .speaking-actions {
      display: flex;
      justify-content: center;
    }

    .l2-btn {
      border-radius: 14px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 800;
      padding: 8px 16px;
      cursor: pointer;
      border: 2px solid transparent;
    }

    .l2-btn-primary {
      background: #f97316;
      color: #ffffff;
      border-color: #c2410c;
    }

    .l2-btn-secondary {
      background: #fff7ed;
      color: #9a3412;
      border-color: #f5dfc0;
    }

    .l2-btn-danger {
      background: #dc2626;
      color: #ffffff;
      border-color: #991b1b;
    }

    .l2-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .evaluation-result {
      border-radius: 14px;
      padding: 10px 14px;
      font-size: 13px;
      text-align: center;
    }

    .evaluation-result p {
      margin: 4px 0 0;
    }

    .evaluation-result.passed {
      background: #dcfce7;
      border: 2px solid #22c55e;
      color: #14532d;
    }

    .evaluation-result.failed {
      background: #fef3c7;
      border: 2px solid #f59e0b;
      color: #78350f;
    }

    .next-turn-wrap {
      margin-top: 10px;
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

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly dialogues = levelTwoDialogues.itinerarySpeakingActivity;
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
      this.phase.set('before');
      this.currentIndex.set(0);
      this.isRecording.set(false);
      this.isStartingRecording.set(false);
      this.isSubmitting.set(false);
      this.submissionError.set('');
      this.evaluationResult.set(null);
    }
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

  listen(phrase: string): void {
    this.audio.playClick();
    this.speech.speak(phrase);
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
          const similarity = Number(result.puntuacion_coincidencia);
          this.evaluationResult.set({
            similarity: Number.isFinite(similarity) ? similarity : 0,
            transcription: result.transcripcion,
            passed: result.completado,
          });
          if (result.completado) {
            this.audio.playSuccess();
          } else {
            this.audio.playError();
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
    this.phase.set('completed');
  }

  close(): void {
    this.recorder.cancel();
    this.closed.emit();
  }

  finishActivity(): void {
    this.completedActivity.emit();
  }
}
