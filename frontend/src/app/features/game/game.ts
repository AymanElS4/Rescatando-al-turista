import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import Phaser from "phaser";
import { AuthService } from "../../core/auth/auth.service";
import { GameScene } from "./game-scene";

@Component({
  selector: "app-phaser-game",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./game.html",
  styleUrl: "./game.scss",
})
export class PhaserGameComponent implements AfterViewInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  @ViewChild("gameHost", { static: true })
  private gameHost!: ElementRef<HTMLDivElement>;

  private game?: Phaser.Game;

  logout(): void {
    this.auth.logout();
    void this.router.navigate(["/login"]);
  }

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