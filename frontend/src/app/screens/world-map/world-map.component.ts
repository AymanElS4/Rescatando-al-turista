import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { QuestService } from '../../services/quest.service';
import confetti from 'canvas-confetti';

interface CityNode {
  id: number;
  name: string;
  subtitle: string;
  levelTitle: string;
  xPercent: number;
  yPercent: number;
  buildingImg: string;
  buildingWidth: number;
  description: string;
}

const CITIES: CityNode[] = [
  {
    id: 1,
    name: 'Aeropuerto',
    subtitle: 'Nivel 1: Saludos, Mochila y Speaking',
    levelTitle: 'Nivel 1: Aeropuerto',
    xPercent: 18,
    yPercent: 74,
    buildingImg: '/assets/farm_rpg/sliced/building_1.png',
    buildingWidth: 64,
    description: 'Terminal del aeropuerto. Interactúa con el turista, recupera su mochila en la faja de equipajes y supera las 4 actividades secuenciales.'
  },
  {
    id: 2,
    name: 'Mercado Textil',
    subtitle: 'Nivel 2: Precios y Transacciones',
    levelTitle: 'Nivel 2: Mercado',
    xPercent: 22,
    yPercent: 44,
    buildingImg: '/assets/farm_rpg/sliced/building_2.png',
    buildingWidth: 64,
    description: 'Pabellón artesanal tradicional donde se negocian artesanías en inglés.'
  },
  {
    id: 3,
    name: 'Estación Tren',
    subtitle: 'Nivel 3: Horarios y Boletos',
    levelTitle: 'Nivel 3: Tren Andino',
    xPercent: 48,
    yPercent: 62,
    buildingImg: '/assets/tiny_ranch/sliced/structures/barn_full.png',
    buildingWidth: 52,
    description: 'Andén ferroviario histórico hacia las alturas del valle.'
  },
  {
    id: 4,
    name: 'Casona',
    subtitle: 'Nivel 4: Platos Típicos',
    levelTitle: 'Nivel 4: Casona',
    xPercent: 48,
    yPercent: 32,
    buildingImg: '/assets/farm_rpg/sliced/building_3.png',
    buildingWidth: 60,
    description: 'Restaurante tradicional donde aprenderás expresiones gastronómicas.'
  },
  {
    id: 5,
    name: 'Mirador Cóndor',
    subtitle: 'Nivel 5: Clima y Senderismo',
    levelTitle: 'Nivel 5: Mirador',
    xPercent: 80,
    yPercent: 46,
    buildingImg: '/assets/tiny_ranch/sliced/structures/windmill_full.png',
    buildingWidth: 52,
    description: 'Ruta alta de senderismo, vocabulario de clima y primeros auxilios.'
  },
  {
    id: 6,
    name: 'El Santuario',
    subtitle: 'Nivel 6: Tour Guiado Final',
    levelTitle: 'Nivel 6: Santuario',
    xPercent: 78,
    yPercent: 18,
    buildingImg: '/assets/tiny_ranch/sliced/structures/house_blue_full.png',
    buildingWidth: 54,
    description: 'Templo ancestral donde presentarás tu tour guiado completo en inglés.'
  }
];

