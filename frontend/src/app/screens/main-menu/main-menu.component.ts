import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';

@Component({
  selector: 'app-main-menu',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      flex: 1;
    }
  `],
  template: `
    <div style="
      width: 100%;
      height: 100%;
      flex: 1;
      background-image: url('/assets/menu_theme/main_bg.jpg');
      background-size: cover;
      background-position: center top;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 30px 20px 24px 20px;
      color: white;
      position: relative;
      overflow: hidden;
      box-sizing: border-box;
    ">
      <!-- Sombra de viñeta inferior para destacar botones de piedra -->
      <div style="
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 42%;
        background: linear-gradient(to top, rgba(15, 23, 42, 0.85) 0%, transparent 100%);
        pointer-events: none;
      "></div>

      <!-- Espacio superior para que respete el logotipo impreso en la imagen -->
      <div style="height: 34%;"></div>

      <!-- Tarjeta de Perfil del Jugador con Estilo Placa de Piedra -->
      <div style="
        position: relative;
        z-index: 10;
        padding: 12px 18px;
        display: flex;
        align-items: center;
        gap: 14px;
        background: linear-gradient(180deg, rgba(235, 230, 219, 0.95) 0%, rgba(196, 189, 174, 0.95) 100%);
        border: 3px solid #5a5245;
        border-bottom: 5px solid #3c362c;
        border-radius: 16px;
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.55);
        max-width: 340px;
        width: 100%;
      ">
        <div style="
          width: 54px;
          height: 54px;
          border-radius: 12px;
          border: 3px solid #3c362c;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          position: relative;
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.3);
        " [style.background-color]="player().customization.outfitColor">
          <span>🧑🏽</span>
          <span *ngIf="player().customization.hat === 'chullo'" style="position: absolute; top: -12px; font-size: 18px;">🧶</span>
          <span *ngIf="player().customization.hat === 'sombrero'" style="position: absolute; top: -12px; font-size: 18px;">👒</span>
          <span *ngIf="player().customization.hat === 'gorra'" style="position: absolute; top: -12px; font-size: 18px;">🧢</span>
          <span *ngIf="player().customization.hat === 'chullo_dorado'" style="position: absolute; top: -14px; font-size: 20px;">👑</span>
        </div>

        <div style="flex: 1; min-width: 0;">
          <div style="font-size: 16px; font-weight: 900; color: #2b261f; letter-spacing: 0.4px;">
            {{ player().customization.name }}
          </div>
          <div style="font-size: 12px; font-weight: 800; color: #5a5245; margin-top: 2px;">
            Nivel {{ player().level }} • {{ player().coins }} Intis
          </div>
        </div>
      </div>

      <!-- Botonera Principal con Estilo de Piedra Tallada -->
      <div style="
        position: relative;
        z-index: 10;
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 340px;
      ">
        <!-- Botón Principal de Gran Placa de Piedra: INICIAR PARTIDA -->
        <button
          (click)="handleStartGame()"
          class="stone-btn stone-btn-green"
          style="
            width: 100%;
            font-size: 17px;
            padding: 16px;
            border-radius: 16px;
            letter-spacing: 1px;
          "
        >
          <span style="font-size: 20px;">▶</span>
          <span>INICIAR PARTIDA</span>
        </button>

        <!-- Botón de Piedra: Personalizar Avatar -->
        <button
          (click)="handleGoToCustomizer()"
          class="stone-btn"
          style="
            width: 100%;
            font-size: 14px;
            padding: 12px;
          "
        >
          <span style="font-size: 16px;">👤</span>
          <span>Personalizar Avatar</span>
        </button>

        <!-- Fila Inferior de Botones de Piedra: Bitácora, Sonido y Ajustes -->
        <div style="display: flex; gap: 10px; align-items: center;">
          <!-- Bitácora -->
          <button
            (click)="handleOpenHistory()"
            class="stone-btn"
            style="flex: 1; font-size: 12px; padding: 12px 8px;"
          >
            <span style="font-size: 15px;">📖</span>
            <span>Bitácora</span>
          </button>

          <!-- Botón Circular de Piedra: Sonido -->
          <button
            (click)="handleToggleSound()"
            class="stone-btn stone-btn-round"
            [title]="settings().soundEnabled ? 'Sonido Activado' : 'Sonido Desactivado'"
            [style.background-color]="settings().soundEnabled ? '#dfdacd' : '#fee2e2'"
          >
            <span style="font-size: 20px;">{{ settings().soundEnabled ? '🔊' : '🔇' }}</span>
          </button>

          <!-- Botón Circular de Piedra: Ajustes -->
          <button
            (click)="handleOpenSettings()"
            class="stone-btn stone-btn-round"
            title="Ajustes de Juego"
          >
            <span style="font-size: 20px;">⚙️</span>
          </button>
        </div>
      </div>
    </div>
  `
})
export class MainMenuComponent {
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);

  public player = this.playerService.player;
  public settings = this.gameService.settings;

  public handleStartGame(): void {
    const hasCustomized = localStorage.getItem('rpg_avatar_customized') === 'true';
    this.gameService.setScreen(hasCustomized ? 'world_map' : 'customizer');
  }

  public handleGoToCustomizer(): void {
    this.gameService.setScreen('customizer');
  }

  public handleOpenHistory(): void {
    this.gameService.isHistoryOpen.set(true);
  }

  public handleToggleSound(): void {
    this.gameService.toggleSound();
  }

  public handleOpenSettings(): void {
    this.gameService.isPauseOpen.set(true);
  }
}
