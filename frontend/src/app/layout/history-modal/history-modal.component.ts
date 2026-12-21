import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';

@Component({
  selector: 'app-history-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop" *ngIf="isOpen()" (click)="close()">
      <div class="modal-box rpg-box animate-float" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="modal-header">
          <div>
            <h3>📖 BITÁCORA DEL GUÍA</h3>
            <span class="subtitle">Niveles completados, actividades y calificaciones</span>
          </div>
          <button type="button" class="close-x" (click)="close()">✕</button>
        </div>

        <!-- Soles Summary -->
        <div class="soles-banner">
          <span>🪙 Soles acumulados: <strong>{{ soles() }} Soles</strong></span>
          <span>🏆 Niveles: <strong>{{ completedLevels().length }}</strong></span>
        </div>

        <!-- History Records List -->
        <div class="history-list">
          <div class="section-title">Niveles Completados</div>
          <div *ngIf="completedLevels().length === 0" class="empty-state">
            <span>Aún no has completado ningún nivel. ¡Completa el Nivel 1 para ganar 100 Soles!</span>
          </div>
          <div *ngFor="let lvl of completedLevels()" class="level-item">
            <div class="item-header">
              <span class="item-title">🗺️ {{ lvl.levelName }}</span>
              <span class="item-time">{{ lvl.completedAt }}</span>
            </div>
            <div class="item-details">
              <span class="score-tag">Promedio: {{ lvl.averageScore }}/{{ lvl.maxScore }}</span>
              <span class="soles-tag">🪙 {{ lvl.solesAwarded }} Soles</span>
              <span class="status-tag">Completado ✓</span>
            </div>
          </div>

          <div class="section-title" style="margin-top: 6px;">Actividades y Notas</div>
          <div *ngIf="history().length === 0" class="empty-state">
            <span>Aún no tienes actividades registradas en tu bitácora. ¡Inicia una misión!</span>
          </div>

          <div *ngFor="let item of history()" class="history-item">
            <div class="item-header">
              <span class="item-title">
                <span class="level-badge">Nivel {{ item.levelId ?? 1 }}</span>
                {{ item.title }}
              </span>
              <span class="item-time">{{ item.timestamp }}</span>
            </div>
            <div class="item-details">
              <span class="score-tag">Nota: {{ item.score }}/{{ item.maxScore }} {{ item.gradeLabel ? '(' + item.gradeLabel + ')' : '' }}</span>
              <span class="attempts-tag" *ngIf="item.attempts">{{ item.attempts }} {{ item.attempts === 1 ? 'intento' : 'intentos' }}</span>
              <span class="status-tag">Completado ✓</span>
            </div>
            <p class="notes" *ngIf="item.notes">{{ item.notes }}</p>
          </div>
        </div>

        <button type="button" class="stone-btn stone-btn-green close-btn" (click)="close()">
          CERRAR BITÁCORA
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
      z-index: 190;
      padding: 12px;
    }

    .modal-box {
      width: 100%;
      max-width: 440px;
      padding: 16px 18px;
      background: #fffbeb;
      border: 4px solid #b45309;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 16px 36px rgba(0,0,0,0.6);
      max-height: 100%;
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #fde68a;
      padding-bottom: 8px;

      h3 {
        font-size: 15px;
        font-weight: 900;
        color: #78350f;
        margin: 0;
      }

      .subtitle {
        font-size: 11px;
        color: #92400e;
      }
    }

    .soles-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #fef3c7;
      border: 2px solid #f59e0b;
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 12px;
      color: #78350f;
    }

    .section-title {
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #92400e;
    }

    .close-x {
      background: #fef3c7;
      border: 2px solid #b45309;
      color: #78350f;
      border-radius: 6px;
      padding: 4px 8px;
      cursor: pointer;
      font-weight: 800;
      font-size: 11px;
    }

    .history-list {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-height: 140px;
    }

    .empty-state {
      padding: 14px;
      text-align: center;
      color: #64748b;
      font-size: 12px;
      background: rgba(255,255,255,0.6);
      border-radius: 8px;
    }

    .level-item {
      background: #ecfdf5;
      border: 2px solid #16a34a;
      border-radius: 10px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .history-item {
      background: #ffffff;
      border: 2px solid #fde68a;
      border-radius: 10px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      .item-title {
        font-size: 12px;
        font-weight: 800;
        color: #1e293b;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .level-badge {
        background: #fef3c7;
        border: 1px solid #f59e0b;
        color: #92400e;
        border-radius: 6px;
        padding: 1px 6px;
        font-size: 10px;
        font-weight: 900;
      }
      .item-time {
        font-size: 10px;
        color: #64748b;
        flex-shrink: 0;
      }
    }

    .item-details {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 10.5px;
      font-weight: 700;

      .score-tag {
        color: #15803d;
      }
      .soles-tag {
        color: #b45309;
      }
      .attempts-tag {
        color: #475569;
      }
      .status-tag {
        color: #0284c7;
      }
    }

    .notes {
      margin: 0;
      font-size: 11px;
      color: #475569;
      font-style: italic;
    }

    .close-btn {
      width: 100%;
      padding: 12px;
    }
  `]
})
export class HistoryModalComponent {
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);

  public isOpen = this.gameService.isHistoryOpen;
  public history = this.gameService.history;
  public completedLevels = this.gameService.completedLevels;
  public soles = this.playerService.soles;

  public close(): void {
    this.gameService.isHistoryOpen.set(false);
  }
}
