import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { GameApiService } from '../../services/game-api.service';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-module-complete-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop" *ngIf="activeModal() === 'module_complete' || activeModal() === 'level_two_complete'">
      <div class="mc-shell animate-float">
        <div class="mc-banner">
          <div class="trophy-crest">🏆</div>
          <div>
            <h2 class="title">{{ isLevelTwo ? '¡NIVEL 2 COMPLETADO!' : '¡NIVEL 1 COMPLETADO!' }}</h2>
            <span class="subtitle">
              {{ isLevelTwo ? 'Hotel Familiar • Guía Anfitrión' : 'Aeropuerto Jorge Chávez • Guía Certificado' }}
            </span>
          </div>
        </div>

        <div class="mc-body">
          <div class="rewards-card" *ngIf="!isLevelTwo">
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
              <span class="stat-pill xp-pill">+250 XP ⭐</span>
              <span class="stat-pill soles-pill" *ngIf="!alreadyClaimedSoles">+100 Soles 🪙</span>
              <span class="stat-pill claimed-pill" *ngIf="alreadyClaimedSoles">100 Soles ya cobrados ✓</span>
            </div>
          </div>

          <div class="rewards-card" *ngIf="isLevelTwo">
            <div class="reward-item">
              <span class="reward-icon">🏨</span>
              <div>
                <strong>Llave del Hotel Familiar</strong>
                <p>Completaste el check-in, presentaste al grupo y armaste el itinerario.</p>
              </div>
            </div>
            <div class="reward-item">
              <span class="reward-icon">🧭</span>
              <div>
                <strong>Insignia de Guía Anfitrión</strong>
                <p>Reconocimiento por coordinar los intereses de los cinco viajeros.</p>
              </div>
            </div>
            <div class="stats-row">
              <span class="stat-pill xp-pill">+250 XP ⭐</span>
              <span class="stat-pill soles-pill" *ngIf="!alreadyClaimedLevelTwoSoles">+100 Soles 🪙</span>
              <span class="stat-pill claimed-pill" *ngIf="alreadyClaimedLevelTwoSoles">100 Soles ya cobrados ✓</span>
            </div>
          </div>

          <div class="actions-col">
            <button type="button" class="cartoon-btn cartoon-btn-orange" [disabled]="isSubmitting" (click)="finishModule()">
              {{ isSubmitting ? 'GUARDANDO…' : 'CONTINUAR AL MAPA ▶' }}
            </button>
            <button type="button" class="cartoon-btn cartoon-btn-teal" [disabled]="isSubmitting" (click)="replayCurrentLevel()">
              {{ isLevelTwo ? '🔄 VOLVER A JUGAR NIVEL 2' : '🔄 VOLVER A JUGAR NIVEL 1' }}
            </button>
            <p *ngIf="submissionError" role="alert">{{ submissionError }}</p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 180;
      padding: 14px;
      font-family: 'Outfit', system-ui, sans-serif;
    }

    .mc-shell {
      width: 100%;
      max-width: 440px;
      border-radius: 30px;
      border: 5px solid #f5dfc0;
      background: #ffffff;
      box-shadow: 0 18px 42px rgba(15, 23, 42, 0.55);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      max-height: 95%;
    }

    .mc-banner {
      background: linear-gradient(95deg, #fbbf24 0%, #f59e0b 50%, #f97316 100%);
      border-bottom: 4px solid #f5dfc0;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .trophy-crest {
      width: 56px;
      height: 56px;
      border-radius: 18px;
      background: #ffffff;
      border: 3px solid #f5dfc0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 30px;
      flex-shrink: 0;
      box-shadow: 0 4px 10px rgba(154, 52, 18, 0.3);
    }

    .title {
      font-size: 19px;
      font-weight: 900;
      color: #ffffff;
      margin: 0;
      text-shadow: 0 2px 4px rgba(154, 52, 18, 0.45);
    }

    .subtitle {
      font-size: 11.5px;
      font-weight: 800;
      color: #fff7ed;
    }

    .mc-body {
      padding: 14px 18px 18px;
      background: linear-gradient(180deg, #ffffff 0%, #fffaf0 100%);
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
    }

    .rewards-card {
      background: #ffffff;
      border: 3px solid #f5dfc0;
      border-radius: 20px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .reward-item {
      display: flex;
      align-items: center;
      gap: 10px;

      .reward-icon {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        background: #fff7ed;
        border: 2px solid #fed7aa;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        flex-shrink: 0;
      }

      strong {
        font-size: 13px;
        font-weight: 900;
        color: #1e293b;
      }

      p {
        margin: 1px 0 0;
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
      }
    }

    .stats-row {
      display: flex;
      justify-content: center;
      gap: 8px;
      flex-wrap: wrap;
      border-top: 2px dashed #f5dfc0;
      padding-top: 8px;
    }

    .stat-pill {
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
    }

    .xp-pill {
      background: #dcfce7;
      color: #15803d;
      border: 1.5px solid #86efac;
    }

    .soles-pill {
      background: #fef3c7;
      color: #b45309;
      border: 1.5px solid #fde68a;
    }

    .claimed-pill {
      background: #f1f5f9;
      color: #64748b;
      border: 1.5px solid #cbd5e1;
    }

    .actions-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .cartoon-btn {
      width: 100%;
      border-radius: 999px;
      border: 4px solid #f5dfc0;
      padding: 11px 18px;
      font-family: inherit;
      font-size: 14px;
      font-weight: 900;
      color: #ffffff;
      cursor: pointer;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
      transition: transform 0.12s ease;

      &:hover {
        transform: translateY(-2px);
      }
    }

    .cartoon-btn-orange {
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 45%, #f97316 100%);
      box-shadow: 0 4px 0 #c2410c, 0 8px 16px rgba(15, 23, 42, 0.25);
    }

    .cartoon-btn-teal {
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
      box-shadow: 0 4px 0 #0369a1, 0 8px 16px rgba(15, 23, 42, 0.2);
    }
  `]
})
export class ModuleCompleteModalComponent {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private gameApi = inject(GameApiService);

  public activeModal = this.questService.activeActivityModal;
  public submissionError = '';
  public isSubmitting = false;

  get isLevelTwo(): boolean {
    return this.activeModal() === 'level_two_complete';
  }

  get alreadyClaimedSoles(): boolean {
    return this.playerService.hasLevelSolesReward(1) || this.gameApi.levelRecords().length > 0;
  }

  get alreadyClaimedLevelTwoSoles(): boolean {
    const levelTwoId = this.gameApi.levelTwo()?.nivel_id;
    return this.playerService.hasLevelSolesReward(2) ||
      (Boolean(levelTwoId) && this.gameApi.levelRecords().some((record) => record.nivel === levelTwoId));
  }

  public finishModule(): void {
    if (this.isLevelTwo) {
      this.finishLevelTwo();
      return;
    }
    const firstCompletion = this.questService.quest().status !== 'completed';
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.finalizeLevel().subscribe({
      next: () => {
        this.isSubmitting = false;
        this.applyLevelCompletionRewards(firstCompletion);
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelSelectReturn();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  public replayCurrentLevel(): void {
    if (this.isLevelTwo) {
      this.replayLevelTwo();
      return;
    }
    this.replayLevelOne();
  }

  private finishLevelTwo(): void {
    const levelTwoId = this.gameApi.levelTwo()?.nivel_id;
    const firstCompletion = !levelTwoId ||
      this.gameApi.progresses().find((item) => item.nivel === levelTwoId)?.estado !== 'COMPLETADO';
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.finalizeLevelTwo().subscribe({
      next: () => {
        this.isSubmitting = false;
        if (firstCompletion) {
          this.playerService.addXp(250);
        }
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelTwoSelectReturn();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  private replayLevelTwo(): void {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.resetLevelTwo().pipe(
      switchMap(() => this.gameApi.startLevelTwo()),
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.questService.resetLevelTwoPassportState(false);
        this.questService.activeActivityModal.set('none');
        this.questService.requestLevelTwoReplay();
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  public replayLevelOne(): void {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    this.submissionError = '';
    this.gameApi.resetLevel().pipe(
      switchMap(() => this.gameApi.startLevel()),
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.questService.activeActivityModal.set('none');
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.submissionError = this.gameApi.getErrorMessage(error);
      },
    });
  }

  private applyLevelCompletionRewards(firstCompletion: boolean): void {
    if (firstCompletion) {
      this.playerService.addXp(250);
    }
    this.playerService.addItem({
      id: 'golden_key_module1',
      name: 'Llave Dorada de San Pedro',
      description: 'Antigua llave forjada en bronce y oro que desbloquea los caminos hacia los siguientes valles.',
      icon: '🗝️',
      category: 'key'
    });
    this.playerService.applyBackendAttribute({
      id: 'head_chullo_dorado',
      category: 'head',
      price: 0,
      hatValue: 'chullo_dorado',
    });
    this.questService.completeModuleOne();
  }
}
