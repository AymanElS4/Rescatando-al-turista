import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, effect, inject } from "@angular/core";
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
import { GameApiService } from "../../services/game-api.service";
import { DialogueOverlayComponent } from "../../layout/dialogue-overlay/dialogue-overlay.component";
import { FeedbackModalComponent } from "../../layout/feedback-modal/feedback-modal.component";
import { ActivityIntroModalComponent } from "../../activities/activity-intro/activity-intro.component";
import { WordSearchModalComponent } from "../../activities/word-search/word-search.component";
import { SentenceMatchingModalComponent } from "../../activities/sentence-matching/sentence-matching.component";
import { SpeakingModalComponent } from "../../activities/speaking/speaking.component";
import { ModuleCompleteModalComponent } from "../../activities/module-complete/module-complete.component";
import { HistoryModalComponent } from "../../layout/history-modal/history-modal.component";
import { LevelTwoSequenceComponent } from "../../activities/level-two/level-two-sequence.component";
import { LevelTwoScene } from "../../game/scenes/level-two.scene";
import { LevelHubSequenceComponent } from "../../activities/shared/level-hub-sequence.component";
import { LevelHubScene } from "../../game/scenes/shared/level-hub.scene";
import { LevelThreeScene } from "../../game/scenes/level-three/level-three.scene";
import { LevelFourScene } from "../../game/scenes/level-four/level-four.scene";
import { LevelFiveScene } from "../../game/scenes/level-five/level-five.scene";
import { LevelSixScene } from "../../game/scenes/level-six/level-six.scene";

type DirectionKey = "up" | "down" | "left" | "right";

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
    LevelTwoSequenceComponent,
    LevelHubSequenceComponent,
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
  protected readonly gameApi = inject(GameApiService);

  @ViewChild("gameHost", { static: true })
  private gameHost!: ElementRef<HTMLDivElement>;

  private game?: Phaser.Game;
  private airportScene?: AirportScene;
  private levelTwoScene?: LevelTwoScene;
  /** Escenas de los niveles 3-6 (comparten la misma lógica en LevelHubScene). */
  private hubScenes: LevelHubScene[] = [];

  protected readonly inAirportGameplay = this.questService.inAirportGameplay;
  protected readonly nearbyInteractTarget = this.questService.nearbyInteractTarget;
  protected readonly activeActivityModal = this.questService.activeActivityModal;
  protected readonly levelTwoStartActivity = this.questService.levelTwoStartActivity;
  protected readonly levelHubLevel = this.questService.levelHubLevel;
  protected readonly levelHubStartActivity = this.questService.levelHubStartActivity;
  protected readonly isAnyModalOpen = computed(
    () =>
      this.questService.activeDialogueNpcId() !== null ||
      this.questService.activeLevelTwoDialogue() !== null ||
      this.questService.activeActivityModal() !== "none" ||
      this.gameService.feedbackModal() !== null ||
      this.gameService.isPauseOpen() ||
      this.gameService.isHistoryOpen(),
  );
  protected readonly showMobileControls = computed(
    () => this.inAirportGameplay() && !this.isAnyModalOpen(),
  );

  protected activeDirs: Record<DirectionKey, boolean> = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  private readonly settingsEffect = effect(() => {
    const preferences = this.gameSettings.preferences();
    const sound = this.game?.sound;
    if (sound) {
      sound.mute = !preferences.soundEnabled;
      sound.volume = preferences.sfxVolume;
    }
  });

  private readonly modalInputEffect = effect(() => {
    const blocked = this.isAnyModalOpen();
    if (this.game?.input) {
      this.game.input.enabled = !blocked;
    }
  });

  logout(): void {
    this.auth.logout();
    void this.router.navigate(["/login"]);
  }

  setDirection(dir: DirectionKey, active: boolean, event?: Event): void {
    event?.preventDefault();
    this.activeDirs[dir] = active;
    if (this.airportScene) {
      this.airportScene.virtualInput[dir] = active;
    }
    if (this.levelTwoScene) {
      this.levelTwoScene.virtualInput[dir] = active;
    }
    this.hubScenes.forEach((scene) => (scene.virtualInput[dir] = active));
  }

  releaseAllDirections(): void {
    (["up", "down", "left", "right"] as DirectionKey[]).forEach((dir) => {
      this.activeDirs[dir] = false;
      if (this.airportScene) {
        this.airportScene.virtualInput[dir] = false;
      }
      if (this.levelTwoScene) {
        this.levelTwoScene.virtualInput[dir] = false;
      }
      this.hubScenes.forEach((scene) => (scene.virtualInput[dir] = false));
    });
  }

  onMobileInteract(event?: Event): void {
    event?.preventDefault();
    if (this.game?.scene?.isActive?.('LevelTwoScene')) {
      this.levelTwoScene?.triggerMobileInteract();
      return;
    }
    const activeHub = this.hubScenes.find((scene) => this.game?.scene?.isActive?.(scene.scene.key));
    if (activeHub) {
      activeHub.triggerMobileInteract();
      return;
    }
    this.airportScene?.triggerMobileInteract();
  }

  ngAfterViewInit(): void {
    this.loadGameData();
  }

  retryBackend(): void {
    if (!this.game) {
      this.loadGameData();
    }
  }

  private loadGameData(): void {
    this.gameApi.loadGameData().subscribe({
      next: () => this.createPhaserGame(),
      error: () => undefined,
    });
  }

  private createPhaserGame(): void {
    if (this.game) {
      return;
    }
    this.airportScene = new AirportScene(
      this.playerService,
      this.questService,
      this.gameService,
      this.gameApi,
    );
    this.levelTwoScene = new LevelTwoScene(
      this.questService,
      this.gameService,
      this.gameApi,
      this.playerService,
    );
    this.hubScenes = [
      new LevelThreeScene(this.questService, this.gameService, this.gameApi, this.playerService),
      new LevelFourScene(this.questService, this.gameService, this.gameApi, this.playerService),
      new LevelFiveScene(this.questService, this.gameService, this.gameApi, this.playerService),
      new LevelSixScene(this.questService, this.gameService, this.gameApi, this.playerService),
    ];
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 960,
      height: 540,
      parent: this.gameHost.nativeElement,
      backgroundColor: "#102a43",
      input: {
        windowEvents: false,
      },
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
        new CharacterCustomizationScene(this.playerService, this.gameService, this.gameApi),
        new LevelSelectScene(this.questService, this.gameService, this.gameApi),
        LoadingScene,
        this.airportScene,
        this.levelTwoScene,
        ...this.hubScenes,
      ],
    });
    this.game.events.once("ready", () => this.applyAudioSettings());
  }

  ngOnDestroy(): void {
    this.questService.inAirportGameplay.set(false);
    this.questService.nearbyInteractTarget.set("none");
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

  protected closeLevelTwoSequence(): void {
    this.questService.activeActivityModal.set('none');
  }

  protected closeLevelHubSequence(): void {
    this.questService.activeActivityModal.set('none');
  }
}
