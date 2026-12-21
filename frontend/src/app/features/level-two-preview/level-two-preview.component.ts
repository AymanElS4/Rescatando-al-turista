import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameApiService } from '../../services/game-api.service';
import { LevelTwoPassportModalComponent } from '../../activities/level-two/level-two-passport.component';
import { LevelTwoTravelersMatchingModalComponent } from '../../activities/sentence-matching/nivel-2/level-two-travelers-matching.component';
import { LevelTwoWordSearchModalComponent } from '../../activities/word-search/nivel-2/level-two-word-search.component';
import { LevelTwoSpeakingModalComponent } from '../../activities/speaking/nivel-2/level-two-speaking.component';

type PreviewActivity = 'none' | 'passport' | 'travelers' | 'word_search' | 'speaking';

@Component({
  selector: 'app-level-two-preview',
  standalone: true,
  imports: [
    CommonModule,
    LevelTwoPassportModalComponent,
    LevelTwoTravelersMatchingModalComponent,
    LevelTwoWordSearchModalComponent,
    LevelTwoSpeakingModalComponent,
  ],
  template: `
    <main class="preview-page">
      <section class="preview-card">
        <span class="preview-badge">VISTA AISLADA • NIVEL 2</span>
        <h1>Hotel Familiar — Preview de Actividades</h1>
        <p class="preview-subtitle">
          Vista de pruebas: abre una actividad individual. El contenido evaluable se carga desde la API del Nivel 2.
        </p>

        <div class="status-box" *ngIf="loading()">Cargando ejercicios del Nivel 2 desde el backend…</div>
        <div class="status-box status-error" *ngIf="errorMessage()" role="alert">
          {{ errorMessage() }}
          <button type="button" class="retry-btn" (click)="load()">Reintentar</button>
        </div>

        <div class="activities-grid" *ngIf="!loading() && !errorMessage()">
          <button type="button" class="activity-tile" (click)="openIndependently('passport')">
            <strong>Actividad 1 • Recepción</strong>
            <span>Encontrar el pasaporte (Búsqueda de objetos)</span>
          </button>
          <button type="button" class="activity-tile" (click)="openIndependently('travelers')">
            <strong>Actividad 2 • Recepción</strong>
            <span>Conocer a los cinco viajeros (Unir)</span>
          </button>
          <button type="button" class="activity-tile" (click)="openIndependently('word_search')">
            <strong>Actividad 3 • Pasatiempos</strong>
            <span>Sopa de letras</span>
          </button>
          <button type="button" class="activity-tile" (click)="openIndependently('speaking')">
            <strong>Actividad 4 • Speaking</strong>
            <span>Recomendar el itinerario</span>
          </button>
        </div>
      </section>

      <app-level-two-passport-modal
        [open]="active() === 'passport'"
        (closed)="closeActivity()"
        (completedActivity)="closeActivity()">
      </app-level-two-passport-modal>

      <app-level-two-travelers-matching-modal
        [open]="active() === 'travelers'"
        (closed)="closeActivity()"
        (completedActivity)="closeActivity()">
      </app-level-two-travelers-matching-modal>

      <app-level-two-word-search-modal
        [open]="active() === 'word_search'"
        (closed)="closeActivity()"
        (completedActivity)="closeActivity()">
      </app-level-two-word-search-modal>

      <app-level-two-speaking-modal
        [open]="active() === 'speaking'"
        (closed)="closeActivity()"
        (completedActivity)="closeActivity()">
      </app-level-two-speaking-modal>
    </main>
  `,
  styles: [`
    .preview-page {
      min-height: 100vh;
      background: #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: 'Outfit', system-ui, sans-serif;
    }

    .preview-card {
      width: 100%;
      max-width: 720px;
      background: #ffffff;
      border: 4px solid #f5dfc0;
      border-radius: 28px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .preview-badge {
      align-self: flex-start;
      background: #ffedd5;
      color: #9a3412;
      font-size: 11px;
      font-weight: 900;
      padding: 4px 10px;
      border-radius: 999px;
    }

    h1 {
      margin: 0;
      font-size: 22px;
      color: #1e293b;
    }

    .preview-subtitle {
      margin: 0;
      font-size: 14px;
      color: #475569;
    }

    .status-box {
      padding: 12px;
      border-radius: 14px;
      background: #f8fafc;
      font-weight: 700;
      color: #334155;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .status-error {
      background: #fee2e2;
      color: #991b1b;
    }

    .retry-btn {
      border: 2px solid #991b1b;
      background: #ffffff;
      color: #991b1b;
      border-radius: 10px;
      padding: 6px 12px;
      font-weight: 800;
      cursor: pointer;
    }

    .activities-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .activity-tile {
      display: flex;
      flex-direction: column;
      gap: 4px;
      text-align: left;
      padding: 16px;
      border-radius: 18px;
      border: 3px solid #e2e8f0;
      border-bottom: 5px solid #cbd5e1;
      background: #fffbeb;
      cursor: pointer;
      font-family: inherit;
    }

    .activity-tile:hover {
      border-color: #f59e0b;
    }

    .activity-tile strong {
      font-size: 14px;
      color: #9a3412;
    }

    .activity-tile span {
      font-size: 13px;
      color: #334155;
    }

    @media (max-width: 560px) {
      .activities-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class LevelTwoPreviewComponent implements OnInit {
  private readonly gameApi = inject(GameApiService);

  readonly active = signal<PreviewActivity>('none');
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  openIndependently(activity: Exclude<PreviewActivity, 'none'>): void {
    this.active.set(activity);
  }

  closeActivity(): void {
    this.active.set('none');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.gameApi.loadLevelTwoData().subscribe({
      next: () => this.loading.set(false),
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(this.gameApi.getErrorMessage(error));
      },
    });
  }
}
