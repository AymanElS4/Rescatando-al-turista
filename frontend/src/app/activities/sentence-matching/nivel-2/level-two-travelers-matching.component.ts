import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../../services/game-api.service';
import { AudioSynthesisService } from '../../../services/audio.service';
import { GameService } from '../../../services/game.service';
import { levelTwoDialogues } from '../../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from '../../level-two/level-two-dialogue-panel.component';
import { LEVEL_TWO_ASSETS } from '../../../utils/assets.constants';
import { QuestService } from '../../../services/quest.service';

@Component({
  selector: 'app-level-two-travelers-matching-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  templateUrl: './level-two-travelers-matching.component.html',
  styleUrl: './level-two-travelers-matching.component.scss'
})
export class LevelTwoTravelersMatchingModalComponent implements OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly audio = inject(AudioSynthesisService);
  private readonly questService = inject(QuestService);
  private readonly gameService = inject(GameService);

  @Input() open = false;
  @Input() skipDialoguePhases = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly dialogues = levelTwoDialogues.receptionTravelersActivity;
  readonly bgUrl = LEVEL_TWO_ASSETS.backgrounds.reception;
  readonly travelerPortraits = [
    { name: 'Leo', image: LEVEL_TWO_ASSETS.tourists.leo },
    { name: 'Emma', image: LEVEL_TWO_ASSETS.tourists.emma },
    { name: 'Daniel', image: LEVEL_TWO_ASSETS.tourists.daniel },
    { name: 'Sophie', image: LEVEL_TWO_ASSETS.tourists.sophie },
    { name: 'Mateo', image: LEVEL_TWO_ASSETS.tourists.mateo },
  ];
  readonly phase = signal<'intro_reception' | 'intro_group' | 'matching' | 'completed'>('intro_reception');
  readonly selectedTravelerId = signal<string | null>(null);
  readonly pairings = signal<Record<string, string>>({});
  readonly isSubmitting = signal(false);
  readonly feedbackMessage = signal('');
  readonly tipMessage = signal('');
  private wrongAttempts = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.questService.levelTwoStage.set(this.skipDialoguePhases ? 'group' : 'reception');
      this.questService.levelTwoCameraShot.set('general');
      this.phase.set(this.skipDialoguePhases ? 'matching' : 'intro_reception');
      this.selectedTravelerId.set(null);
      this.pairings.set({});
      this.isSubmitting.set(false);
      this.feedbackMessage.set('');
      this.tipMessage.set('');
      this.wrongAttempts = 0;
    }
  }

  advanceToGroupIntro(): void {
    this.questService.levelTwoStage.set('group');
    this.phase.set('intro_group');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.close();
    }
  }

  exercise(): BackendExercise | null {
    return this.gameApi.levelTwoExerciseByType('UNIR_CON_LINEAS', 2);
  }

  travelers(exercise: BackendExercise) {
    return (exercise.unir_lineas?.elementos ?? [])
      .filter((item) => item.categoria === 'PERSONAJE')
      .sort((a, b) => a.orden - b.orden);
  }

  countries(exercise: BackendExercise) {
    return (exercise.unir_lineas?.elementos ?? [])
      .filter((item) => item.categoria === 'PAIS')
      .sort((a, b) => a.contenido.localeCompare(b.contenido));
  }

  travelerImage(name: string): string {
    const traveler = this.travelerPortraits.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    );
    return traveler?.image ?? '';
  }

  selectTraveler(travelerId: string): void {
    this.selectedTravelerId.set(travelerId);
    this.feedbackMessage.set('');
  }

  assignCountry(countryId: string): void {
    const travelerId = this.selectedTravelerId();
    if (!travelerId) return;

    this.pairings.update((current) => {
      const next = { ...current };
      for (const [key, val] of Object.entries(next)) {
        if (val === countryId) {
          delete next[key];
        }
      }
      next[travelerId] = countryId;
      return next;
    });
    this.selectedTravelerId.set(null);
    this.feedbackMessage.set('');
  }

  pairedCount(): number {
    return Object.keys(this.pairings()).length;
  }

  pairedCountryName(exercise: BackendExercise, travelerId: string): string | null {
    const countryId = this.pairings()[travelerId];
    if (!countryId) return null;
    return this.countries(exercise).find((c) => c.elemento_id === countryId)?.contenido ?? null;
  }

  isCountryAssigned(countryId: string): boolean {
    return Object.values(this.pairings()).includes(countryId);
  }

  clearPairings(): void {
    this.pairings.set({});
    this.selectedTravelerId.set(null);
    this.feedbackMessage.set('');
  }

  submitMatchings(exercise: BackendExercise): void {
    if (this.isSubmitting()) return;
    const travelers = this.travelers(exercise);
    const sentences = [...(exercise.unir_lineas?.enunciados ?? [])].sort((a, b) => a.orden - b.orden);
    if (travelers.length !== sentences.length) {
      this.feedbackMessage.set('Configuración incompleta de enunciados en el backend.');
      return;
    }

    const currentPairings = this.pairings();
    const responses = travelers.map((traveler, index) => ({
      enunciado_union_id: sentences[index].enunciado_union_id,
      personaje: traveler.elemento_id,
      pais: currentPairings[traveler.elemento_id],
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
          if (this.skipDialoguePhases) {
            this.completedActivity.emit();
          } else {
            this.phase.set('completed');
          }
          return;
        }
        this.audio.playError();
        const scriptMsg = this.dialogues.incorrectMessages[
          this.wrongAttempts % this.dialogues.incorrectMessages.length
        ];
        const tip = 'Leo (Brazil), Emma (Japan), Daniel (Peru), Sophie (Germany), Mateo (Mexico).';
        this.wrongAttempts++;
        this.feedbackMessage.set(scriptMsg);
        this.tipMessage.set(`Consejo: ${tip}`);
        this.gameService.showFeedback({
          title: '¡Revisa las nacionalidades!',
          message: scriptMsg,
          tip,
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

  finishActivity(): void {
    this.completedActivity.emit();
  }
}
