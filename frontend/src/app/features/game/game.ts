import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, effect, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import Phaser from "phaser";
import { AuthService } from "../../core/auth/auth.service";
import { GameSettingsService } from "../../core/settings/game-settings.service";
import { AirportScene } from "../../game/scenes/airport.scene";
import { LevelSelectScene } from "../../game/scenes/level-select.scene";
import { LoadingScene } from "../../game/scenes/loading.scene";
import { MainMenuScene } from "../../game/scenes/main-menu.scene";
import { CharacterCustomizationScene } from "../../game/scenes/character-customization.scene";
import { PlayerService } from "../../services/player.service";
import { QuestService } from "../../services/quest.service";
import { GameService } from "../../services/game.service";
import { DialogueOverlayComponent } from "../../layout/dialogue-overlay/dialogue-overlay.component";
import { FeedbackModalComponent } from "../../layout/feedback-modal/feedback-modal.component";
import { ActivityIntroModalComponent } from "../../activities/activity-intro/activity-intro.component";
import { WordSearchModalComponent } from "../../activities/word-search/word-search.component";
import { SentenceMatchingModalComponent } from "../../activities/sentence-matching/sentence-matching.component";
import { SpeakingModalComponent } from "../../activities/speaking/speaking.component";
import { ModuleCompleteModalComponent } from "../../activities/module-complete/module-complete.component";
import { HistoryModalComponent } from "../../layout/history-modal/history-modal.component";

@Component({
  selector: "app-phaser-game",
  standalone: true,
  imports: [
    RouterLink,
    DialogueOverlayComponent,
    FeedbackModalComponent,
    ActivityIntroModalComponent,
    WordSearchModalComponent,
    SentenceMatchingModalComponent,
    SpeakingModalComponent,
    ModuleCompleteModalComponent,
    HistoryModalComponent,
  ],
  templateUrl: "./game.html",
  styleUrl: "./game.scss",
})
export class PhaserGameComponent implements AfterViewInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  protected readonly gameSettings = inject(GameSettingsService);
  private readonly router = inject(Router);
  private readonly playerService = inject(PlayerService);
  private readonly questService = inject(QuestService);
  private readonly gameService = inject(GameService);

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
      physics: {
        default: "arcade",
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [
        new MainMenuScene(this.gameService, this.playerService),
        new CharacterCustomizationScene(this.playerService, this.gameService),
        new LevelSelectScene(this.questService, this.gameService),
        LoadingScene,
        new AirportScene(this.playerService, this.questService, this.gameService),
      ],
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