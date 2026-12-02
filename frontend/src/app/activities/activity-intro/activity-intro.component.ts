import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';

@Component({
  selector: 'app-activity-intro-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Activity 1 Intro (Maleta Perdida) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_1_intro'">
      <div class="modal-box rpg-box animate-float">
        <div class="icon-circle">🎒</div>
        <h3>Actividad 1: Búsqueda del Equipaje</h3>
        <p class="description">
          Mr. John olvidó su equipaje en el carrusel de llegadas. Busca con atención la 
          <strong>"blue backpack with a cross"</strong> (mochila azul con cruz blanca).
        </p>
        <button type="button" class="stone-btn stone-btn-green" (click)="closeIntro()">
          ¡ENTENDIDO, BUSCAR AHORA! ▶
        </button>
      </div>
    </div>

    <!-- Activity 2 Intro (Sopa de Letras) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_2_intro'">
      <div class="modal-box rpg-box animate-float">
        <div class="icon-circle">🔤</div>
        <h3>Actividad 2: Sopa de Letras</h3>
        <p class="description">
          Encuentra en el tablero las 4 palabras en inglés aprendidas:
          <strong>BACKPACK</strong>, <strong>BLUE</strong>, <strong>CIRCLE</strong> y <strong>CLOUDY</strong>.
        </p>
        <button type="button" class="stone-btn stone-btn-green" (click)="startWordSearch()">
          INICIAR SOPA DE LETRAS ▶
        </button>
      </div>
    </div>

    <!-- Activity 3 Intro (Relacionar Columnas) -->
    <div class="modal-backdrop" *ngIf="activeModal() === 'activity_3_intro'">
      <div class="modal-box rpg-box animate-float">
        <div class="icon-circle">🔗</div>
        <h3>Actividad 3: Unir con Líneas</h3>
        <p class="description">
          Conecta cada miembro de la familia con su profesión y su lugar de trabajo en inglés.
        </p>
        <button type="button" class="stone-btn stone-btn-green" (click)="startSentenceMatching()">
          INICIAR ACTIVIDAD 3 ▶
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

  public startWordSearch(): void {
    this.questService.activeActivityModal.set('word_search');
  }

  public startSentenceMatching(): void {
    this.questService.activeActivityModal.set('sentence_matching');
  }
}
