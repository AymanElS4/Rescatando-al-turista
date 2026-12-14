import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackendExercise, GameApiService } from '../../services/game-api.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameService } from '../../services/game.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { QuestService } from '../../services/quest.service';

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
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + bgUrl + ')'"></div>

      <div class="lvl1-shell l2-shell animate-float">
        <div class="lvl1-banner">
          <div class="banner-title-group">
            <span class="lvl1-banner-pill">ACTIVIDAD 2 • UNIR CON LÍNEAS</span>
            <h3 id="l2-travelers-title">Viajeros del Grupo</h3>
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
            *ngIf="phase() === 'intro_reception'"
            [lines]="dialogues.introReception"
            finishLabel="Acercarse al grupo ▶"
            (completed)="advanceToGroupIntro()">
          </app-level-two-dialogue-panel>

          <ng-container *ngIf="phase() === 'intro_group'">
            <div class="traveler-lineup">
              <img
                *ngFor="let traveler of travelerPortraits"
                [src]="traveler.image"
                [alt]="traveler.name">
            </div>
            <app-level-two-dialogue-panel
              [lines]="dialogues.introGroup"
              finishLabel="Relacionar viajeros ▶"
              (completed)="phase.set('matching')">
            </app-level-two-dialogue-panel>
          </ng-container>

          <ng-container *ngIf="phase() === 'matching'">
            <p class="l2-prompt" *ngIf="exercise() as ex">{{ ex.instruccion || ex.enunciado }}</p>
            <p class="l2-empty" *ngIf="!exercise()">
              No se encontró la actividad de viajeros en el Nivel 2 del backend.
            </p>

            <div class="matching-board" *ngIf="exercise() as ex">
              <div class="match-col lane-person" role="group" aria-label="Viajeros">
                <div class="col-pill col-blue">👤 1. Viajero</div>
                <button
                  *ngFor="let traveler of travelers(ex)"
                  type="button"
                  class="match-node node-person"
                  [class.selected]="selectedTravelerId() === traveler.elemento_id"
                  [class.completed]="!!pairings()[traveler.elemento_id]"
                  (click)="selectTraveler(traveler.elemento_id)">
                  <span class="node-badge badge-person">
                    <img
                      class="traveler-avatar"
                      [src]="travelerImage(traveler.contenido)"
                      alt=""
                      aria-hidden="true">
                  </span>
                  <div class="node-copy">
                    <span class="node-kind kind-person">VIAJERO</span>
                    <span class="node-label">{{ traveler.contenido }}</span>
                    <small class="paired-country-tag" *ngIf="pairedCountryName(ex, traveler.elemento_id) as country">
                      → {{ country }}
                    </small>
                  </div>
                  <span class="anchor-dot dot-right" aria-hidden="true"></span>
                  <span *ngIf="pairings()[traveler.elemento_id]" class="node-check">✔</span>
                </button>
              </div>

              <div class="match-col lane-place" role="group" aria-label="Países y nacionalidades">
                <div class="col-pill col-green">🌍 2. País / Nacionalidad</div>
                <button
                  *ngFor="let country of countries(ex)"
                  type="button"
                  class="match-node node-place"
                  [class.completed]="isCountryAssigned(country.elemento_id)"
                  [disabled]="!selectedTravelerId()"
                  (click)="assignCountry(country.elemento_id)">
                  <span class="anchor-dot dot-left" aria-hidden="true"></span>
                  <span class="node-badge badge-place" aria-hidden="true">🌍</span>
                  <div class="node-copy">
                    <span class="node-kind kind-place">ORIGEN</span>
                    <span class="node-label">{{ country.contenido }}</span>
                  </div>
                  <span *ngIf="isCountryAssigned(country.elemento_id)" class="node-check">✔</span>
                </button>
              </div>
            </div>

            <div class="l2-feedback l2-feedback-error" *ngIf="feedbackMessage()" role="alert">
              <div>{{ feedbackMessage() }}</div>
              <small class="l2-tip" *ngIf="tipMessage()">💡 {{ tipMessage() }}</small>
            </div>

            <div class="bottom-bar" *ngIf="exercise() as ex">
              <div class="bar-text">
                <strong>Uniones:</strong>
                <span>{{ pairedCount() }} / {{ travelers(ex).length }} viajeros</span>
              </div>

              <div class="bar-actions">
                <button
                  type="button"
                  class="reset-path-btn"
                  [disabled]="isSubmitting() || pairedCount() === 0"
                  (click)="clearPairings()">
                  ↺ Reiniciar
                </button>
                <button
                  type="button"
                  class="cartoon-verify-btn"
                  [disabled]="isSubmitting() || pairedCount() < travelers(ex).length"
                  (click)="submitMatchings(ex)">
                  {{ isSubmitting() ? 'Verificando…' : 'Verificar ▶' }}
                </button>
              </div>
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
      max-width: 720px;
    }

    .traveler-avatar {
      width: 26px;
      height: 26px;
      object-fit: contain;
    }

    .banner-title-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .l2-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .traveler-lineup {
      display: flex;
      justify-content: center;
      align-items: flex-end;
      gap: 14px;
      min-height: 112px;
      padding: 12px 14px 8px;
      border-radius: 14px;
      background: linear-gradient(rgba(255, 255, 255, 0.25), rgba(255, 255, 255, 0.78)),
        url('/assets/nivel 2 fondos/recepcion_hotel_1366x768.png') center 45% / cover;
    }

    .traveler-lineup img {
      height: 86px;
      width: auto;
      aspect-ratio: 1204 / 1504;
      object-fit: contain;
      filter: drop-shadow(0 2px 3px rgba(15, 23, 42, 0.28));
    }

    .l2-prompt {
      margin: 0;
      font-size: 13px;
      font-weight: 800;
      color: #9a3412;
      background: #fff7ed;
      border: 2px solid #fed7aa;
      border-radius: 14px;
      padding: 6px 10px;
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

    .matching-board {
      background: #fffcf5;
      border: 3px solid #f5dfc0;
      border-radius: 20px;
      padding: 8px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 14px;
      position: relative;
    }

    .match-col {
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding: 7px;
      border-radius: 16px;
      border: 2px solid transparent;
    }

    .lane-person {
      background: #eff6ff;
      border-color: #bfdbfe;
    }

    .lane-place {
      background: #ecfdf5;
      border-color: #a7f3d0;
    }

    .col-pill {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.03em;
      text-align: center;
      padding: 4px 6px;
      border-radius: 999px;
      border: 2px solid #f5dfc0;
      color: #ffffff;
      text-transform: uppercase;
    }

    .col-blue {
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
    }

    .col-green {
      background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
    }

    .match-node {
      padding: 6px 9px;
      border-radius: 13px;
      border: 2.5px solid #cbd5e1;
      border-bottom: 4px solid #94a3b8;
      background: #ffffff;
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      position: relative;
      min-height: 46px;
      font: inherit;
      text-align: left;
      transition: transform 0.12s ease, box-shadow 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
    }

    .match-node.node-person {
      border-color: #93c5fd;
      border-left: 5px solid #0284c7;
    }

    .match-node.node-place {
      border-color: #86efac;
      border-left: 5px solid #16a34a;
    }

    .match-node:hover:not(:disabled) {
      transform: translateY(-2px) scale(1.02);
      border-color: #f59e0b;
      background: #fefce8;
      box-shadow: 0 0 0 3px rgba(251, 191, 36, 0.42);
    }

    .match-node.selected {
      background: #e0f2fe;
      border-color: #0284c7;
      border-bottom-color: #0369a1;
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.45);
      transform: scale(1.02);
    }

    .match-node.completed {
      background: #dcfce7;
      border-color: #22c55e;
      border-bottom-color: #16a34a;
    }

    .match-node:disabled {
      opacity: 0.72;
      cursor: not-allowed;
    }

    .match-node:focus-visible {
      outline: 3px solid #2563eb;
      outline-offset: 2px;
    }

    .node-badge {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
      overflow: hidden;
    }

    .badge-person {
      border-radius: 50%;
      background: #dbeafe;
      border: 2px solid #93c5fd;
    }

    .badge-place {
      border-radius: 9px;
      background: #d1fae5;
      border: 2px solid #6ee7b7;
    }

    .node-copy {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .node-kind {
      font-size: 8px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .kind-person {
      color: #0369a1;
    }

    .kind-place {
      color: #047857;
    }

    .node-label {
      font-size: 12px;
      font-weight: 800;
      color: #1e293b;
      line-height: 1.15;
    }

    .paired-country-tag {
      font-size: 10.5px;
      font-weight: 800;
      color: #15803d;
    }

    .anchor-dot {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #cbd5e1;
      border: 1.5px solid #ffffff;
    }

    .dot-right {
      right: -4px;
    }

    .dot-left {
      left: -4px;
    }

    .node-check {
      position: absolute;
      top: -5px;
      right: -5px;
      background: #16a34a;
      border: 2px solid #ffffff;
      border-radius: 50%;
      color: #ffffff;
      font-size: 9px;
      font-weight: 900;
      width: 17px;
      height: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .l2-feedback {
      border-radius: 14px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 800;
      text-align: center;
    }

    .l2-feedback-error {
      background: #fee2e2;
      color: #991b1b;
      border: 2px solid #fca5a5;
    }

    .l2-tip {
      display: block;
      margin-top: 4px;
      color: #9a3412;
      font-weight: 700;
    }

    .bottom-bar {
      background: #fff7ed;
      border: 2px solid #f5dfc0;
      border-radius: 14px;
      padding: 7px 11px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 11.5px;
    }

    .bar-text {
      color: #78350f;
      font-weight: 700;
    }

    .bar-text span {
      color: #c2410c;
      font-weight: 900;
      margin-left: 4px;
    }

    .bar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .reset-path-btn {
      background: #ffffff;
      border: 2px solid #fdba74;
      border-radius: 999px;
      padding: 5px 12px;
      font: inherit;
      font-size: 11px;
      font-weight: 900;
      color: #c2410c;
      cursor: pointer;
    }

    .cartoon-verify-btn {
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 45%, #f97316 100%);
      border: 2.5px solid #f5dfc0;
      box-shadow: 0 3px 0 #c2410c;
      border-radius: 999px;
      padding: 6px 16px;
      font: inherit;
      font-size: 12px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(124, 45, 18, 0.5);
      cursor: pointer;
    }

    .reset-path-btn:disabled,
    .cartoon-verify-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    @media (max-width: 560px) {
      .matching-board {
        grid-template-columns: 1fr;
        gap: 10px;
      }
    }
  `],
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
