import { Component, ElementRef, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as Phaser from 'phaser';
import { AirportScene } from '../scenes/airport.scene';
import { PlayerService } from '../../services/player.service';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';

@Component({
  selector: 'app-phaser-game',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="phaser-container" #gameContainer>
      <!-- On-screen Virtual D-Pad & Controls for Mobile / Touch / Quick Click -->
      <div class="virtual-controls">
        <div class="dpad">
          <button 
            type="button"
            class="dpad-btn up"
            (pointerdown)="setDir('up', true)"
            (pointerup)="setDir('up', false)"
            (pointerleave)="setDir('up', false)">
            ▲
          </button>
          <button 
            type="button"
            class="dpad-btn left"
            (pointerdown)="setDir('left', true)"
            (pointerup)="setDir('left', false)"
            (pointerleave)="setDir('left', false)">
            ◀
          </button>
          <button 
            type="button"
            class="dpad-btn right"
            (pointerdown)="setDir('right', true)"
            (pointerup)="setDir('right', false)"
            (pointerleave)="setDir('right', false)">
            ▶
          </button>
          <button 
            type="button"
            class="dpad-btn down"
            (pointerdown)="setDir('down', true)"
            (pointerup)="setDir('down', false)"
            (pointerleave)="setDir('down', false)">
            ▼
          </button>
        </div>

        <div class="action-buttons">
          <button 
            type="button"
            class="action-btn interact-btn"
            (click)="triggerInteract()">
            <span class="icon">💬</span>
            <span class="label">HABLAR</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      position: relative;
    }

    .phaser-container {
      width: 100%;
      height: 100%;
      position: relative;
      background-color: #0b0f19;
      overflow: hidden;
      display: flex;
      justify-content: center;
      align-items: center;

      canvas {
        display: block;
        margin: 0 auto;
        border-radius: 8px;
      }
    }

    .virtual-controls {
      position: absolute;
      bottom: 20px;
      left: 16px;
      right: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      pointer-events: none;
      z-index: 30;
    }

    .dpad {
      pointer-events: auto;
      width: 130px;
      height: 130px;
      position: relative;
    }

    .dpad-btn {
      position: absolute;
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
      border: 2px solid #38bdf8;
      color: #38bdf8;
      font-size: 16px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
      user-select: none;
      touch-action: none;
      transition: transform 0.08s ease, background 0.08s;

      &:active {
        transform: scale(0.92);
        background: #0284c7;
        color: #ffffff;
      }

      &.up {
        top: 0;
        left: 43px;
      }
      &.left {
        top: 43px;
        left: 0;
      }
      &.right {
        top: 43px;
        right: 0;
      }
      &.down {
        bottom: 0;
        left: 43px;
      }
    }

    .action-buttons {
      pointer-events: auto;
    }

    .action-btn {
      width: 66px;
      height: 66px;
      border-radius: 50%;
      background: linear-gradient(180deg, #22c55e 0%, #15803d 100%);
      border: 3px solid #ffffff;
      color: #ffffff;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
      transition: transform 0.1s ease;
      touch-action: manipulation;

      &:active {
        transform: scale(0.9);
      }

      .icon {
        font-size: 20px;
      }

      .label {
        font-size: 9px;
        font-weight: 900;
        margin-top: 2px;
        letter-spacing: 0.5px;
      }
    }
  `]
})
export class PhaserGameComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('gameContainer', { static: true }) gameContainerRef!: ElementRef<HTMLDivElement>;

  private gameInstance: Phaser.Game | null = null;
  private airportScene: AirportScene | null = null;

  constructor(
    private playerService: PlayerService,
    private questService: QuestService,
    private gameService: GameService
  ) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.initPhaser();
  }

  private initPhaser(): void {
    const container = this.gameContainerRef.nativeElement;
    const width = Math.min(container.clientWidth || 440, 460);
    const height = Math.min(container.clientHeight || 620, 620);

    this.airportScene = new AirportScene(this.playerService, this.questService, this.gameService);

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: container,
      width: width,
      height: height,
      transparent: true,
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false
        }
      },
      scene: [this.airportScene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      }
    };

    this.gameInstance = new Phaser.Game(config);
  }

  public setDir(direction: 'up' | 'down' | 'left' | 'right', isPressed: boolean): void {
    if (!this.airportScene) return;
    this.airportScene.virtualInput[direction] = isPressed;
  }

  public triggerInteract(): void {
    if (!this.airportScene) return;
    this.airportScene.virtualInput.interact = true;
  }

  ngOnDestroy(): void {
    if (this.gameInstance) {
      this.gameInstance.destroy(true);
      this.gameInstance = null;
    }
  }
}
