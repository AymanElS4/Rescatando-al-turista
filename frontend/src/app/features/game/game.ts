import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, effect, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import Phaser from "phaser";
import { AuthService } from "../../core/auth/auth.service";
import { GameSettingsService } from "../../core/settings/game-settings.service";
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
  protected readonly gameSettings = inject(GameSettingsService);
  private readonly router = inject(Router);

  @ViewChild("gameHost", { static: true })
  private gameHost!: ElementRef<HTMLDivElement>;

  private game?: Phaser.Game;

  private readonly settingsEffect = effect(() => {
    const preferences = this.gameSettings.preferences();
    const sound = this.game?.sound;
    if (sound) {
      sound.mute = !preferences.soundEnabled;
      sound.volume = preferences.sfxVolume;
    }
  });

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
    this.game.events.once("ready", () => this.applyAudioSettings());
  }

  ngOnDestroy(): void {
    this.game?.destroy(true);
  }

  private applyAudioSettings(): void {
    const sound = this.game?.sound;
    if (!sound) {
      return;
    }

    const preferences = this.gameSettings.preferences();
    sound.mute = !preferences.soundEnabled;
    sound.volume = preferences.sfxVolume;
  }
}