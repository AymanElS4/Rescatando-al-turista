import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { LEVEL_TWO_ASSETS } from '../../utils/assets.constants';

@Component({
  selector: 'app-level-two-travelers-matching-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  template: `
    <div
      class="lvl1-backdrop"
      *ngIf="open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="l2-travelers-title">
      <div class="lvl1-shell l2-shell">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">NIVEL 2 • ACTIVIDAD 2 • RECEPCIÓN</span>
            <h3 id="l2-travelers-title">Conocer a los Cinco Viajeros</h3>
          </div>
          <button
            type="button"
            class="lvl1-close-btn"
            (click)="close()"
            aria-label="Cerrar actividad">
            ✕
          </button>
        </div>

        <div class="lvl1-body l2-body">
          <app-level-two-dialogue-panel
            *ngIf="phase() === 'intro'"
            [lines]="dialogues.intro"
            finishLabel="Conocer al grupo ▶"
            (completed)="phase.set('matching')">
          </app-level-two-dialogue-panel>
          <div class="traveler-lineup" *ngIf="phase() === 'intro'">
            <img
              *ngFor="let traveler of travelerPortraits"
              [src]="traveler.image"
              [alt]="traveler.name">
          </div>

          <ng-container *ngIf="phase() === 'matching'">
            <p class="l2-prompt" *ngIf="exercise() as ex">{{ ex.instruccion || ex.enunciado }}</p>
            <p class="l2-empty" *ngIf="!exercise()">
              No se encontró la actividad de viajeros en el Nivel 2 del backend.
            </p>

            <div class="matching-columns" *ngIf="exercise() as ex">
              <div class="matching-col" role="group" aria-label="Viajeros">
                <span class="col-heading">Viajeros</span>
                <button
                  *ngFor="let traveler of travelers(ex)"
                  type="button"
                  class="match-card"
                  [class.active]="selectedTravelerId() === traveler.elemento_id"
                  [class.paired]="!!pairings()[traveler.elemento_id]"
                  (click)="selectTraveler(traveler.elemento_id)">
                  <img
                    class="traveler-avatar"
                    [src]="travelerImage(traveler.contenido)"
                    alt=""
                    aria-hidden="true">
                  <span class="match-text-group">
                    <strong>{{ traveler.contenido }}</strong>
                    <small *ngIf="pairedCountryName(ex, traveler.elemento_id) as country">
                      → {{ country }}
                    </small>
                  </span>
                </button>
              </div>

              <div class="matching-col" role="group" aria-label="Países y nacionalidades">
                <span class="col-heading">País / Nacionalidad</span>
                <button
                  *ngFor="let country of countries(ex)"
                  type="button"
                  class="match-card country-card"
                  [class.used]="isCountryAssigned(country.elemento_id)"
                  [disabled]="!selectedTravelerId()"
                  (click)="assignCountry(country.elemento_id)">
                  <span class="country-badge" aria-hidden="true">🌍</span>
                  <span class="match-text-group">
                    <strong>{{ country.contenido }}</strong>
                  </span>
                </button>
              </div>
            </div>

            <div class="l2-feedback l2-feedback-error" *ngIf="feedbackMessage()" role="alert">
              {{ feedbackMessage() }}
            </div>

            <div class="matching-actions" *ngIf="exercise() as ex">
              <button
                type="button"
                class="l2-btn l2-btn-secondary"
                [disabled]="isSubmitting() || pairedCount() === 0"
                (click)="clearPairings()">
                Limpiar uniones
              </button>
              <button
                type="button"
                class="l2-btn l2-btn-primary"
                [disabled]="isSubmitting() || pairedCount() < travelers(ex).length"
                (click)="submitMatchings(ex)">
                {{ isSubmitting() ? 'Verificando…' : 'Verificar respuestas' }}
              </button>
            </div>
          </ng-container>

          <ng-container *ngIf="phase() === 'completed'">
            <app-level-two-dialogue-panel
              [lines]="[dialogues.completed]"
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
    .l2-shell {
      max-width: 680px;
    }

    .traveler-avatar {
      width: 34px;
      height: 42px;
      flex: 0 0 auto;
      object-fit: contain;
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

    .traveler-lineup {
      display: flex;
      justify-content: center;
      align-items: flex-end;
      gap: 10px;
      min-height: 76px;
      padding: 8px 12px;
      border-radius: 14px;
      background: linear-gradient(rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.8)),
        url('/assets/nivel 2 fondos/recepcion_hotel_1366x768.png') center 40% / cover;
    }

    .traveler-lineup img {
      width: 42px;
      height: 58px;
      object-fit: contain;
      filter: drop-shadow(0 2px 2px rgba(15, 23, 42, 0.2));
    }

    .l2-prompt {
      margin: 0;
      font-size: 13.5px;
      font-weight: 800;
      color: #334155;
      text-align: center;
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

    .matching-columns {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    .matching-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .col-heading {
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      color: #9a3412;
      letter-spacing: 0.05em;
    }

    .match-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 14px;
      border: 2.5px solid #e2e8f0;
      border-bottom: 4px solid #cbd5e1;
      background: #ffffff;
      text-align: left;
      cursor: pointer;
      font-family: inherit;
    }

    .match-card.active {
      border-color: #f97316;
      background: #fff7ed;
    }

    .match-card.paired {
      border-color: #22c55e;
      background: #f0fdf4;
    }

    .match-card.used {
      border-color: #38bdf8;
      background: #f0f9ff;
    }

    .match-card:disabled {
      opacity: 0.72;
      cursor: not-allowed;
    }

    .match-card:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    .initials-avatar {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #ffffff;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .traveler-avatar {
      width: 34px;
      height: 42px;
      flex: 0 0 auto;
      object-fit: contain;
    }

    .country-badge {
      font-size: 18px;
      flex-shrink: 0;
    }

    .match-text-group {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 13px;
      color: #1e293b;
    }

    .match-text-group small {
      font-size: 11px;
      font-weight: 700;
      color: #15803d;
    }

    .l2-feedback {
      border-radius: 14px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 800;
      text-align: center;
    }

    .l2-feedback-error {
      background: #fee2e2;
      color: #991b1b;
      border: 2px solid #fca5a5;
    }

    .matching-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      flex-wrap: wrap;
    }

    .l2-btn {
      border-radius: 12px;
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
      background: #ffffff;
      color: #475569;
      border-color: #cbd5e1;
    }

    .l2-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    @media (max-width: 560px) {
      .matching-columns {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class LevelTwoTravelersMatchingModalComponent implements OnChanges {
  private readonly gameApi = inject(GameApiService);
  private readonly audio = inject(AudioSynthesisService);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() completedActivity = new EventEmitter<void>();

  readonly dialogues = levelTwoDialogues.receptionTravelersActivity;
  readonly travelerPortraits = [
    { name: 'Leo', image: LEVEL_TWO_ASSETS.tourists.leo },
    { name: 'Emma', image: LEVEL_TWO_ASSETS.tourists.emma },
    { name: 'Daniel', image: LEVEL_TWO_ASSETS.tourists.daniel },
    { name: 'Sophie', image: LEVEL_TWO_ASSETS.tourists.sophie },
    { name: 'Mateo', image: LEVEL_TWO_ASSETS.tourists.mateo },
  ];
  readonly phase = signal<'intro' | 'matching' | 'completed'>('intro');
  readonly selectedTravelerId = signal<string | null>(null);
  readonly pairings = signal<Record<string, string>>({});
  readonly isSubmitting = signal(false);
  readonly feedbackMessage = signal('');
  private wrongAttempts = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue) {
      this.phase.set('intro');
      this.selectedTravelerId.set(null);
      this.pairings.set({});
      this.isSubmitting.set(false);
      this.feedbackMessage.set('');
      this.wrongAttempts = 0;
    }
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
          this.phase.set('completed');
          return;
        }
        this.audio.playError();
        const scriptMsg = this.dialogues.incorrectMessages[
          this.wrongAttempts % this.dialogues.incorrectMessages.length
        ];
        this.wrongAttempts++;
        this.feedbackMessage.set(scriptMsg);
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
