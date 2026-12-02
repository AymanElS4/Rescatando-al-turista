import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';

@Component({
  selector: 'app-module-complete-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop" *ngIf="activeModal() === 'module_complete'">
      <div class="modal-box rpg-box animate-float">
        <!-- Golden Crest Header -->
        <div class="trophy-crest">
          <span class="trophy-emoji">🏆</span>
        </div>

        <h2 class="title">¡MÓDULO 1 SUPERADO!</h2>
        <span class="subtitle">San Pedro de las Nubes • Certificación de Guía</span>

        <div class="rewards-card">
          <h4>Recompensas Obtenidas:</h4>
          <div class="reward-item">
            <span class="reward-icon">🗝️</span>
            <div>
              <strong>Llave Dorada de San Pedro</strong>
              <p>Desbloquea los siguientes valles y rutas turísticas.</p>
            </div>
          </div>
          <div class="reward-item">
            <span class="reward-icon">👑</span>
            <div>
              <strong>Chullo Sagrado de Guía Experto</strong>
              <p>Prenda cosmética distintiva añadida a tu avatar.</p>
            </div>
          </div>
          <div class="stats-row">
            <span>+250 XP ⭐</span>
            <span *ngIf="!alreadyClaimedSoles">+100 Soles 🪙</span>
            <span *ngIf="alreadyClaimedSoles" style="color: #64748b;">100 Soles ya cobrados ✓</span>
          </div>
        </div>

        <button type="button" class="stone-btn stone-btn-green return-btn" (click)="finishModule()">
          <span>CONTINUAR AL MAPA DE REGIONES ▶</span>
        </button>

        <button type="button" class="stone-btn stone-btn-secondary return-btn" (click)="replayLevelOne()">
          <span>🔄 VOLVER A JUGAR NIVEL 1</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.9);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 180;
      padding: 16px;
    }

    .modal-box {
      width: 100%;
      max-width: 420px;
      padding: 24px 20px;
      background: linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%);
      border: 4px solid #b45309;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      box-shadow: 0 16px 36px rgba(0,0,0,0.7);
    }

    .trophy-crest {
      width: 70px;
      height: 70px;
      border-radius: 50%;
      background: #fde047;
      border: 4px solid #b45309;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);

      .trophy-emoji {
        font-size: 36px;
      }
    }

    .title {
      font-size: 18px;
      font-weight: 900;
      color: #78350f;
      margin: 0;
    }

    .subtitle {
      font-size: 12px;
      font-weight: 700;
      color: #92400e;
    }

    .rewards-card {
      width: 100%;
      background: #ffffff;
      border: 2px solid #fde68a;
      border-radius: 12px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      text-align: left;

      h4 {
        margin: 0 0 4px 0;
        font-size: 12px;
        color: #78350f;
      }
    }

    .reward-item {
      display: flex;
      align-items: center;
      gap: 10px;

      .reward-icon {
        font-size: 24px;
      }

      strong {
        font-size: 12px;
        color: #1e293b;
      }

      p {
        margin: 0;
        font-size: 10px;
        color: #64748b;
      }
    }

    .stats-row {
      display: flex;
      justify-content: space-around;
      border-top: 1px dashed #cbd5e1;
      padding-top: 6px;
      margin-top: 4px;
      font-size: 12px;
      font-weight: 800;
      color: #15803d;
    }

    .return-btn {
      width: 100%;
      padding: 14px;
      font-size: 14px;
      margin-top: 6px;
    }
  `]
})
export class ModuleCompleteModalComponent {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);

  public activeModal = this.questService.activeActivityModal;

  get alreadyClaimedSoles(): boolean {
    return this.playerService.hasLevelSolesReward(1);
  }

  public finishModule(): void {
    this.applyLevelCompletionRewards();
    this.questService.activeActivityModal.set('none');
    this.questService.requestLevelSelectReturn();
    this.gameService.setScreen('world_map');
  }

  public replayLevelOne(): void {
    this.applyLevelCompletionRewards();
    this.questService.restartLevelOne();
    this.questService.activeActivityModal.set('none');
  }

  private applyLevelCompletionRewards(): void {
    const firstCompletion = this.questService.quest().status !== 'completed';
    if (firstCompletion) {
      this.playerService.addXp(250);
    }
    const solesAwarded = this.playerService.awardLevelSolesOnce(1, 100) ? 100 : 0;
    this.playerService.addItem({
      id: 'golden_key_module1',
      name: 'Llave Dorada de San Pedro',
      description: 'Antigua llave forjada en bronce y oro que desbloquea los caminos hacia los siguientes valles.',
      icon: '🗝️',
      category: 'key'
    });
    this.playerService.equipHat('chullo_dorado');
    this.questService.completeModuleOne();
    this.gameService.recordLevelCompleted(1, 'Nivel 1: Aeropuerto', solesAwarded);
    this.gameService.unlockModule(2);
  }
}