@Component({
  selector: 'app-world-map',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="
      width: 100%;
      height: 100%;
      flex: 1;
      min-height: 100%;
      background-color: #0f172a;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    ">
      <!-- Top Navigation Header -->
      <div style="
        position: absolute;
        top: 10px;
        left: 12px;
        right: 12px;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: space-between;
        pointer-events: none;
      ">
        <button
          (click)="handleBackToMenu()"
          class="stone-btn"
          style="
            pointer-events: auto;
            padding: 8px 14px;
            font-size: 11px;
            display: flex;
            align-items: center;
            gap: 6px;
            border-radius: 12px;
          "
        >
          <span>◀</span>
          <span>Menú Principal</span>
        </button>

        <!-- Current Player Key Indicator -->
        <div style="
          pointer-events: auto;
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(15, 23, 42, 0.9);
          border: 2px solid #f59e0b;
          border-radius: 12px;
          padding: 6px 12px;
          color: #fef08a;
          font-size: 11px;
          font-weight: 800;
          box-shadow: 0 4px 10px rgba(0,0,0,0.4);
        ">
          <span style="font-size: 16px;">🗝️</span>
          <span>{{ hasGoldenKey ? 'Llave Dorada Obtenida' : 'Completa Nivel 1' }}</span>
        </div>
      </div>

      <!-- Map Viewport with Peru Country/Valley Background -->
      <div style="
        width: 100%;
        height: 100%;
        position: relative;
        background-image: url('/assets/peru_map_bg.jpg');
        background-size: cover;
        background-position: center;
        overflow: hidden;
      ">
        <!-- SVG Connecting Paths between Level Nodes -->
        <svg style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5;">
          <defs>
            <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.8" />
              <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.8" />
            </linearGradient>
          </defs>
          <!-- 1 -> 2 (Aeropuerto -> Mercado) -->
          <line x1="18%" y1="74%" x2="22%" y2="44%" stroke="url(#routeGradient)" stroke-width="4" stroke-dasharray="6 4" />
          <!-- 2 -> 3 (Mercado -> Estación Tren) -->
          <line x1="22%" y1="44%" x2="48%" y2="62%" stroke="url(#routeGradient)" stroke-width="4" stroke-dasharray="6 4" />
          <!-- 3 -> 4 (Tren -> Casona) -->
          <line x1="48%" y1="62%" x2="48%" y2="32%" stroke="url(#routeGradient)" stroke-width="4" stroke-dasharray="6 4" />
          <!-- 4 -> 5 (Casona -> Mirador) -->
          <line x1="48%" y1="32%" x2="80%" y2="46%" stroke="url(#routeGradient)" stroke-width="4" stroke-dasharray="6 4" />
          <!-- 5 -> 6 (Mirador -> El Santuario) -->
          <line x1="80%" y1="46%" x2="78%" y2="18%" stroke="url(#routeGradient)" stroke-width="4" stroke-dasharray="6 4" />
        </svg>

        <!-- Cities / Level Nodes -->
        <div
          *ngFor="let city of cities"
          (click)="handleCityClick(city)"
          [style.left.%]="city.xPercent"
          [style.top.%]="city.yPercent"
          style="
            position: absolute;
            transform: translate(-50%, -50%);
            display: flex;
            flex-direction: column;
            align-items: center;
            cursor: pointer;
            z-index: 10;
            transition: transform 0.15s ease;
          "
        >
          <!-- Level indicator pill -->
          <div
            [style.background-color]="isCityUnlocked(city) ? '#16a34a' : (canUnlockNow(city) ? '#eab308' : '#334155')"
            [style.box-shadow]="isCityUnlocked(city) ? '0 0 10px rgba(34, 197, 94, 0.6)' : '0 2px 4px rgba(0,0,0,0.4)'"
            style="
              color: #ffffff;
              border: 1.5px solid #ffffff;
              border-radius: 10px;
              padding: 2px 7px;
              font-size: 10px;
              font-weight: 900;
              margin-bottom: 2px;
              display: flex;
              align-items: center;
              gap: 3px;
              white-space: nowrap;
            "
          >
            <span>★</span>
            <span>Nivel {{ city.id }}</span>
          </div>

          <!-- Sprite with lock/unlock badge -->
          <div style="position: relative; display: flex; alignItems: center; justify-content: center;">
            <img
              [src]="city.buildingImg"
              [alt]="city.name"
              [style.width.px]="city.buildingWidth"
              [style.filter]="isCityUnlocked(city) || canUnlockNow(city) ? 'drop-shadow(0 6px 8px rgba(0,0,0,0.5))' : 'grayscale(60%) opacity(75%) drop-shadow(0 4px 6px rgba(0,0,0,0.5))'"
              style="
                height: auto;
                object-fit: contain;
                image-rendering: pixelated;
              "
            />
            <div
              [style.background-color]="isCityUnlocked(city) ? '#16a34a' : (canUnlockNow(city) ? '#eab308' : '#dc2626')"
              style="
                position: absolute;
                top: -4px;
                right: -6px;
                border: 2px solid #ffffff;
                border-radius: 50%;
                width: 22px;
                height: 22px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                box-shadow: 0 2px 6px rgba(0,0,0,0.4);
                font-size: 11px;
              "
            >
              <span>{{ isCityUnlocked(city) ? '🔓' : '🔒' }}</span>
            </div>
          </div>

          <!-- Level title under sprite -->
          <div
            [style.color]="isCityUnlocked(city) ? '#fef3c7' : '#94a3b8'"
            [style.border]="isCityUnlocked(city) ? '1px solid rgba(245, 158, 11, 0.6)' : '1px solid #475569'"
            style="
              margin-top: 3px;
              background-color: rgba(15, 23, 42, 0.85);
              padding: 2px 8px;
              border-radius: 6px;
              font-size: 11px;
              font-weight: 800;
              white-space: nowrap;
              box-shadow: 0 2px 4px rgba(0,0,0,0.4);
            "
          >
            {{ city.name }}
          </div>
        </div>
      </div>

      <!-- Module 2 Modal (Desbloqueo de Doña Rosa) -->
      <div *ngIf="showModule2Modal" style="
        position: absolute;
        inset: 0;
        background-color: rgba(15, 23, 42, 0.92);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 150;
        padding: 16px;
      ">
        <div class="rpg-box" style="
          width: 100%;
          max-width: 380px;
          padding: 20px;
          background-color: #ffffff;
          display: flex;
          flex-direction: column;
          gap: 12px;
          text-align: center;
          border-radius: 16px;
        ">
          <div style="display: flex; justify-content: center;">
            <div style="
              width: 60px;
              height: 60px;
              border-radius: 50%;
              background-color: #dcfce7;
              border: 3px solid #16a34a;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 28px;
            ">🧶</div>
          </div>
          <div>
            <span style="
              background-color: #dcfce7;
              color: #15803d;
              padding: 3px 12px;
              border-radius: 12px;
              font-size: 11px;
              font-weight: 900;
              text-transform: uppercase;
            ">¡Módulo 2 Desbloqueado!</span>
            <h3 style="font-size: 18px; font-weight: 900; color: #1e293b; margin-top: 6px;">
              Mercado de Artesanías de Doña Rosa
            </h3>
          </div>
          <p style="font-size: 12px; color: #475569; line-height: 1.4;">
            ¡Has usado la <strong>Llave Dorada</strong> con éxito! Las puertas del mercado han quedado abiertas para tus próximas aventuras.
          </p>
          <button
            (click)="showModule2Modal = false"
            class="stone-btn stone-btn-green"
            style="width: 100%; padding: 12px; font-size: 14px;"
          >
            <span>Volver al Mapa del Valle</span>
          </button>
        </div>
      </div>
    </div>
  `
})
export class WorldMapComponent {
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private questService = inject(QuestService);

  public cities = CITIES;
  public showModule2Modal = false;

  get hasGoldenKey(): boolean {
    const p = this.playerService.player();
    const q = this.questService.quest();
    return this.playerService.hasItem('golden_key_module1') ||
      p.inventory.some(i => i.id.includes('key') || i.id.includes('golden')) ||
      q.status === 'completed' ||
      q.currentStepIndex >= 4;
  }

  public isCityUnlocked(city: CityNode): boolean {
    if (city.id === 1) return true;
    return this.gameService.modules().find(m => m.id === city.id)?.isUnlocked || false;
  }

  public canUnlockNow(city: CityNode): boolean {
    if (city.id === 2) return this.hasGoldenKey;
    return false;
  }

  public handleBackToMenu(): void {
    this.gameService.setScreen('main_menu');
  }

  public handleCityClick(city: CityNode): void {
    if (city.id === 1) {
      this.gameService.currentModuleId.set(1);
      this.gameService.setScreen('town_map');
      return;
    }

    if (city.id === 2) {
      if (this.hasGoldenKey) {
        const isModule2Unlocked = this.gameService.modules().find(m => m.id === 2)?.isUnlocked || false;
        if (!isModule2Unlocked) {
          this.gameService.unlockModule(2);
          try {
            confetti({ particleCount: 80, spread: 70, origin: { y: 0.5 } });
          } catch {}
        }
        this.showModule2Modal = true;
      } else {
        this.gameService.showFeedback({
          title: '¡Inténtalo de nuevo! / Try Again!',
          message: 'Este camino hacia el Mercado está cerrado con un candado sagrado. Para abrirlo, completa las 4 actividades del Nivel 1 en el Aeropuerto.',
          isSuccess: false,
          tip: 'Toca el Nivel 1 (Aeropuerto) y ayuda al turista con su mochila.'
        });
      }
      return;
    }

    this.gameService.showFeedback({
      title: '¡Inténtalo de nuevo! / Try Again!',
      message: `El ${city.levelTitle} está cerrado con candado. Completa los niveles anteriores en orden para desbloquearlo.`,
      isSuccess: false,
      tip: 'Completa el Nivel 1 para avanzar en el Valle.'
    });
  }
}
