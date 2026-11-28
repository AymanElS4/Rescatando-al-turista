import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from "@angular/core";
import Phaser from "phaser";
import { GameScene } from "./game-scene";

@Component({
  selector: "app-phaser-game",
  standalone: true,
  template: '<div #gameHost class="game-host"></div>',
})
export class PhaserGameComponent implements AfterViewInit, OnDestroy {
  @ViewChild("gameHost", { static: true })
  private gameHost!: ElementRef<HTMLDivElement>;

  private game?: Phaser.Game;

  ngAfterViewInit(): void {
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 960,
      height: 540,
      parent: this.gameHost.nativeElement,
      backgroundColor: "#102a43",
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [GameScene],
    });
  }

  ngOnDestroy(): void {
    this.game?.destroy(true);
  }
}