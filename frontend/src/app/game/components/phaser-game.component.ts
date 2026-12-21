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
  templateUrl: './phaser-game.component.html',
  styleUrl: './phaser-game.component.scss'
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
