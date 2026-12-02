import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pause-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" *ngIf="isOpen()">
      <div class="modal-box rpg-box-dark animate-float">
        <!-- Header -->
        <div class="modal-header">
          <h3>⚙️ AJUSTES Y OPCIONES</h3>
          <button type="button" class="close-x" (click)="close()">✕</button>
        </div>

        <!-- Options list -->
        <div class="settings-list">
          <div class="setting-row">
            <span>Efectos de Sonido</span>
            <button 
              type="button" 
              class="toggle-btn" 
              [class.active]="settings().soundEnabled"
              (click)="toggleSound()">
              {{ settings().soundEnabled ? 'ACTIVADO' : 'SILENCIADO' }}
            </button>
          </div>

          <div class="setting-row">
            <span>Modo Marco Celular (Redmi 15C)</span>
            <button 
              type="button" 
              class="toggle-btn" 
              [class.active]="settings().phoneFrameView"
              (click)="toggleFrame()">
              {{ settings().phoneFrameView ? 'MARCO' : 'PANTALLA COMPLETA' }}
            </button>
          </div>

          <div class="setting-row">
            <span>Velocidad de Texto</span>
            <span class="value-tag">Rápida</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="modal-actions">
          <button type="button" class="rpg-btn rpg-btn-red reset-btn" (click)="resetGame()">
            ⚠️ Reiniciar Todo el Progreso
          </button>

          <button type="button" class="stone-btn stone-btn-green resume-btn" (click)="close()">
            Reanudar Partida
          </button>
        </div>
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
      padding: 16px;
    }

    .modal-box {
      width: 100%;
      max-width: 380px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-shadow: 0 16px 36px rgba(0,0,0,0.7);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #334155;
      padding-bottom: 8px;

      h3 {
        font-size: 15px;
        font-weight: 900;
        color: #f59e0b;
        margin: 0;
      }
    }

    .close-x {
      background: #334155;
      border: 1px solid #475569;
      color: white;
      border-radius: 6px;
      padding: 4px 8px;
      cursor: pointer;
      font-weight: 800;
      font-size: 11px;
    }

    .settings-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .setting-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      color: #e2e8f0;
      font-weight: 700;
    }

    .toggle-btn {
      background: #334155;
      border: 1px solid #475569;
      color: #94a3b8;
      padding: 6px 12px;
      border-radius: 8px;
      font-weight: 800;
      font-size: 11px;
      cursor: pointer;

      &.active {
        background: #16a34a;
        color: white;
        border-color: #22c55e;
      }
    }

    .value-tag {
      font-size: 12px;
      color: #38bdf8;
    }

    .modal-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 10px;
    }

    .reset-btn {
      padding: 10px;
      font-size: 12px;
    }

    .resume-btn {
      padding: 12px;
      font-size: 14px;
    }
  `]
})
export class PauseModalComponent {
  private gameService = inject(GameService);

  public isOpen = this.gameService.isPauseOpen;
  public settings = this.gameService.settings;

  public toggleSound(): void {
    this.gameService.toggleSound();
  }

  public toggleFrame(): void {
    const nextVal = !this.settings().phoneFrameView;
    this.gameService.updateSettings({ phoneFrameView: nextVal });
  }

  public resetGame(): void {
    if (confirm('¿Estás seguro de que deseas reiniciar todo el progreso del juego?')) {
      this.gameService.resetAllProgress();
    }
  }

  public close(): void {
    this.gameService.isPauseOpen.set(false);
  }
}
