import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';

@Component({
  selector: 'app-activity-intro-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Activity 1 Intro (Instrucciones de movimiento e inicio - Interior) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_1_intro'">
      <div class="game-card animate-float">
        <div class="card-banner">
          <span class="banner-pill">NIVEL 1 • AEROPUERTO JORGE CHÁVEZ</span>
          <h3>¡Bienvenido al Aeropuerto!</h3>
        </div>
        <div class="card-body">
          <div class="icon-badge">🧭</div>
          <p class="description">
            Muévete por el aeropuerto y acércate al <strong>turista</strong> para hablar con él y descubrir qué necesita.
          </p>
          <div class="control-hint">
            Usa <span class="key-cap">W A S D</span>, <span class="key-cap">Flechas</span> o haz <strong>clic en el mapa</strong> para moverte.
            Pulsa <span class="key-cap key-accent">E</span> (o <strong>Hablar</strong>) cerca del turista y
            <span class="key-cap key-accent">R</span> (o <strong>Elegir</strong>) en su maleta.
          </div>
          <button type="button" class="cartoon-btn cartoon-btn-orange" (click)="closeIntro()">
            ¡ENTENDIDO, A EXPLORAR! ▶
          </button>
        </div>
      </div>
    </div>

    <!-- Activity 2 Intro (Sopa de Letras - Clima de Lima) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_2_intro'">
      <div class="game-card animate-float">
        <div class="card-banner">
          <span class="banner-pill">NIVEL 1 • ACTIVIDAD 2</span>
          <h3>Clima de Lima</h3>
        </div>
        <div class="card-body">
          <div class="icon-badge">☀️</div>
          <p class="description">
            Encuentra en la sopa de letras las 4 palabras clave del clima:
            <strong>SUNNY</strong>, <strong>SUNSCREEN</strong>, <strong>WEATHER</strong> y <strong>LIMA</strong>.
          </p>
          <button type="button" class="cartoon-btn cartoon-btn-orange" (click)="startWordSearch()">
            INICIAR SOPA DE LETRAS ▶
          </button>
        </div>
      </div>
    </div>

    <!-- Activity 3 Intro (Unir con Líneas - Familia Exterior) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_3_intro'">
      <div class="game-card animate-float">
        <div class="card-banner">
          <span class="banner-pill">NIVEL 1 • ACTIVIDAD 3</span>
          <h3>Familia del Turista</h3>
        </div>
        <div class="card-body">
          <div class="icon-badge">🔗</div>
          <p class="description">
            Conoce a Bianca, Jason y Shawn y <strong>une con líneas</strong> cada familiar con su
            ocupación y lugar de trabajo.
          </p>
          <button type="button" class="cartoon-btn cartoon-btn-orange" (click)="startSentenceMatching()">
            INICIAR ACTIVIDAD 3 ▶
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 150;
      padding: 16px;
      font-family: 'Outfit', system-ui, sans-serif;
    }

    .game-card {
      width: 100%;
      max-width: 410px;
      border-radius: 30px;
      border: 5px solid #f5dfc0;
      background: #ffffff;
      box-shadow: 0 16px 36px rgba(15, 23, 42, 0.45);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .card-banner {
      background: linear-gradient(95deg, #fbbf24 0%, #f59e0b 50%, #f97316 100%);
      padding: 14px 20px 12px;
      text-align: center;
      border-bottom: 4px solid #f5dfc0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .banner-pill {
      background: rgba(255, 255, 255, 0.24);
      border: 1.5px solid rgba(255, 255, 255, 0.75);
      color: #ffffff;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.08em;
      padding: 2px 10px;
      border-radius: 999px;
      text-transform: uppercase;
    }

    h3 {
      margin: 0;
      font-size: 19px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 2px 4px rgba(154, 52, 18, 0.45);
    }

    .card-body {
      padding: 18px 20px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      background: linear-gradient(180deg, #ffffff 0%, #fffaf0 100%);
    }

    .icon-badge {
      width: 64px;
      height: 64px;
      border-radius: 22px;
      background: linear-gradient(180deg, #fef3c7 0%, #fde68a 100%);
      border: 4px solid #f5dfc0;
      box-shadow: 0 6px 14px rgba(245, 158, 11, 0.22);
      font-size: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .description {
      font-size: 14px;
      font-weight: 600;
      color: #334155;
      line-height: 1.45;
      margin: 0;

      strong {
        color: #c2410c;
        font-weight: 900;
      }
    }

    .control-hint {
      width: 100%;
      background: #fff7ed;
      border: 2px solid #fed7aa;
      border-radius: 14px;
      padding: 8px 10px;
      font-size: 12px;
      font-weight: 700;
      color: #9a3412;
      line-height: 1.4;
    }

    .key-cap {
      display: inline-block;
      background: #ffffff;
      border: 2px solid #f5dfc0;
      border-bottom-width: 3px;
      border-radius: 7px;
      padding: 1px 6px;
      font-size: 11px;
      font-weight: 900;
      color: #1e293b;
      margin: 0 2px;

      &.key-accent {
        background: #f97316;
        border-color: #f5dfc0;
        color: #ffffff;
      }
    }

    .cartoon-btn {
      width: 100%;
      border-radius: 999px;
      border: 4px solid #f5dfc0;
      padding: 12px 18px;
      font-family: 'Outfit', system-ui, sans-serif;
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.04em;
      color: #ffffff;
      cursor: pointer;
      transition: transform 0.12s ease, filter 0.12s ease;
      text-shadow: 0 1px 2px rgba(124, 45, 18, 0.55);

      &:hover {
        transform: translateY(-2px);
        filter: brightness(1.04);
      }

      &:active {
        transform: translateY(1px);
      }
    }

    .cartoon-btn-orange {
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 45%, #f97316 100%);
      box-shadow: 0 4px 0 #c2410c, 0 8px 18px rgba(15, 23, 42, 0.25);
    }
  `]
})
export class ActivityIntroModalComponent {
  private questService = inject(QuestService);
  public activeModal = this.questService.activeActivityModal;

  public closeIntro(): void {
    this.questService.activeActivityModal.set('none');
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  public startSentenceMatching(): void {
    this.questService.advanceQuestTo(3);
    this.questService.airportZone.set('exterior_doors');
    this.questService.activeActivityModal.set('sentence_matching');
  }

  public startWordSearch(): void {
    this.questService.advanceQuestTo(2);
    this.questService.airportZone.set('exterior_taxi');
    this.questService.activeActivityModal.set('word_search');
  }
}
