import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { QuestService } from '../../services/quest.service';
import { ExerciseType, GameApiService } from '../../services/game-api.service';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-game-hud',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="screen() === 'town_map'" style="
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      padding: 8px 10px;
      z-index: 40;
      display: flex;
      flex-direction: column;
      gap: 6px;
      pointer-events: none;
    ">
      <!-- Top Bar Stats -->
      <div style="
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        pointer-events: auto;
        gap: 4px;
      ">
        <!-- Player Level & XP -->
        <div 
          class="rpg-box"
          style="
            padding: 3px 6px;
            display: flex;
            align-items: center;
            gap: 6px;
            background-color: #fffbeb;
            border-width: 2px;
          "
        >
          <div style="
            font-size: 11px;
            font-weight: 900;
            color: #78350f;
          ">
            LV.{{ player().level }}
          </div>
          <div style="display: flex; flex-direction: column; gap: 1px;">
            <div style="
              width: 52px;
              height: 5px;
              background-color: #cbd5e1;
              border-radius: 3px;
              overflow: hidden;
            ">
              <div [style.width.%]="Math.min(100, (player().xp % 300) / 3)" style="
                height: 100%;
                background-color: #10b981;
                border-radius: 3px;
                transition: width 0.3s ease;
              "></div>
            </div>
            <div style="font-size: 8.5px; color: #64748b; font-weight: 800;">
              {{ player().xp % 300 }}/300 XP
            </div>
          </div>
        </div>

        <!-- Coins (Intis) -->
        <div 
          class="rpg-box"
          style="
            padding: 3px 6px;
            display: flex;
            align-items: center;
            gap: 4px;
            border-width: 2px;
            background-color: #fffbeb;
          "
        >
          <span style="font-size: 13px;">🪙</span>
          <span style="font-size: 11px; font-weight: 900; color: #92400e;">
            {{ player().coins }} Intis
          </span>
        </div>

        <!-- Controls Row -->
        <div style="display: flex; align-items: center; gap: 4px;">
          <!-- Online/Offline Mode -->
          <button
            (click)="toggleOnlineMode()"
            [title]="settings().isOnlineMode ? 'Modo Online' : 'Modo Offline'"
            [style.background-color]="settings().isOnlineMode ? '#dcfce7' : '#fed7aa'"
            [style.color]="settings().isOnlineMode ? '#15803d' : '#9a3412'"
            style="
              padding: 4px 6px;
              border-radius: 6px;
              border: 2px solid #78350f;
              font-size: 9px;
              font-weight: 900;
              display: flex;
              align-items: center;
              gap: 2px;
              cursor: pointer;
            "
          >
            <span>{{ settings().isOnlineMode ? '📶 Online' : '📴 Offline' }}</span>
          </button>

          <!-- Toggle Sound -->
          <button
            (click)="toggleSound()"
            [title]="settings().soundEnabled ? 'Silenciar Sonido' : 'Activar Sonido'"
            style="
              width: 28px;
              height: 28px;
              border-radius: 6px;
              border: 2px solid #78350f;
              background-color: #fef3c7;
              color: #92400e;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
            "
          >
            <span style="font-size: 13px;">{{ settings().soundEnabled ? '🔊' : '🔇' }}</span>
          </button>

          <!-- Bitácora -->
          <button
            (click)="openHistory()"
            title="Bitácora de Aprendizaje"
            style="
              width: 28px;
              height: 28px;
              border-radius: 6px;
              border: 2px solid #78350f;
              background-color: #fef3c7;
              color: #92400e;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
            "
          >
            <span style="font-size: 13px;">📖</span>
          </button>

          <!-- Selector de Actividades Desplegable -->
          <div style="position: relative;">
            <button
              (click)="isActivitiesMenuOpen = !isActivitiesMenuOpen"
              title="Lista de Actividades del Nivel 1"
              style="
                padding: 4px 6px;
                border-radius: 6px;
                border: 2px solid #78350f;
                background-color: #fef3c7;
                color: #92400e;
                font-size: 9px;
                font-weight: 900;
                display: flex;
                align-items: center;
                gap: 2px;
                cursor: pointer;
              "
            >
              <span>Actividades</span>
              <span style="font-size: 8px;">▼</span>
            </button>

            <!-- Menú Desplegable -->
            <div *ngIf="isActivitiesMenuOpen" style="
              position: absolute;
              top: 32px;
              right: 0;
              width: 220px;
              background-color: #ffffff;
              border: 2px solid #b45309;
              border-radius: 8px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.25);
              padding: 6px;
              display: flex;
              flex-direction: column;
              gap: 4px;
              z-index: 50;
            ">
              <button
                (click)="handleSelectActivity(1)"
                style="
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  padding: 7px;
                  border-radius: 6px;
                  border: 1px solid #cbd5e1;
                  background-color: #ffffff;
                  color: #1e293b;
                  font-size: 11px;
                  font-weight: 700;
                  cursor: pointer;
                  text-align: left;
                "
              >
                <span>🎒</span>
                <div style="flex: 1;">
                  <div>Actividad 1: Equipaje</div>
                  <div style="font-size: 9px; color: #64748b;">Mochila en el carrusel</div>
                </div>
                <span *ngIf="quest().currentStepIndex > 1">✔</span>
              </button>

              <button
                (click)="handleSelectActivity(2)"
                style="
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  padding: 7px;
                  border-radius: 6px;
                  border: 1px solid #cbd5e1;
                  background-color: #ffffff;
                  color: #1e293b;
                  font-size: 11px;
                  font-weight: 700;
                  cursor: pointer;
                  text-align: left;
                "
              >
                <span>🔗</span>
                <div style="flex: 1;">
                  <div>Actividad 2: Sopa de Letras</div>
                  <div style="font-size: 9px; color: #64748b;">Clima de Lima (Taxis)</div>
                </div>
                <span *ngIf="quest().currentStepIndex > 2">✔</span>
              </button>

              <button
                (click)="handleSelectActivity(3)"
                style="
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  padding: 7px;
                  border-radius: 6px;
                  border: 1px solid #cbd5e1;
                  background-color: #ffffff;
                  color: #1e293b;
                  font-size: 11px;
                  font-weight: 700;
                  cursor: pointer;
                  text-align: left;
                "
              >
                <span>☀️</span>
                <div style="flex: 1;">
                  <div>Actividad 3: Familia</div>
                  <div style="font-size: 9px; color: #64748b;">Unir con líneas (Exterior)</div>
                </div>
                <span *ngIf="quest().currentStepIndex > 3">✔</span>
              </button>

              <button
                (click)="handleSelectActivity(4)"
                style="
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  padding: 7px;
                  border-radius: 6px;
                  border: 1px solid #cbd5e1;
                  background-color: #ffffff;
                  color: #1e293b;
                  font-size: 11px;
                  font-weight: 700;
                  cursor: pointer;
                  text-align: left;
                "
              >
                <span>🎙️</span>
                <div style="flex: 1;">
                  <div>Actividad 4: Speaking</div>
                  <div style="font-size: 9px; color: #64748b;">Una recomendación para Lima</div>
                </div>
                <span *ngIf="quest().currentStepIndex > 4 || quest().status === 'completed'">✔</span>
              </button>
            </div>
          </div>

          <!-- Pausa y Ajustes -->
          <button
            (click)="openPause()"
            title="Pausa y Ajustes"
            style="
              width: 28px;
              height: 28px;
              border-radius: 6px;
              border: 2px solid #78350f;
              background-color: #fef3c7;
              color: #92400e;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
            "
          >
            <span style="font-size: 13px;">⏸</span>
          </button>
        </div>
      </div>

      <!-- Línea 2: Controles dentro de nivel -->
      <div style="
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        pointer-events: auto;
      ">
        <button
          (click)="exitToMap()"
          style="
            background-color: rgba(15, 23, 42, 0.92);
            border: 1.5px solid #38bdf8;
            border-radius: 6px;
            padding: 4px 8px;
            color: #ffffff;
            fontSize: 10px;
            font-weight: 800;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 4px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            flex-shrink: 0;
          "
        >
          <span>◀</span>
          <span>Mapa</span>
        </button>

        <div
          *ngIf="currentStep"
          class="rpg-box"
          style="
            flex: 1;
            min-width: 0;
            padding: 4px 8px;
            background-color: #ffffff;
            border-width: 1.5px;
            border-color: #f59e0b;
            display: flex;
            align-items: center;
            gap: 6px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.15);
          "
        >
          <span style="color: #b45309; font-size: 12px; flex-shrink: 0;">🧭</span>
          <div style="flex: 1; min-width: 0;">
            <div style="
              font-size: 10.5px;
              font-weight: 800;
              color: #1e293b;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            ">
              {{ currentStep.instruction }}
            </div>
          </div>
        </div>

        <button
          (click)="handleRestartLevel()"
          title="Reiniciar Nivel 1"
          style="
            background-color: rgba(15, 23, 42, 0.92);
            border: 1.5px solid #f59e0b;
            border-radius: 6px;
            padding: 4px 8px;
            color: #fef3c7;
            font-size: 10px;
            font-weight: 800;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 3px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            flex-shrink: 0;
          "
        >
          <span>↺</span>
          <span>Reiniciar</span>
        </button>
      </div>
    </div>
  `
})
export class GameHudComponent {
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private questService = inject(QuestService);
  private gameApi = inject(GameApiService);

  public screen = this.gameService.screen;
  public player = this.playerService.player;
  public quest = this.questService.quest;
  public settings = this.gameService.settings;
  public isActivitiesMenuOpen = false;
  public Math = Math;

  get currentStep() {
    const q = this.quest();
    return q?.steps && q.steps[q.currentStepIndex];
  }

  public toggleOnlineMode(): void {
    this.gameService.updateSettings({ isOnlineMode: !this.settings().isOnlineMode });
  }

  public toggleSound(): void {
    this.gameService.toggleSound();
  }

  public openHistory(): void {
    this.gameService.isHistoryOpen.set(true);
  }

  public openPause(): void {
    this.gameService.isPauseOpen.set(true);
  }

  public exitToMap(): void {
    this.gameService.setScreen('world_map');
  }

  public handleRestartLevel(): void {
    if (!confirm('¿Deseas reiniciar el Nivel 1 para jugarlo desde el inicio?')) return;

    this.gameApi.resetLevel().pipe(
      switchMap(() => this.gameApi.startLevel()),
    ).subscribe({
      error: (error: unknown) => this.gameService.showFeedback({
        title: 'No se pudo reiniciar el nivel',
        message: this.gameApi.getErrorMessage(error),
        isSuccess: false,
      }),
    });
  }

  public handleSelectActivity(actIndex: number): void {
    this.isActivitiesMenuOpen = false;
    const exerciseTypes: Partial<Record<number, ExerciseType>> = {
      1: 'BUSCAR_OBJETOS',
      2: 'SOPA_DE_LETRAS',
      3: 'UNIR_CON_LINEAS',
      4: 'ORAL',
    };
    const exerciseType = exerciseTypes[actIndex];
    const prerequisite = exerciseType
      ? this.gameApi.getIncompletePrerequisite(exerciseType)
      : null;
    if (prerequisite) {
      this.gameService.showFeedback({
        title: 'Completa el ejercicio anterior',
        message: prerequisite.enunciado,
        isSuccess: false,
        primaryActionLabel: 'ENTENDIDO',
      });
      return;
    }

    switch (actIndex) {
      case 1:
        this.questService.airportZone.set('interior');
        this.questService.suitcasesVisible.set(true);
        this.questService.activeActivityModal.set('activity_1_intro');
        break;
      case 2:
        this.questService.airportZone.set('exterior_taxi');
        this.questService.activeActivityModal.set('activity_2_intro');
        break;
      case 3:
        this.questService.airportZone.set('exterior_doors');
        this.questService.activeActivityModal.set('activity_3_intro');
        break;
      case 4:
        this.questService.airportZone.set('exterior_doors');
        this.questService.activeActivityModal.set('listening_speaking');
        break;
    }
  }
}
