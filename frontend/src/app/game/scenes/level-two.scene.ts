import * as Phaser from 'phaser';
import { switchMap } from 'rxjs';
import { EXTERIOR_ASSETS, GAME_HUD_ASSETS, LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { LevelTwoActivityStart, QuestService } from '../../services/quest.service';
import { ExerciseType, GameApiService } from '../../services/game-api.service';
import { GameService } from '../../services/game.service';

export class LevelTwoScene extends Phaser.Scene {
  public virtualInput = {
    up: false,
    down: false,
    left: false,
    right: false,
    interact: false,
    bagInteract: false,
  };

  private readonly questService: QuestService;
  private playerSprite!: Phaser.Physics.Arcade.Sprite;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
  };
  private touristSprite!: Phaser.GameObjects.Image;
  private proximityPrompt!: Phaser.GameObjects.Container;
  private instructionText!: Phaser.GameObjects.Text;
  private backBtn!: Phaser.GameObjects.Image;
  private menuBtn!: Phaser.GameObjects.Image;
  private pauseBtn!: Phaser.GameObjects.Image;
  private pauseOverlay!: Phaser.GameObjects.Text;
  private gameService: GameService;
  private gameApi?: GameApiService;

  constructor(questService: QuestService, gameService: GameService, gameApi?: GameApiService) {
    super({ key: 'LevelTwoScene' });
    this.questService = questService;
    this.gameService = gameService;
    this.gameApi = gameApi;
  }

  preload(): void {
    const assets: Record<string, string> = {
      l2_reception_bg: LEVEL_TWO_ASSETS.backgrounds.reception,
      l2_guide: '/assets/characters/guia.png',
      l2_tourist: EXTERIOR_ASSETS.turistaPortrait,
      btn_retroceder: GAME_HUD_ASSETS.backButton,
      btn_menu_nivel1: GAME_HUD_ASSETS.activityMenuButton,
      btn_pausa: GAME_HUD_ASSETS.pauseButton,
      act_1: GAME_HUD_ASSETS.activity1,
      act_2: GAME_HUD_ASSETS.activity2,
      act_3: GAME_HUD_ASSETS.activity3,
    };
    Object.entries(assets).forEach(([key, path]) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.questService.inAirportGameplay.set(true);
    this.questService.nearbyInteractTarget.set('none');
    this.questService.activeActivityModal.set('none');
    this.questService.levelTwoStartActivity.set('passport');
    this.gameService.closeFeedback();
    this.virtualInput = {
      up: false,
      down: false,
      left: false,
      right: false,
      interact: false,
      bagInteract: false,
    };

    this.events.once('shutdown', () => {
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.physics.resume();
    });

    this.add.image(width / 2, height / 2, 'l2_reception_bg').setDisplaySize(width, height);

    this.playerSprite = this.physics.add.sprite(width * 0.18, height * 0.76, 'l2_guide');
    this.playerSprite.setDisplaySize(88, 88).setCollideWorldBounds(true).setDepth(3);
    this.playerSprite.body?.setSize(52, 72);

    this.touristSprite = this.add.image(width * 0.69, height * 0.57, 'l2_tourist')
      .setDisplaySize(104, 138)
      .setDepth(2)
      .setInteractive({ useHandCursor: true });

    this.add.text(this.touristSprite.x, this.touristSprite.y + 78, 'Turista', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(3);

    const promptBubble = this.add.container(0, 0);
    const promptBackground = this.add.graphics();
    promptBackground.fillStyle(0xffffff, 0.96);
    promptBackground.fillRoundedRect(-67, -19, 134, 38, 13);
    promptBackground.lineStyle(2, 0xf97316, 1);
    promptBackground.strokeRoundedRect(-67, -19, 134, 38, 13);
    const promptLabel = this.add.text(0, 0, 'E  Hablar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#9a3412',
    }).setOrigin(0.5);
    this.proximityPrompt = this.add.container(this.touristSprite.x, this.touristSprite.y - 94, [
      promptBackground,
      promptLabel,
    ]).setDepth(5).setVisible(false);

    this.instructionText = this.add.text(width / 2, height - 24, 'Acércate al turista para conversar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(5);

    this.backBtn = this.add.image(52, 46, 'btn_retroceder')
      .setDisplaySize(54, 54)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.backBtn.on('pointerdown', () => {
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.questService.closeDialogue();
      this.questService.activeActivityModal.set('none');
      this.gameService.closeFeedback();
      this.physics.resume();
      this.scene.start('LevelSelectScene');
    });

    this.menuBtn = this.add.image(width - 116, 46, 'btn_menu_nivel1')
      .setDisplaySize(54, 54)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    const activityPanel = this.add.container(width - 205, 92).setDepth(45).setVisible(false);
    const activities: Array<{
      key: string;
      startAt: LevelTwoActivityStart;
      exerciseType: ExerciseType;
    }> = [
      { key: 'act_1', startAt: 'passport', exerciseType: 'BUSCAR_OBJETOS' },
      { key: 'act_2', startAt: 'travelers', exerciseType: 'UNIR_CON_LINEAS' },
      { key: 'act_3', startAt: 'word_search', exerciseType: 'SOPA_DE_LETRAS' },
    ];
    const activityButtons: Phaser.GameObjects.Image[] = [];
    activities.forEach((activity, index) => {
      const button = this.add.image(0, index * 36, activity.key)
        .setDisplaySize(180, 32)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => {
        const prerequisite = this.gameApi?.getIncompleteLevelTwoPrerequisite(activity.exerciseType);
        if (prerequisite) {
          this.gameService.showFeedback({
            title: 'Completa el ejercicio anterior',
            message: prerequisite.enunciado,
            isSuccess: false,
            primaryActionLabel: 'ENTENDIDO',
          });
          return;
        }

        activityPanel.setVisible(false);
        this.questService.closeDialogue();
        this.questService.levelTwoStartActivity.set(activity.startAt);
        this.questService.activeActivityModal.set('level_two_activities');
      });
      activityPanel.add(button);
      activityButtons.push(button);
    });

    const resetY = activities.length * 36 + 2;
    const resetButtonBg = this.add.rectangle(0, resetY, 180, 30, 0x0f766e, 0.95)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const resetButtonText = this.add.text(0, resetY, '🔄 Reiniciar Nivel 2', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    resetButtonBg.on('pointerdown', () => {
      activityPanel.setVisible(false);
      if (!this.gameApi) {
        this.scene.restart();
        return;
      }
      this.gameApi.resetLevelTwo().pipe(
        switchMap(() => this.gameApi!.startLevelTwo()),
      ).subscribe({
        next: () => this.scene.restart(),
        error: (error: unknown) => this.gameService.showFeedback({
          title: 'No se pudo reiniciar el nivel',
          message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
          isSuccess: false,
        }),
      });
    });
    activityPanel.add([resetButtonBg, resetButtonText]);

    this.menuBtn.on('pointerdown', () => {
      const nextVisible = !activityPanel.visible;
      activityPanel.setVisible(nextVisible);
      if (nextVisible) {
        const activeIndex = activities.findIndex(
          (activity) => activity.startAt === this.questService.levelTwoStartActivity(),
        );
        activityButtons.forEach((button, index) => {
          const prerequisite = this.gameApi?.getIncompleteLevelTwoPrerequisite(activities[index].exerciseType);
          button.setAlpha(prerequisite ? 0.45 : 1);
          button.setDisplaySize(index === activeIndex ? 192 : 176, index === activeIndex ? 35 : 30);
        });
      }
    });

    this.pauseOverlay = this.add.text(width / 2, height / 2, '⏸ PAUSA', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 22, right: 22, top: 12, bottom: 12 },
    }).setOrigin(0.5).setDepth(50).setVisible(false);

    this.pauseBtn = this.add.image(width - 52, 46, 'btn_pausa')
      .setDisplaySize(54, 54)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.pauseBtn.on('pointerdown', () => {
      if (this.physics.world.isPaused) {
        this.physics.resume();
        this.pauseOverlay.setVisible(false);
      } else {
        this.physics.pause();
        this.pauseOverlay.setVisible(true);
      }
    });

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasdKeys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        E: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      };
    }

    this.touristSprite.on('pointerdown', () => {
      if (Phaser.Math.Distance.Between(
        this.playerSprite.x,
        this.playerSprite.y,
        this.touristSprite.x,
        this.touristSprite.y,
      ) <= 132) {
        this.openTouristDialogue();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (!currentlyOver?.length && pointer.y >= 92) {
        activityPanel.setVisible(false);
      }
    });
  }

  override update(): void {
    if (!this.playerSprite?.active) return;

    if (this.questService.activeActivityModal() !== 'none' ||
      this.questService.activeDialogueNpcId() !== null ||
      this.physics.world.isPaused) {
      this.playerSprite.setVelocity(0, 0);
      this.questService.nearbyInteractTarget.set('none');
      this.virtualInput.interact = false;
      return;
    }

    const left = this.cursors?.left.isDown || this.wasdKeys?.A.isDown || this.virtualInput.left;
    const right = this.cursors?.right.isDown || this.wasdKeys?.D.isDown || this.virtualInput.right;
    const up = this.cursors?.up.isDown || this.wasdKeys?.W.isDown || this.virtualInput.up;
    const down = this.cursors?.down.isDown || this.wasdKeys?.S.isDown || this.virtualInput.down;
    const interact = Boolean(
      (this.wasdKeys?.E && Phaser.Input.Keyboard.JustDown(this.wasdKeys.E)) ||
      this.virtualInput.interact,
    );
    this.virtualInput.interact = false;

    const speed = 155;
    let velocityX = left ? -speed : right ? speed : 0;
    let velocityY = up ? -speed : down ? speed : 0;
    if (velocityX !== 0 && velocityY !== 0) {
      velocityX *= Math.SQRT1_2;
      velocityY *= Math.SQRT1_2;
    }
    this.playerSprite.setVelocity(velocityX, velocityY);
    if (velocityX !== 0) this.playerSprite.setFlipX(velocityX < 0);

    const distance = Phaser.Math.Distance.Between(
      this.playerSprite.x,
      this.playerSprite.y,
      this.touristSprite.x,
      this.touristSprite.y,
    );
    const isNearby = distance <= 132;
    this.proximityPrompt.setVisible(isNearby);
    this.questService.nearbyInteractTarget.set(isNearby ? 'npc' : 'none');
    this.instructionText.setText(
      isNearby ? 'Pulsa E o toca Hablar para conversar' : 'Acércate al turista para conversar',
    );

    if (isNearby && interact) {
      this.openTouristDialogue();
    }
  }

  triggerMobileInteract(): void {
    this.virtualInput.interact = true;
  }

  private openTouristDialogue(): void {
    this.questService.nearbyInteractTarget.set('none');
    this.questService.levelTwoStartActivity.set('passport');
    this.questService.activeActivityModal.set('level_two_activities');
  }
}
