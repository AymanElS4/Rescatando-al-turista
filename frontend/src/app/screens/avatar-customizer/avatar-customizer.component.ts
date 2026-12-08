import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { GameApiService } from '../../services/game-api.service';
import { map, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-avatar-customizer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="
      width: 100%;
      height: 100%;
      background-image: url('/assets/fondocaracteres.jpeg');
      background-size: cover;
      background-position: center top;
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
      color: #ffffff;
      border: 4px solid #484438;
      box-sizing: border-box;
    ">
      <!-- Filtro sutil para mantener el escenario claro -->
      <div style="
        position: absolute;
        inset: 0;
        background-color: rgba(15, 23, 42, 0.08);
        z-index: 1;
      "></div>

      <!-- Top Header Bar -->
      <div style="
        position: absolute;
        z-index: 20;
        top: 10px;
        left: 12px;
        right: 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      ">
        <!-- Back Button -->
        <button
          aria-label="Volver"
          (click)="handleBack()"
          class="stone-btn"
          style="
            width: 42px;
            height: 42px;
            padding: 0;
            border-radius: 50%;
            flex-shrink: 0;
          "
        >
          <span style="font-size: 16px;">◀</span>
        </button>

        <!-- Name input pill -->
        <input
          type="text"
          [(ngModel)]="name"
          placeholder="Nombre del Guía..."
          style="
            background-color: rgba(255, 255, 255, 0.94);
            border: 2px solid #5a5245;
            border-radius: 12px;
            padding: 5px 10px;
            font-size: 12.5px;
            font-weight: 800;
            color: #2b261f;
            text-align: center;
            flex: 1;
            max-width: 136px;
            min-width: 0;
            outline: none;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          "
        />

        <!-- Save Confirmation Button -->
        <button
          aria-label="Guardar personalización"
          (click)="handleSave()"
          class="stone-btn stone-btn-green"
          style="
            width: 42px;
            height: 42px;
            padding: 0;
            border-radius: 50%;
            flex-shrink: 0;
          "
        >
          <span style="font-size: 16px;">✔</span>
        </button>
      </div>

      <p *ngIf="apiMessage" role="alert" style="
        position: absolute;
        z-index: 25;
        left: 12px;
        right: 12px;
        bottom: 8px;
        margin: 0;
        padding: 8px 12px;
        border-radius: 10px;
        background: rgba(127, 29, 29, 0.92);
        color: #fff;
        font-size: 12px;
        text-align: center;
      ">{{ apiMessage }}</p>

      <!-- Main Interactive Stage: Character with Circular Category Orbs -->
      <div style="
        position: relative;
        z-index: 10;
        flex: 1;
        min-height: 0;
      ">
        <!-- Orbit of Round Category Buttons -->
        <div style="
          position: absolute;
          top: 9%;
          left: 50%;
          transform: translateX(-50%);
          width: min(94vw, 330px);
          height: min(60vh, 450px);
        ">
          <!-- Character Illustration Base -->
          <div style="
            position: absolute;
            left: 50%;
            bottom: 0;
            transform: translateX(-50%);
            width: min(78vw, 260px);
            height: min(42vh, 230px);
            overflow: visible;
            z-index: 5;
            pointer-events: none;
          ">
            <div style="position: absolute; inset: 0; overflow: hidden;">
              <img
                src="/assets/avatar_customizer/personaje_sin_fondo.webp"
                alt="Guía Turístico"
                style="
                  position: absolute;
                  top: 0;
                  left: 10%;
                  width: 80%;
                  height: auto;
                "
              />
            </div>

            <!-- Hat Layer Rendered on Head -->
            <img
              *ngIf="player().customization.hat === 'montera'"
              src="/assets/avatar_customizer/montera_hat_sin_fondo.webp"
              alt="Montera Cusqueña"
              style="
                position: absolute;
                top: -10%;
                left: 50%;
                transform: translateX(-50%);
                width: 42%;
                height: auto;
                z-index: 8;
                filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5));
              "
            />
            <span *ngIf="player().customization.hat === 'chullo'" style="position: absolute; top: -12%; left: 50%; transform: translateX(-50%); font-size: 42px; z-index: 8; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.5));">🧶</span>
            <span *ngIf="player().customization.hat === 'sombrero'" style="position: absolute; top: -12%; left: 50%; transform: translateX(-50%); font-size: 42px; z-index: 8; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.5));">👒</span>
            
            <!-- Gorra SVG -->
            <svg
              *ngIf="player().customization.hat === 'gorra'"
              viewBox="0 0 100 72"
              width="122"
              height="88"
              aria-hidden="true"
              style="
                position: absolute;
                top: -14%;
                left: 50%;
                transform: translateX(-50%);
                z-index: 8;
                filter: drop-shadow(0 4px 6px rgba(0,0,0,0.45));
              "
            >
              <path d="M16 49C18 27 35 11 56 11c17 0 28 13 30 34l9 4c-16 11-51 16-70 9-6-2-9-5-9-9Z" fill="#315f83" stroke="#263b4a" stroke-width="4" stroke-linejoin="round"/>
              <path d="M17 49c24-9 51-8 70-3l8 3c-13 13-47 18-68 12-7-2-11-6-10-12Z" fill="#244960" stroke="#263b4a" stroke-width="4" stroke-linejoin="round"/>
              <path d="M56 13c-8 11-11 24-10 39" fill="none" stroke="#7397a8" stroke-width="3" />
            </svg>

            <span *ngIf="player().customization.hat === 'chullo_dorado'" style="position: absolute; top: -14%; left: 50%; transform: translateX(-50%); font-size: 46px; z-index: 8; filter: drop-shadow(0 4px 8px rgba(245,158,11,0.6));">👑</span>

            <!-- Glasses Layer -->
            <span *ngIf="player().customization.glasses === 'classic'" style="position: absolute; top: 34%; left: 50%; transform: translateX(-50%); font-size: 24px; z-index: 9;">👓</span>
            <span *ngIf="player().customization.glasses === 'sunglasses'" style="position: absolute; top: 34%; left: 50%; transform: translateX(-50%); font-size: 24px; z-index: 9;">🕶️</span>
          </div>

          <!-- 1. Category Button: Skin Tone (Left) -->
          <button
            (click)="selectCategory('skin')"
            title="Tono de Piel"
            [style.border]="activeCategory === 'skin' ? '3px solid #f59e0b' : '2px solid #5a5245'"
            style="
              position: absolute;
              top: 110px;
              left: 4%;
              width: 50px;
              height: 50px;
              border-radius: 50%;
              background-color: #d3cbbb;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              box-shadow: none;
              overflow: hidden;
              z-index: 12;
            "
          >
            <div [style.background-color]="player().customization.skinTone || '#e8ac7c'" style="
              width: 22px;
              height: 22px;
              border-radius: 50%;
              border: 1.5px solid #5a5245;
            "></div>
          </button>

          <!-- 2. Category Button: Shirt / Prendas (Top Left) -->
          <button
            (click)="selectCategory('shirt')"
            title="Vestimenta / Camiseta"
            [style.border]="activeCategory === 'shirt' ? '2px solid #f59e0b' : '2px solid transparent'"
            style="
              position: absolute;
              top: 42px;
              left: 20%;
              width: 50px;
              height: 50px;
              border-radius: 50%;
              background-color: transparent;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              box-shadow: none;
              padding: 0;
              z-index: 12;
            "
          >
            <img src="/assets/avatar_customizer/cat_shirt_sin_fondo.webp" alt="Camiseta" style="width: 46px; height: 46px;" />
          </button>

          <!-- 3. Category Button: Hat / Montera (Top Center) -->
          <button
            (click)="selectCategory('hat')"
            title="Sombreros y Monteras"
            [style.border]="activeCategory === 'hat' ? '2px solid #f59e0b' : '2px solid transparent'"
            style="
              position: absolute;
              top: 18px;
              left: 50%;
              transform: translateX(-50%);
              width: 50px;
              height: 50px;
              border-radius: 50%;
              background-color: transparent;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              box-shadow: none;
              padding: 0;
              z-index: 15;
            "
          >
            <img src="/assets/avatar_customizer/cat_hat_sin_fondo.webp" alt="Sombrero" style="width: 46px; height: 46px; object-fit: contain;" />
          </button>

          <!-- 4. Category Button: Pants (Top Right) -->
          <button
            (click)="selectCategory('pants')"
            title="Pantalón"
            [style.border]="activeCategory === 'pants' ? '2px solid #f59e0b' : '2px solid transparent'"
            style="
              position: absolute;
              top: 42px;
              right: 20%;
              width: 50px;
              height: 50px;
              border-radius: 50%;
              background-color: transparent;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              box-shadow: none;
              padding: 0;
              z-index: 12;
            "
          >
            <img src="/assets/avatar_customizer/cat_pants_sin_fondo.webp" alt="Pantalón" style="width: 46px; height: 46px;" />
          </button>

          <!-- 5. Category Button: Glasses (Right) -->
          <button
            (click)="selectCategory('glasses')"
            title="Lentes y Accesorios"
            [style.border]="activeCategory === 'glasses' ? '2px solid #f59e0b' : '2px solid transparent'"
            style="
              position: absolute;
              top: 110px;
              right: 4%;
              width: 50px;
              height: 50px;
              border-radius: 50%;
              background-color: transparent;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              box-shadow: none;
              padding: 0;
              z-index: 12;
            "
          >
            <img src="/assets/avatar_customizer/cat_glasses_sin_fondo.webp" alt="Lentes" style="width: 46px; height: 46px;" />
          </button>
        </div>
      </div>

      <!-- Bottom Inventory Slot Grid (4x3 Stone Framed Slots) -->
      <div style="
        position: relative;
        z-index: 10;
        background-color: rgba(112, 145, 151, 0.62);
        border-top: none;
        padding: 10px 12px 12px;
        height: 32%;
        box-sizing: border-box;
        overflow: hidden;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0;
      ">
        <!-- 4x3 Slot Grid -->
        <div style="
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
          width: 100%;
          max-width: 270px;
        ">
          <!-- HATS CATEGORY -->
          <ng-container *ngIf="activeCategory === 'hat'">
            <button
              *ngFor="let item of hats"
              [disabled]="item.locked"
              (click)="selectHat(item)"
              [style.border]="player().customization.hat === item.id ? '3px solid #f59e0b' : 'none'"
              [style.background-color]="player().customization.hat === item.id ? 'rgba(246, 221, 175, 0.65)' : 'rgba(170, 190, 191, 0.5)'"
              [style.opacity]="item.locked ? 0.4 : 1"
              [style.cursor]="item.locked ? 'not-allowed' : 'pointer'"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                border-radius: 10px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                position: relative;
                box-shadow: none;
                padding: 3px;
              "
              [title]="item.name"
            >
              <img *ngIf="item.img" [src]="item.img" [alt]="item.name" style="width: 40px; height: 40px; object-fit: contain;" />
              <svg *ngIf="!item.img && item.id === 'gorra'" viewBox="0 0 100 72" width="38" height="28">
                <path d="M16 49C18 27 35 11 56 11c17 0 28 13 30 34l9 4c-16 11-51 16-70 9-6-2-9-5-9-9Z" fill="#315f83" stroke="#263b4a" stroke-width="4"/>
                <path d="M17 49c24-9 51-8 70-3l8 3c-13 13-47 18-68 12-7-2-11-6-10-12Z" fill="#244960" stroke="#263b4a" stroke-width="4"/>
              </svg>
              <span *ngIf="!item.img && item.id !== 'gorra'" style="font-size: 22px;">{{ item.icon }}</span>
              <span *ngIf="item.locked" style="position: absolute; top: 2px; right: 2px; font-size: 12px;">🔒</span>
            </button>
            <div
              *ngFor="let _ of getEmptySlots(12 - hats.length)"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border: none;
                border-radius: 10px;
              "
            ></div>
          </ng-container>

          <!-- SKIN CATEGORY -->
          <ng-container *ngIf="activeCategory === 'skin'">
            <button
              *ngFor="let item of skinTones"
              (click)="selectSkin(item.value)"
              [style.border]="player().customization.skinTone === item.value ? '3px solid #f59e0b' : 'none'"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                box-shadow: none;
              "
              [title]="item.label"
            >
              <div [style.background-color]="item.value" style="width: 30px; height: 30px; border-radius: 50%; border: 2px solid white;"></div>
            </button>
            <div
              *ngFor="let _ of getEmptySlots(12 - skinTones.length)"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border: none;
                border-radius: 10px;
              "
            ></div>
          </ng-container>

          <!-- SHIRT CATEGORY -->
          <ng-container *ngIf="activeCategory === 'shirt'">
            <button
              *ngFor="let item of shirtColors"
              (click)="selectShirt(item.value)"
              [style.border]="player().customization.outfitColor === item.value ? '3px solid #f59e0b' : 'none'"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                box-shadow: none;
              "
              [title]="item.label"
            >
              <div [style.background-color]="item.value" style="width: 30px; height: 30px; border-radius: 8px; border: 2px solid white;"></div>
            </button>
            <div
              *ngFor="let _ of getEmptySlots(12 - shirtColors.length)"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border: none;
                border-radius: 10px;
              "
            ></div>
          </ng-container>

          <!-- PANTS CATEGORY -->
          <ng-container *ngIf="activeCategory === 'pants'">
            <button
              *ngFor="let item of pantsColors"
              (click)="selectPants(item.value)"
              [style.border]="player().customization.pantsColor === item.value ? '3px solid #f59e0b' : 'none'"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                box-shadow: none;
              "
              [title]="item.label"
            >
              <div [style.background-color]="item.value" style="width: 30px; height: 30px; border-radius: 8px; border: 2px solid white;"></div>
            </button>
            <div
              *ngFor="let _ of getEmptySlots(12 - pantsColors.length)"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border: none;
                border-radius: 10px;
              "
            ></div>
          </ng-container>

          <!-- GLASSES CATEGORY -->
          <ng-container *ngIf="activeCategory === 'glasses'">
            <button
              *ngFor="let item of glassesList"
              (click)="selectGlasses(item.id)"
              [style.border]="player().customization.glasses === item.id ? '3px solid #f59e0b' : 'none'"
              [style.background-color]="player().customization.glasses === item.id ? 'rgba(246, 221, 175, 0.65)' : 'rgba(170, 190, 191, 0.5)'"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 22px;
                cursor: pointer;
                box-shadow: none;
              "
              [title]="item.name"
            >
              <span>{{ item.icon }}</span>
            </button>
            <div
              *ngFor="let _ of getEmptySlots(12 - glassesList.length)"
              style="
                aspect-ratio: 1;
                background-image: url('/assets/avatar_customizer/cuadrodeobjeto_sin_fondo.webp');
                background-size: 100% 100%;
                background-position: center;
                background-repeat: no-repeat;
                background-color: rgba(170, 190, 191, 0.5);
                border: none;
                border-radius: 10px;
              "
            ></div>
          </ng-container>
        </div>
      </div>
    </div>
  `
})
export class AvatarCustomizerComponent implements OnInit {
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private gameApi = inject(GameApiService);

  public player = this.playerService.player;
  public name = this.player().customization.name;
  public apiMessage = '';

  public activeCategory: 'hat' | 'skin' | 'shirt' | 'pants' | 'glasses' = 'hat';

  public skinTones = [
    { label: 'Cálido Natural', value: '#ffd7ba' },
    { label: 'Trigueño Andino', value: '#e8ac7c' },
    { label: 'Bronce Valle', value: '#c68642' },
    { label: 'Moreno Andino', value: '#8d5524' }
  ];

  public shirtColors = [
    { label: 'Blanco Tradicional', value: '#ffffff' },
    { label: 'Rojo Andino', value: '#b91c1c' },
    { label: 'Azul Lago', value: '#1d4ed8' },
    { label: 'Verde Valle', value: '#15803d' },
    { label: 'Dorado Sol', value: '#b45309' },
    { label: 'Negro Elegante', value: '#1e293b' }
  ];

  public pantsColors = [
    { label: 'Gris Oscuro', value: '#334155' },
    { label: 'Marrón Cuero', value: '#78350f' },
    { label: 'Azul Denim', value: '#1e3a8a' },
    { label: 'Beige Arena', value: '#d6d3d1' }
  ];

  get hats() {
    const goldenHat = this.gameApi.shopElementByKey('head_chullo_dorado');
    const hasChulloDorado = this.playerService.hasItem('chullo_dorado') ||
      this.player().customization.hat === 'chullo_dorado' ||
      (!!goldenHat && !!this.gameApi.ownedAvatarElement(goldenHat.elemento_id));
    return [
      {
        id: 'montera' as const,
        name: 'Montera Cusqueña',
        img: '/assets/avatar_customizer/montera_hat_sin_fondo.webp',
        locked: false
      },
      {
        id: 'chullo' as const,
        name: 'Chullo Andino',
        icon: '🧶',
        locked: false
      },
      {
        id: 'sombrero' as const,
        name: 'Sombrero de Paja',
        icon: '👒',
        locked: false
      },
      {
        id: 'gorra' as const,
        name: 'Gorra de Guía',
        icon: '🧢',
        locked: false
      },
      {
        id: 'chullo_dorado' as const,
        name: 'Chullo Sagrado Dorado',
        icon: '👑',
        locked: !hasChulloDorado
      },
      {
        id: 'none' as const,
        name: 'Sin Sombrero',
        icon: '🚫',
        locked: false
      }
    ];
  }

  public glassesList = [
    { id: 'none' as const, name: 'Sin lentes', icon: '🚫' },
    { id: 'classic' as const, name: 'Lentes Clásicos', icon: '👓' },
    { id: 'sunglasses' as const, name: 'Lentes de Sol', icon: '🕶️' }
  ];

  public getEmptySlots(count: number): number[] {
    return Array.from({ length: Math.max(0, count) });
  }

  ngOnInit(): void {
    this.gameApi.loadAvatarAndShop().subscribe({
      error: (error: unknown) => this.apiMessage = this.gameApi.getErrorMessage(error),
    });
  }

  public selectCategory(cat: 'hat' | 'skin' | 'shirt' | 'pants' | 'glasses'): void {
    this.activeCategory = cat;
  }

  public selectHat(item: any): void {
    if (item.locked) return;
    const shopKey = this.hatShopKeys[item.id as keyof typeof this.hatShopKeys];
    const shopItem = this.gameApi.shopElementByKey(shopKey);
    if (!shopItem) {
      this.apiMessage = `No se encontró "${item.name}" en la tienda del backend.`;
      return;
    }

    const owned = this.gameApi.ownedAvatarElement(shopItem.elemento_id);
    const acquire = owned
      ? of(owned)
      : this.gameApi.purchaseElement(shopItem.elemento_id).pipe(map((result) => result.elemento));
    acquire.pipe(
      switchMap((element) => this.gameApi.equipElement(element.avatar_elemento_id, true)),
    ).subscribe({
      next: () => {
        this.apiMessage = '';
        this.playerService.applyBackendAttribute({
          id: shopKey,
          category: 'head',
          price: 0,
          hatValue: item.id,
        });
      },
      error: (error: unknown) => this.apiMessage = this.gameApi.getErrorMessage(error),
    });
  }

  private readonly hatShopKeys = {
    montera: 'head_montera',
    chullo: 'head_chullo',
    sombrero: 'head_montera_azul',
    gorra: 'head_gorra',
    chullo_dorado: 'head_chullo_dorado',
    none: 'head_none',
  };

  public selectSkin(val: string): void {
    this.playerService.updateCustomization({ skinTone: val });
  }

  public selectShirt(val: string): void {
    this.playerService.updateCustomization({ outfitColor: val });
  }

  public selectPants(val: string): void {
    this.playerService.updateCustomization({ pantsColor: val });
  }

  public selectGlasses(val: any): void {
    this.playerService.updateCustomization({ glasses: val });
  }

  public handleBack(): void {
    this.gameService.setScreen('main_menu');
  }

  public handleSave(): void {
    this.playerService.updateCustomization({ name: this.name.trim() || 'Guía Inti' });
    localStorage.setItem('rpg_avatar_customized', 'true');
    this.gameService.setScreen('main_menu');
  }
}
