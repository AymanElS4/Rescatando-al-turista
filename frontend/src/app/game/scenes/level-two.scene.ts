import * as Phaser from 'phaser';
import confetti from 'canvas-confetti';
import { switchMap } from 'rxjs';
import { GAME_HUD_ASSETS, LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import { CameraShot, LevelTwoActivityStart, LevelTwoStage, QuestService } from '../../services/quest.service';
import { BackendExercise, ExerciseType, GameApiService } from '../../services/game-api.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { levelTwoDialogues } from '../../features/game/dialogues/level-two-dialogues';
import {
  completeLevelTwoActivityDialogue,
  resolvePassportColor,
  startLevelTwoActivityDialogue,
} from '../../features/game/dialogues/level-two-flow';
import { normalizeLogicalPoint } from '../../utils/coordinate.utils';
import {
  buildTopDownPlayerTexture,
  getAvatarSignature,
  queueTopDownAvatarLayers,
} from '../../utils/avatar-renderer';

export interface MapPassportItem {
  id: 'blue' | 'yellow' | 'red';
  textureKey: string;
  x: number;
  y: number;
  keywords: readonly string[];
}

const LEVEL_TWO_MAP_PASSPORTS: readonly MapPassportItem[] = [
  {
    id: 'blue',
    textureKey: 'l2_passport_blue',
    x: 115,
    y: 365,
    keywords: ['azul', 'blue'],
  },
  {
    id: 'yellow',
    textureKey: 'l2_passport_yellow',
    x: 640,
    y: 240,
    keywords: ['amarillo', 'yellow'],
  },
  {
    id: 'red',
    textureKey: 'l2_passport_red',
    x: 845,
    y: 455,
    keywords: ['rojo', 'red'],
  },
];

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
    R: Phaser.Input.Keyboard.Key;
  };
  private touristSprite!: Phaser.GameObjects.Image;
  private touristLabel!: Phaser.GameObjects.Text;
  private receptionistSprite!: Phaser.GameObjects.Image;
  private groupSprites: Phaser.GameObjects.Image[] = [];
  private passportSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private passportItems: Map<string, MapPassportItem> = new Map();
  private passportRings: Map<string, Phaser.GameObjects.Arc> = new Map();
  private passportTweens: Map<string, Phaser.Tweens.Tween> = new Map();
  private proximityPrompt!: Phaser.GameObjects.Container;
  private passportPrompt!: Phaser.GameObjects.Container;
  private activePromptPassport: MapPassportItem | null = null;
  private isTouristNearby = false;
  private isSubmittingPassport = false;
  private passportAttempts = 0;
  private instructionText!: Phaser.GameObjects.Text;
  private backBtn!: Phaser.GameObjects.Image;
  private menuBtn!: Phaser.GameObjects.Image;
  private pauseBtn!: Phaser.GameObjects.Image;
  private pauseOverlay!: Phaser.GameObjects.Text;
  private renderedStage: LevelTwoStage = 'reception';
  private renderedShot: CameraShot = 'general';
  private moveTarget: { x: number; y: number } | null = null;
  private gameService: GameService;
  private gameApi?: GameApiService;
  private playerService?: PlayerService;
  private playerAvatarSignature = '';

  constructor(
    questService: QuestService,
    gameService: GameService,
    gameApi?: GameApiService,
    playerService?: PlayerService,
  ) {
    super({ key: 'LevelTwoScene' });
    this.questService = questService;
    this.gameService = gameService;
    this.gameApi = gameApi;
    this.playerService = playerService;
  }

  preload(): void {
    const assets: Record<string, string> = {
      l2_reception_bg: LEVEL_TWO_ASSETS.backgrounds.reception,
      l2_guide: LEVEL_TWO_ASSETS.sprites.guide,
      l2_tourist: LEVEL_TWO_ASSETS.sprites.tourist,
      l2_receptionist: LEVEL_TWO_ASSETS.sprites.receptionistHotel,
      l2_t_leo: LEVEL_TWO_ASSETS.tourists.leo,
      l2_t_emma: LEVEL_TWO_ASSETS.tourists.emma,
      l2_t_daniel: LEVEL_TWO_ASSETS.tourists.daniel,
      l2_t_sophie: LEVEL_TWO_ASSETS.tourists.sophie,
      l2_t_mateo: LEVEL_TWO_ASSETS.tourists.mateo,
      l2_passport_blue: LEVEL_TWO_ASSETS.passports.blue,
      l2_passport_yellow: LEVEL_TWO_ASSETS.passports.yellow,
      l2_passport_red: LEVEL_TWO_ASSETS.passports.red,
      btn_retroceder: GAME_HUD_ASSETS.backButton,
      btn_menu_nivel1: GAME_HUD_ASSETS.activityMenuButton,
      btn_pausa: GAME_HUD_ASSETS.pauseButton,
      act_1: GAME_HUD_ASSETS.activity1,
      act_2: GAME_HUD_ASSETS.activity2,
      act_3: GAME_HUD_ASSETS.activity3,
      act_4: GAME_HUD_ASSETS.activity4,
    };
    Object.entries(assets).forEach(([key, path]) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
    queueTopDownAvatarLayers(this);
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.questService.inAirportGameplay.set(true);
    this.questService.nearbyInteractTarget.set('none');
    this.questService.activeActivityModal.set('none');
    this.questService.levelTwoStartActivity.set('passport');
    this.questService.levelTwoStage.set('reception');
    this.questService.levelTwoCameraShot.set('general');
    this.renderedStage = 'reception';
    this.renderedShot = 'general';
    this.moveTarget = null;
    this.groupSprites = [];
    this.passportSprites.clear();
    this.passportItems.clear();
    this.passportRings.clear();
    this.passportTweens.clear();
    this.activePromptPassport = null;
    this.isTouristNearby = false;
    this.isSubmittingPassport = false;
    this.passportAttempts = 0;
    this.questService.resetLevelTwoPassportState(this.isPassportCompleted());
    this.questService.closeLevelTwoDialogue();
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
      this.questService.closeLevelTwoDialogue();
    });

    // Fondo recepción (1366x768 -> 16:9 exacto para 960x540)
    this.add.image(width / 2, height / 2, 'l2_reception_bg').setDisplaySize(width, height);

    // Recepcionista detrás del mostrador central del hotel (641x653 sin cubículo de aeropuerto)
    const receptionistX = width * 0.50;
    const receptionistCounterTopY = height * 0.504;
    this.receptionistSprite = this.add.image(receptionistX, receptionistCounterTopY, 'l2_receptionist')
      .setOrigin(0.5, 1)
      .setDisplaySize(54, 55)
      .setDepth(2);
    this.add.text(receptionistX, receptionistCounterTopY - 64, 'Recepcionista', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(3);

    // Grupo de 5 turistas internacionales en el lobby delante del mostrador izquierdo (48x60)
    const groupLayout: Array<{ key: string; name: string; x: number; y: number }> = [
      { key: 'l2_t_leo', name: 'Leo', x: width * 0.28, y: height * 0.69 },
      { key: 'l2_t_emma', name: 'Ema', x: width * 0.34, y: height * 0.67 },
      { key: 'l2_t_daniel', name: 'Daniel', x: width * 0.40, y: height * 0.69 },
      { key: 'l2_t_sophie', name: 'Sophie', x: width * 0.46, y: height * 0.67 },
      { key: 'l2_t_mateo', name: 'Mateo', x: width * 0.52, y: height * 0.69 },
    ];
    groupLayout.forEach((member) => {
      const sprite = this.add.image(member.x, member.y, member.key)
        .setDisplaySize(48, 60)
        .setDepth(2);
      this.groupSprites.push(sprite);
      this.add.text(member.x, member.y + 36, member.name, {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#713f12',
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(3);
    });

    // Guía jugador (guia.png 1963x1448 -> personaje visible 602x751 -> 156x115 da 48x60 reales)
    const pState = this.playerService?.player();
    const guideTextureKey = buildTopDownPlayerTexture(this, pState, 'l2_guide');
    this.playerAvatarSignature = getAvatarSignature(pState);
    this.playerSprite = this.physics.add.sprite(width * 0.18, height * 0.80, guideTextureKey);
    this.playerSprite.setDisplaySize(156, 115).setCollideWorldBounds(true).setDepth(4);
    this.playerSprite.body?.setSize(580, 720).setOffset(690, 410);
    this.physics.world.setBounds(24, 96, width - 48, height - 116);

    // Turista principal Tom (turista.png 1963x1448 -> personaje visible 602x752 -> 156x115 da 48x60 reales)
    this.touristSprite = this.add.image(width * 0.67, height * 0.67, 'l2_tourist')
      .setDisplaySize(156, 115)
      .setDepth(3)
      .setInteractive({ useHandCursor: true });

    this.touristLabel = this.add.text(this.touristSprite.x, this.touristSprite.y + 40, 'Turista', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(4);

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
    const promptHit = this.add.rectangle(0, 0, 134, 38, 0x000000, 0).setInteractive({ useHandCursor: true });
    promptHit.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      this.openTouristDialogue();
    });
    this.proximityPrompt = this.add.container(this.touristSprite.x, this.touristSprite.y - 48, [
      promptBackground,
      promptLabel,
      promptHit,
    ]).setDepth(5).setVisible(false);

    this.createPassports();

    this.passportPrompt = this.add.container(0, 0).setDepth(6).setVisible(false);
    const passportPromptBg = this.add.graphics();
    passportPromptBg.fillStyle(0xf59e0b, 0.98);
    passportPromptBg.fillRoundedRect(-74, -15, 148, 30, 15);
    passportPromptBg.lineStyle(2.5, 0xf5dfc0, 1);
    passportPromptBg.strokeRoundedRect(-74, -15, 148, 30, 15);
    const passportPromptHit = this.add.rectangle(0, 0, 148, 30, 0x000000, 0).setInteractive({ useHandCursor: true });
    passportPromptHit.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      if (this.activePromptPassport) {
        this.handlePassportClick(this.activePromptPassport);
      }
    });
    const passportPromptText = this.add.text(0, 0, '🛂 [R] Seleccionar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    this.passportPrompt.add([passportPromptBg, passportPromptText, passportPromptHit]);

    this.instructionText = this.add.text(width / 2, height - 24, 'Acércate al turista para conversar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(5);

    // HUD Superior
    this.backBtn = this.add.image(52, 46, 'btn_retroceder')
      .setDisplaySize(54, 54)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    this.backBtn.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.questService.closeDialogue();
      this.questService.activeActivityModal.set('none');
      this.questService.levelTwoCameraShot.set('general');
      this.gameService.closeFeedback();
      if (this.physics?.world) {
        this.physics.resume();
      }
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
        { key: 'act_4', startAt: 'speaking', exerciseType: 'ORAL' },
      ];
    const activityButtons: Phaser.GameObjects.Image[] = [];
    activities.forEach((activity, index) => {
      const button = this.add.image(0, index * 36, activity.key)
        .setDisplaySize(180, 32)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => {
        if (this.isUiBlocked()) return;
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
        if (activity.startAt === 'passport') {
          this.passportAttempts = 0;
          this.questService.resetLevelTwoPassportState(false);
        }
        startLevelTwoActivityDialogue(this.questService, this.gameApi, activity.startAt);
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
      if (this.isUiBlocked()) return;
      activityPanel.setVisible(false);
      this.passportAttempts = 0;
      this.questService.resetLevelTwoPassportState(false);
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
      if (this.isUiBlocked()) return;
      const nextVisible = !activityPanel.visible;
      activityPanel.setVisible(nextVisible);
      if (nextVisible) {
        const activeStart = this.questService.activeActivityModal() === 'level_two_activities'
          ? this.questService.levelTwoStartActivity()
          : this.questService.levelTwoPassportsVisible()
            ? 'passport'
            : this.resolveNextActivityStart();
        const activeIndex = activities.findIndex((activity) => activity.startAt === activeStart);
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
      if (this.hasOpenModal()) return;
      if (this.physics.world.isPaused) {
        this.physics.resume();
        this.pauseOverlay.setVisible(false);
      } else {
        this.physics.pause();
        this.moveTarget = null;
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
        R: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      };
    }

    this.touristSprite.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      if (Phaser.Math.Distance.Between(
        this.playerSprite.x,
        this.playerSprite.y,
        this.touristSprite.x,
        this.touristSprite.y,
      ) <= 132) {
        this.openTouristDialogue();
      } else {
        this.moveTarget = {
          x: Phaser.Math.Clamp(this.touristSprite.x - 56, 40, width - 40),
          y: Phaser.Math.Clamp(this.touristSprite.y + 18, 120, height - 30),
        };
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.isUiBlocked()) {
        return;
      }
      if (currentlyOver?.length || pointer.y < 92) {
        return;
      }
      activityPanel.setVisible(false);
      this.moveTarget = {
        x: Phaser.Math.Clamp(pointer.x, 40, width - 40),
        y: Phaser.Math.Clamp(pointer.y, 120, height - 30),
      };
    });
  }

  override update(): void {
    if (this.questService.pendingLevelTwoSelectReturn()) {
      this.questService.clearLevelTwoSelectReturn();
      this.questService.nearbyInteractTarget.set('none');
      this.scene.start('LevelSelectScene');
      return;
    }

    if (this.questService.pendingLevelTwoReplay()) {
      this.questService.clearLevelTwoReplay();
      this.passportAttempts = 0;
      this.questService.resetLevelTwoPassportState(false);
      this.scene.restart();
      return;
    }

    if (!this.playerSprite?.active) return;

    if (this.playerService) {
      const currentSignature = getAvatarSignature(this.playerService.player());
      if (currentSignature !== this.playerAvatarSignature) {
        this.playerAvatarSignature = currentSignature;
        const updatedKey = buildTopDownPlayerTexture(this, this.playerService.player(), 'l2_guide');
        this.playerSprite.setTexture(updatedKey).setDisplaySize(156, 115);
      }
    }

    this.syncStageAndCamera();
    this.syncPassportsVisualState();

    if (this.isUiBlocked()) {
      this.playerSprite.setVelocity(0, 0);
      this.moveTarget = null;
      this.proximityPrompt.setVisible(false);
      this.passportPrompt.setVisible(false);
      this.activePromptPassport = null;
      this.isTouristNearby = false;
      this.questService.nearbyInteractTarget.set('none');
      this.virtualInput.interact = false;
      this.virtualInput.bagInteract = false;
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
    const passportInteract = Boolean(
      (this.wasdKeys?.R && Phaser.Input.Keyboard.JustDown(this.wasdKeys.R)) ||
      this.virtualInput.bagInteract,
    );
    this.virtualInput.interact = false;
    this.virtualInput.bagInteract = false;

    const speed = 155;
    let velocityX = left ? -speed : right ? speed : 0;
    let velocityY = up ? -speed : down ? speed : 0;
    if (velocityX !== 0 || velocityY !== 0) {
      this.moveTarget = null;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.playerSprite.x;
      const dy = this.moveTarget.y - this.playerSprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 10) {
        this.moveTarget = null;
      } else {
        velocityX = (dx / dist) * speed;
        velocityY = (dy / dist) * speed;
      }
    }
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
    this.isTouristNearby = isNearby;
    this.proximityPrompt.setVisible(isNearby);

    let nearestPassport: MapPassportItem | null = null;
    let nearestPassportDist = 9999;
    const activePassportMission =
      this.questService.levelTwoPassportsVisible() &&
      !this.questService.hasFoundLevelTwoPassport();

    if (activePassportMission) {
      this.passportSprites.forEach((container, id) => {
        if (!container.visible) return;
        const dist = Phaser.Math.Distance.Between(
          this.playerSprite.x,
          this.playerSprite.y,
          container.x,
          container.y,
        );
        if (dist < 105 && dist < nearestPassportDist) {
          nearestPassportDist = dist;
          nearestPassport = this.passportItems.get(id) ?? null;
        }
      });
    }

    this.activePromptPassport = nearestPassport;
    this.passportRings.forEach((ring, id) => {
      ring.setVisible(nearestPassport !== null && nearestPassport.id === id);
    });

    if (nearestPassport) {
      const passportCont = this.passportSprites.get((nearestPassport as MapPassportItem).id);
      if (passportCont) {
        const promptX = Phaser.Math.Clamp(passportCont.x, 86, this.cameras.main.width - 86);
        const promptY = Math.max(104, passportCont.y - 42);
        this.passportPrompt.setPosition(promptX, promptY);
        this.passportPrompt.setVisible(true);
      }
      if (passportInteract) {
        this.handlePassportClick(nearestPassport);
      }
    } else {
      this.passportPrompt.setVisible(false);
    }

    const nextInteractTarget: 'none' | 'npc' | 'passport' =
      nearestPassport && (!isNearby || nearestPassportDist <= distance)
        ? 'passport'
        : (isNearby ? 'npc' : 'none');
    this.questService.nearbyInteractTarget.set(nextInteractTarget);

    if (nearestPassport) {
      this.instructionText.setText('Pulsa R o toca Elegir para revisar el pasaporte');
    } else if (isNearby) {
      this.instructionText.setText('Pulsa E o toca Hablar para conversar');
    } else if (activePassportMission) {
      this.instructionText.setText('Busca el pasaporte por todo el mapa (acércate y pulsa R o tócalo)');
    } else {
      this.instructionText.setText('Acércate al turista para conversar');
    }

    if (isNearby && interact && nextInteractTarget === 'npc') {
      this.openTouristDialogue();
    }
  }

  triggerMobileInteract(): void {
    if (this.activePromptPassport) {
      this.virtualInput.bagInteract = true;
    } else if (this.isTouristNearby) {
      this.virtualInput.interact = true;
    }
  }

  private createPassports(): void {
    LEVEL_TWO_MAP_PASSPORTS.forEach((item) => {
      const container = this.add.container(item.x, item.y);
      const ring = this.add.circle(0, 0, 26, 0xfbbf24, 0.24)
        .setStrokeStyle(3, 0xf5dfc0, 0.95)
        .setVisible(false);
      const sprite = this.add.sprite(0, 0, item.textureKey)
        .setDisplaySize(32, 45)
        .setInteractive({ useHandCursor: true });

      const tween = this.tweens.add({
        targets: container,
        scaleX: 1.14,
        scaleY: 1.14,
        duration: 800,
        yoyo: true,
        repeat: -1,
        paused: true,
      });

      sprite.on('pointerdown', () => this.handlePassportClick(item));
      container.add([ring, sprite]);
      container.setDepth(3);

      this.passportSprites.set(item.id, container);
      this.passportItems.set(item.id, item);
      this.passportRings.set(item.id, ring);
      this.passportTweens.set(item.id, tween);
    });
  }

  private syncPassportsVisualState(): void {
    const activeMission = this.questService.levelTwoPassportsVisible();
    const found = this.questService.hasFoundLevelTwoPassport();
    const correctColor = resolvePassportColor(this.gameApi?.levelTwoPassportExercise());

    this.passportSprites.forEach((cont, id) => {
      const isCorrect = id === correctColor;
      cont.setVisible(!(found && isCorrect));
      const tween = this.passportTweens.get(id);
      if (tween) {
        if (activeMission && !found) {
          tween.resume();
        } else {
          tween.pause();
          cont.setScale(1);
        }
      }
    });
  }

  private isPassportCompleted(): boolean {
    if (!this.gameApi?.levelTwoPassportExercise()) {
      return false;
    }
    return this.gameApi.getIncompleteLevelTwoPrerequisite('UNIR_CON_LINEAS') === null;
  }

  private resolveMatchingOptionId(ex: BackendExercise, item: MapPassportItem): string | null {
    const options = ex.opciones ?? [];
    const byKeyword = options.find((opt) =>
      item.keywords.some((kw) => opt.texto.toLowerCase().includes(kw)),
    );
    if (byKeyword) return byKeyword.opcion_id;
    const index = LEVEL_TWO_MAP_PASSPORTS.findIndex((p) => p.id === item.id);
    return options[index]?.opcion_id ?? null;
  }

  public handlePassportClick(item: MapPassportItem): void {
    if (this.isUiBlocked()) return;
    if (!this.questService.levelTwoPassportsVisible() || this.questService.hasFoundLevelTwoPassport()) return;
    if (this.isSubmittingPassport) return;

    const exercise = this.gameApi?.levelTwoPassportExercise() ?? null;
    const objetoId = exercise?.busqueda_objetos?.objetos?.[0]?.objeto_id ?? '';
    const hasValidExercise = Boolean(
      exercise &&
      (objetoId || (exercise.tipo === 'SELECCION' && exercise.opciones?.length)),
    );
    if (!this.gameApi || !exercise || !hasValidExercise) {
      this.gameService.showFeedback({
        title: 'Actividad no disponible',
        message: 'El backend no tiene configurada la búsqueda de pasaporte para este nivel.',
        isSuccess: false,
      });
      return;
    }

    this.isSubmittingPassport = true;
    let attempt$;
    if (exercise.tipo === 'SELECCION' && !objetoId) {
      const optionId = this.resolveMatchingOptionId(exercise, item);
      if (!optionId) {
        this.isSubmittingPassport = false;
        this.gameService.showFeedback({
          title: 'Actividad no disponible',
          message: 'No se encontró la opción correspondiente en el backend.',
          isSuccess: false,
        });
        return;
      }
      attempt$ = this.gameApi.submitAttempt({
        ejercicio: exercise.ejercicio_id,
        opcion_seleccionada: optionId,
      });
    } else {
      const container = this.passportSprites.get(item.id);
      const renderedPos = container
        ? { x: container.x, y: container.y }
        : { x: item.x, y: item.y };
      const normalizedPoint = normalizeLogicalPoint(
        renderedPos.x,
        renderedPos.y,
        this.scale.width,
        this.scale.height,
      );
      attempt$ = this.gameApi.submitAttempt({
        ejercicio: exercise.ejercicio_id,
        objetos_encontrados: [{
          objeto_id: objetoId,
          x: normalizedPoint.x,
          y: normalizedPoint.y,
        }],
      });
    }

    attempt$.subscribe({
      next: (attempt) => {
        this.isSubmittingPassport = false;
        if (attempt.completado) {
          this.completePassportSearch();
          return;
        }
        const responses = levelTwoDialogues.receptionPassportActivity.incorrectResponses;
        const message = responses[this.passportAttempts % responses.length];
        this.passportAttempts++;
        const color = resolvePassportColor(exercise);
        const colorEs = color === 'yellow' ? 'amarillo' : color === 'red' ? 'rojo' : 'azul';
        this.gameService.showFeedback({
          title: '¡Ese no es su pasaporte!',
          message,
          tip: `El turista mencionó que su pasaporte es el de color ${colorEs}.`,
          isSuccess: false,
          primaryActionLabel: 'VOLVER A INTENTAR ↺',
          onRetry: () => undefined,
        });
      },
      error: (error: unknown) => {
        this.isSubmittingPassport = false;
        this.gameService.showFeedback({
          title: 'No se pudo guardar la actividad',
          message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
          isSuccess: false,
        });
      },
    });
  }

  private completePassportSearch(): void {
    this.passportAttempts = 0;
    this.questService.hasFoundLevelTwoPassport.set(true);
    this.questService.levelTwoPassportsVisible.set(false);
    this.activePromptPassport = null;
    this.passportPrompt.setVisible(false);
    this.passportRings.forEach((ring) => ring.setVisible(false));

    try {
      confetti({ particleCount: 85, spread: 65, origin: { y: 0.6 } });
    } catch {}

    this.gameService.showFeedback({
      title: '¡BIEN HECHO! • Pasaporte encontrado',
      message: '¡Encontraste el pasaporte del turista en la recepción del hotel!',
      englishPhrase: 'Yes, that’s the one!',
      tip: 'Ahora acompaña al turista a conocer a los cinco viajeros del grupo.',
      isSuccess: true,
      primaryActionLabel: 'CONTINUAR ➔',
      onContinue: () =>
        completeLevelTwoActivityDialogue(this.questService, this.gameApi, this.gameService, 'passport'),
    });
  }

  private syncStageAndCamera(): void {
    const { width, height } = this.cameras.main;
    const stage = this.questService.levelTwoStage();
    if (stage !== this.renderedStage) {
      this.renderedStage = stage;
      const targetX = stage === 'group' ? width * 0.59 : width * 0.67;
      const targetY = stage === 'group' ? height * 0.69 : height * 0.67;
      this.tweens.add({
        targets: this.touristSprite,
        x: targetX,
        y: targetY,
        duration: 700,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          this.touristLabel.setPosition(this.touristSprite.x, this.touristSprite.y + 40);
          this.proximityPrompt.setPosition(this.touristSprite.x, this.touristSprite.y - 48);
        },
      });
    }

    const shot = this.questService.levelTwoCameraShot();
    if (shot !== this.renderedShot) {
      this.renderedShot = shot;
      const showHud = shot === 'general';
      this.backBtn?.setVisible(showHud);
      this.menuBtn?.setVisible(showHud);
      this.pauseBtn?.setVisible(showHud);
      this.instructionText?.setVisible(showHud);

      if (shot === 'medium') {
        const panX = stage === 'group' ? width * 0.44 : width * 0.58;
        const panY = stage === 'group' ? height * 0.68 : height * 0.57;
        const zoom = stage === 'group' ? 1.45 : 1.42;
        this.cameras.main.pan(panX, panY, 450, 'Sine.easeInOut');
        this.cameras.main.zoomTo(zoom, 450, 'Sine.easeInOut');
      } else {
        this.cameras.main.pan(width / 2, height / 2, 450, 'Sine.easeInOut');
        this.cameras.main.zoomTo(1.0, 450, 'Sine.easeInOut');
      }
    }
  }

  private resolveNextActivityStart(): LevelTwoActivityStart {
    if (!this.gameApi) {
      return 'passport';
    }
    if (!this.gameApi.getIncompleteLevelTwoPrerequisite('ORAL')) {
      return 'speaking';
    }
    if (!this.gameApi.getIncompleteLevelTwoPrerequisite('SOPA_DE_LETRAS')) {
      return 'word_search';
    }
    if (!this.gameApi.getIncompleteLevelTwoPrerequisite('UNIR_CON_LINEAS')) {
      return 'travelers';
    }
    return 'passport';
  }

  private hasOpenModal(): boolean {
    return (
      this.questService.activeActivityModal() !== 'none' ||
      this.questService.activeDialogueNpcId() !== null ||
      this.questService.activeLevelTwoDialogue() !== null ||
      this.gameService.feedbackModal() !== null ||
      this.gameService.isPauseOpen() ||
      this.gameService.isHistoryOpen()
    );
  }

  private isUiBlocked(): boolean {
    return this.hasOpenModal() || this.physics.world.isPaused;
  }

  private openTouristDialogue(): void {
    if (this.isUiBlocked()) return;
    this.questService.nearbyInteractTarget.set('none');
    const nextStart = this.resolveNextActivityStart();
    startLevelTwoActivityDialogue(this.questService, this.gameApi, nextStart);
  }
}
