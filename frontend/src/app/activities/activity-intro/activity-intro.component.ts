import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';

@Component({
  selector: 'app-activity-intro-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Activity 1 Intro (Maleta Perdida - Interior) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_1_intro'">
      <div class="modal-box rpg-box animate-float">
        <div class="icon-circle">🎒</div>
        <h3>Actividad 1: Búsqueda del Equipaje</h3>
        <p class="description">
          El turista perdió su mochila en la faja del aeropuerto. Busca la mochila
          <strong>grande, azul y de forma rectangular</strong>.
        </p>
        <button type="button" class="stone-btn stone-btn-green" (click)="closeIntro()">
          ¡ENTENDIDO, BUSCAR AHORA! ▶
        </button>
      </div>
    </div>

    <!-- Activity 2 Intro (Unir con Líneas - Familia Exterior) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_2_intro'">
      <div class="modal-box rpg-box animate-float">
        <div class="icon-circle">🔗</div>
        <h3>Actividad 2: Familia del Turista</h3>
        <p class="description">
          Conoce a Bianca, Jason y Shawn y une con líneas cada familiar con su profesión y lugar de trabajo.
        </p>
        <button type="button" class="stone-btn stone-btn-green" (click)="startSentenceMatching()">
          INICIAR ACTIVIDAD 2 ▶
        </button>
      </div>
    </div>

    <!-- Activity 3 Intro (Sopa de Letras - Clima de Lima) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_3_intro'">
      <div class="modal-box rpg-box animate-float">
        <div class="icon-circle">☀️</div>
        <h3>Actividad 3: Clima de Lima</h3>
        <p class="description">
          Encuentra en la sopa de letras las 4 palabras clave del clima:
          <strong>SUNNY</strong>, <strong>SUNSCREEN</strong>, <strong>WEATHER</strong> y <strong>LIMA</strong>.
        </p>
        <button type="button" class="stone-btn stone-btn-green" (click)="startWordSearch()">
          INICIAR SOPA DE LETRAS ▶
        </button>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 150;
      padding: 16px;
    }

    .modal-box {
      width: 100%;
      max-width: 380px;
      padding: 22px 18px;
      background: #fffbeb;
      border: 4px solid #b45309;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      box-shadow: 0 12px 30px rgba(0,0,0,0.5);
    }

    .icon-circle {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: #fed7aa;
      border: 2px solid #ea580c;
      font-size: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    h3 {
      font-size: 16px;
      font-weight: 900;
      color: #78350f;
      margin: 0;
    }

    .description {
      font-size: 13px;
      color: #475569;
      line-height: 1.4;
      margin: 0;
    }

    button {
      width: 100%;
      padding: 12px;
      font-size: 13px;
      margin-top: 6px;
    }
  `]
})
export class ActivityIntroModalComponent {
  private questService = inject(QuestService);
  public activeModal = this.questService.activeActivityModal;

  public closeIntro(): void {
    if (this.questService.quest().currentStepIndex === 0) {
      this.questService.advanceQuestTo(1);
    }
    this.questService.activeActivityModal.set('none');
  }

  public startSentenceMatching(): void {
    this.questService.activeActivityModal.set('sentence_matching');
  }

  public startWordSearch(): void {
    this.questService.activeActivityModal.set('word_search');
  }
}
