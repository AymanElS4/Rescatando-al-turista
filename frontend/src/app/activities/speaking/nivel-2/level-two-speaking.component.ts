import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../../services/game-api.service';
import { AudioRecorderService } from '../../../services/audio-recorder.service';
import { SpeechService } from '../../../services/speech.service';
import { AudioSynthesisService } from '../../../services/audio.service';
import { GameService } from '../../../services/game.service';
import { levelTwoDialogues } from '../../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from '../../level-two/level-two-dialogue-panel.component';
import { EXTERIOR_ASSETS, LEVEL_TWO_ASSETS } from '../../../utils/assets.constants';
import { QuestService } from '../../../services/quest.service';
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
  templateUrl: './level-two-speaking.component.html',
  styleUrl: './level-two-speaking.component.scss'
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
