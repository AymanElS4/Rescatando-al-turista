import * as Phaser from 'phaser';
import confetti from 'canvas-confetti';
import { switchMap } from 'rxjs';
import { PlayerService } from '../../services/player.service';
import { AirportZone, CameraShot, QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { ExerciseType, GameApiService } from '../../services/game-api.service';
import { NPCS_DATA } from '../../data/npcs.data';
import { SUITCASES_DATA, SuitcaseItem } from '../../data/suitcases.data';
import { EXTERIOR_ASSETS, GAME_HUD_ASSETS } from '../../utils/assets.constants';
import { normalizeLogicalPoint } from '../../utils/coordinate.utils';
import { levelOneDialogues } from '../../features/game/dialogues/level-one-dialogues';
import {
  buildTopDownPlayerTexture,
  getAvatarSignature,
  queueTopDownAvatarLayers,
} from '../../utils/avatar-renderer';

export class AirportScene extends Phaser.Scene {
  private playerSprite!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
  };

  private interiorLayer!: Phaser.GameObjects.Container;
  private exteriorDoorsLayer!: Phaser.GameObjects.Container;
  private exteriorTaxiLayer!: Phaser.GameObjects.Container;
  private taxiSprite!: Phaser.GameObjects.Image;

  private npcSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private suitcaseSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private suitcaseItems: Map<string, SuitcaseItem> = new Map();
  private suitcaseRings: Map<string, Phaser.GameObjects.Arc> = new Map();
  private suitcaseTweens: Map<string, Phaser.Tweens.Tween> = new Map();
  private suitcaseCorrectMap: Map<string, boolean> = new Map();
  private nameTag!: Phaser.GameObjects.Text;
  private proximityPrompt!: Phaser.GameObjects.Container;
  private suitcasePrompt!: Phaser.GameObjects.Container;
  private activePromptNpcId: string | null = null;
  private activePromptBag: SuitcaseItem | null = null;
  private moveTarget: { x: number; y: number } | null = null;
  private backBtn!: Phaser.GameObjects.Image;
  private menuBtn!: Phaser.GameObjects.Image;
  private pauseBtn!: Phaser.GameObjects.Image;
  private pauseOverlay!: Phaser.GameObjects.Text;
  private instructionText!: Phaser.GameObjects.Text;
  private bagAttempts = 0;

  private renderedZone: AirportZone | null = null;
  private renderedShot: CameraShot = 'general';
  private isCutsceneRunning = false;
  private isSubmittingBag = false;
  private playerAvatarSignature = '';

  private playerService: PlayerService;
  private questService: QuestService;
  private gameService: GameService;
  private gameApi?: GameApiService;

  public virtualInput = { up: false, down: false, left: false, right: false, interact: false, bagInteract: false };

  public triggerMobileInteract(): void {
    if (this.activePromptBag) {
      this.virtualInput.bagInteract = true;
    } else if (this.activePromptNpcId) {
      this.virtualInput.interact = true;
    }
  }

  constructor(
    playerService: PlayerService,
    questService: QuestService,
    gameService: GameService,
    gameApi?: GameApiService,
  ) {
    super({ key: 'AirportScene' });
    this.playerService = playerService;
    this.questService = questService;
    this.gameService = gameService;
    this.gameApi = gameApi;
  }

  preload(): void {
    const basePath = '/assets/nivel 1 fondo 1 pngs';
    const characterPath = '/assets/characters';

    // Interior Background & Props
    this.load.image('fondo_aeropuerto', `${basePath}/fondoaeropuerto.png`);
    this.load.image('btn_retroceder', GAME_HUD_ASSETS.backButton);
    this.load.image('btn_menu_nivel1', GAME_HUD_ASSETS.activityMenuButton);
    this.load.image('btn_pausa', GAME_HUD_ASSETS.pauseButton);
    this.load.image('act_1', GAME_HUD_ASSETS.activity1);
    this.load.image('act_2', GAME_HUD_ASSETS.activity2);
    this.load.image('act_3', GAME_HUD_ASSETS.activity3);
    this.load.image('act_4', `${basePath}/encabezadoactividad4.png`);
    this.load.image('letrero_superior', `${basePath}/letrero superior aeropuerto.png`);
    this.load.image('letrero_vuelos', `${basePath}/letrerodevuelos.png`);
    this.load.image('lugar_maletas', `${basePath}/lugardemaletas.png`);
    this.load.image('maceta_planta', `${basePath}/macetaconplanta1.png`);
    this.load.image('parador', `${basePath}/parador.png`);
    this.load.image('pilar_aeropuerto', `${basePath}/pilarareopuerto1.png`);
    this.load.image('sillas_1', `${basePath}/sillasareopuerto1.png`);
    this.load.image('sillas_2', `${basePath}/sillaareopuerto2.png`);
    this.load.image('ventana_1', `${basePath}/ventaja de aereopuerto.png`);
    this.load.image('ventana_2', `${basePath}/ventanaareopuerto2.png`);

    // Exterior Clean Backgrounds & Sprites
    this.load.image('exterior_doors_bg', EXTERIOR_ASSETS.doorsBg);
    this.load.image('exterior_taxi_bg', EXTERIOR_ASSETS.taxiBg);
    this.load.image('taxi_car', EXTERIOR_ASSETS.taxiCar);
    this.load.image('btn_continue', EXTERIOR_ASSETS.continueBtn);

    // Character Sprites
    this.load.image('hero_guia', `${characterPath}/guia.png`);
    queueTopDownAvatarLayers(this);

    // NPCs
    this.load.image('npc_turista', `${basePath}/turista.png`);
    this.load.image('npc_recepcionista', `${basePath}/recepcionistadelareopuerto.png`);

    // Suitcases
    this.load.image('bag_blue_cross', `${basePath}/maletaazulconuntriangulorojocirucloamarillo.png`);
    this.load.image('bag_red_square', `${basePath}/maletaroja.png`);
    this.load.image('bag_green_triangle', `${basePath}/maletaverde.png`);
    this.load.image('bag_yellow_star', `${basePath}/maletaamarilla.png`);
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.npcSprites.clear();
    this.suitcaseSprites.clear();
    this.suitcaseItems.clear();
    this.suitcaseRings.clear();
    this.suitcaseTweens.clear();
    this.suitcaseCorrectMap.clear();
    this.activePromptNpcId = null;
    this.activePromptBag = null;
    this.moveTarget = null;
    this.bagAttempts = 0;
    this.renderedZone = null;
    this.renderedShot = 'general';
    this.isCutsceneRunning = false;
    this.virtualInput = { up: false, down: false, left: false, right: false, interact: false, bagInteract: false };
    this.questService.inAirportGameplay.set(true);
    this.questService.nearbyInteractTarget.set('none');
    this.events.once('shutdown', () => {
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
    });
    this.questService.syncFromQuest(true);
    this.questService.closeDialogue();
    const shouldShowIntro =
      this.questService.quest().currentStepIndex === 0 &&
      this.questService.quest().status !== 'completed';
    this.questService.activeActivityModal.set(shouldShowIntro ? 'activity_1_intro' : 'none');
    this.gameService.closeFeedback();

    // =====================================================
    // LAYER 1: INTERIOR DEL AEROPUERTO
    // =====================================================
    this.interiorLayer = this.add.container(0, 0).setDepth(0);

    const bg = this.add.image(width / 2, height / 2, 'fondo_aeropuerto')
      .setDisplaySize(width, height)
      .setOrigin(0.5, 0.5);
    const signTop = this.add.image(width / 2, 34, 'letrero_superior').setDisplaySize(340, 129);
    const plantTL = this.add.image(115, 118, 'maceta_planta').setDisplaySize(86, 123);
    const plantTR = this.add.image(width - 115, 118, 'maceta_planta').setDisplaySize(86, 123);
    const flightBoard = this.add.image(132, 265, 'letrero_vuelos').setDisplaySize(248, 300);

    const carouselDisplayW = 760;
    const carouselDisplayH = Math.round(carouselDisplayW * (3248 / 6514));
    const carouselImgX = width / 2 - (0.544 - 0.5) * carouselDisplayW;
    const carouselImgY = height * 0.504;
    const carouselImg = this.add.image(carouselImgX, carouselImgY, 'lugar_maletas')
      .setDisplaySize(carouselDisplayW, carouselDisplayH);

    const chairsL = this.add.image(235, 452, 'sillas_1').setDisplaySize(270, 159);
    const chairsR = this.add.image(width - 235, 452, 'sillas_2').setDisplaySize(270, 159);
    const barrier = this.add.image(width / 2, 476, 'parador').setDisplaySize(130, 96);
    const plantBL = this.add.image(52, height - 84, 'maceta_planta').setDisplaySize(86, 123);
    const plantBR = this.add.image(width - 52, height - 84, 'maceta_planta').setDisplaySize(86, 123);

    this.interiorLayer.add([
      bg,
      carouselImg,
      signTop,
      chairsL,
      chairsR,
      barrier,
      plantTL,
      plantTR,
      flightBoard,
      plantBL,
      plantBR
    ]);

    // =====================================================
    // LAYER 2: EXTERIOR PUERTAS DEL AEROPUERTO (ACT. 2)
    // =====================================================
    this.exteriorDoorsLayer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const doorsBg = this.add.image(width / 2, height / 2, 'exterior_doors_bg')
      .setDisplaySize(width, height);
    this.exteriorDoorsLayer.add(doorsBg);

    // =====================================================
    // LAYER 3: EXTERIOR ZONA DE TAXIS (ACT. 3 & 4)
    // =====================================================
    this.exteriorTaxiLayer = this.add.container(0, 0).setDepth(0).setVisible(false);
    const taxiBg = this.add.image(width / 2, height / 2, 'exterior_taxi_bg')
      .setDisplaySize(width, height);
    this.taxiSprite = this.add.image(width + 180, 428, 'taxi_car')
      .setDisplaySize(235, 92)
      .setDepth(14);
    this.exteriorTaxiLayer.add([taxiBg, this.taxiSprite]);

    // =====================================================
    // TOP HUD BUTTONS
    // =====================================================
    this.backBtn = this.add.image(52, 46, 'btn_retroceder').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    this.backBtn.on('pointerdown', () => {
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.questService.closeDialogue();
      this.questService.activeActivityModal.set('none');
      this.gameService.closeFeedback();
      this.scene.start('LevelSelectScene');
    });

    this.menuBtn = this.add.image(width - 116, 46, 'btn_menu_nivel1').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });

    const activityPanel = this.add.container(width - 205, 92).setDepth(45).setVisible(false);
    const activities: Array<{
      key: string;
      modal: 'activity_1_intro' | 'activity_2_intro' | 'activity_3_intro' | 'listening_speaking';
      zone: AirportZone;
      exerciseType: ExerciseType;
    }> = [
        { key: 'act_1', modal: 'activity_1_intro', zone: 'interior', exerciseType: 'BUSCAR_OBJETOS' },
        { key: 'act_2', modal: 'activity_2_intro', zone: 'exterior_taxi', exerciseType: 'SOPA_DE_LETRAS' },
        { key: 'act_3', modal: 'activity_3_intro', zone: 'exterior_doors', exerciseType: 'UNIR_CON_LINEAS' },
        { key: 'act_4', modal: 'listening_speaking', zone: 'exterior_taxi', exerciseType: 'ORAL' },
      ];
    const actButtons: Phaser.GameObjects.Image[] = [];
    activities.forEach((act, idx) => {
      const btn = this.add.image(0, idx * 36, act.key)
        .setDisplaySize(180, 32)
        .setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        const prerequisite = this.gameApi?.getIncompletePrerequisite(act.exerciseType);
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
        this.questService.cameraShot.set('general');
        this.questService.airportZone.set(act.zone);
        if (act.modal === 'activity_1_intro') {
          this.bagAttempts = 0;
          this.questService.replaySuitcaseActivity();
        } else {
          this.questService.activeActivityModal.set(act.modal);
        }
      });
      activityPanel.add(btn);
      actButtons.push(btn);
    });

    const replayBtnBg = this.add.rectangle(0, activities.length * 36 + 2, 180, 30, 0x0f766e, 0.95)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const replayBtnTxt = this.add.text(0, activities.length * 36 + 2, '🔄 Reiniciar Nivel 1', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    replayBtnBg.on('pointerdown', () => {
      activityPanel.setVisible(false);
      if (!this.gameApi) {
        this.questService.restartLevelOne();
        this.gameService.resetLocalLevelProgress(1);
        this.scene.restart();
        return;
      }
      this.gameApi.resetLevel().pipe(
        switchMap(() => this.gameApi!.startLevel()),
      ).subscribe({
        next: () => this.scene.restart(),
        error: (error: unknown) => this.gameService.showFeedback({
          title: 'No se pudo reiniciar el nivel',
          message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
          isSuccess: false,
        }),
      });
    });
    activityPanel.add([replayBtnBg, replayBtnTxt]);

    this.menuBtn.on('pointerdown', () => {
      const nextVisible = !activityPanel.visible;
      activityPanel.setVisible(nextVisible);
      if (nextVisible) {
        const currentModal = this.questService.activeActivityModal();
        const stepIdx = this.questService.quest().currentStepIndex;
        const activeIdx =
          currentModal === 'activity_2_intro' || currentModal === 'word_search' ? 1 :
            currentModal === 'activity_3_intro' || currentModal === 'sentence_matching' ? 2 :
              currentModal === 'listening_speaking' || currentModal === 'listening_speaking_cusco' ? 3 :
                stepIdx >= 4 ? 3 : stepIdx === 3 ? 2 : stepIdx === 2 ? 1 : 0;
        actButtons.forEach((b, i) => {
          const prerequisite = this.gameApi?.getIncompletePrerequisite(activities[i].exerciseType);
          b.setAlpha(prerequisite ? 0.45 : 1);
          b.setDisplaySize(i === activeIdx ? 192 : 176, i === activeIdx ? 35 : 30);
        });
      }
    });

    this.pauseOverlay = this.add.text(width / 2, height / 2, '⏸ PAUSA', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 22, right: 22, top: 12, bottom: 12 }
    }).setOrigin(0.5).setDepth(50).setVisible(false);

    this.pauseBtn = this.add.image(width - 52, 46, 'btn_pausa').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    this.pauseBtn.on('pointerdown', () => {
      if (this.physics.world.isPaused) {
        this.physics.resume();
        this.pauseOverlay.setVisible(false);
      } else {
        this.physics.pause();
        this.moveTarget = null;
        this.pauseOverlay.setVisible(true);
      }
    });

    // World bounds
    this.physics.world.setBounds(24, 96, width - 48, height - 116);

    // NPCs
    this.createNpc({ ...NPCS_DATA['john'], x: 410, y: 402 }, 'npc_turista', 136, 100);
    this.createNpc({ ...NPCS_DATA['mateo'], x: 815, y: 245 }, 'npc_recepcionista', 148, 105);

    // Suitcases
    this.createSuitcases(carouselImg);

    // Player
    const pState = this.playerService.player();
    const spawnX = Phaser.Math.Clamp(pState.x, 48, width - 48);
    const spawnY = Phaser.Math.Clamp(pState.y, 120, height - 40);
    const heroTextureKey = buildTopDownPlayerTexture(this, pState, 'hero_guia');
    this.playerAvatarSignature = getAvatarSignature(pState);
    this.playerSprite = this.physics.add.sprite(spawnX, spawnY, heroTextureKey);
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setDisplaySize(136, 100);
    this.playerSprite.body?.setSize(520, 620);
    this.playerSprite.setDepth(18);

    this.nameTag = this.add.text(spawnX, spawnY - 36, pState.customization.name, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '11px',
      color: '#fef08a',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 6, right: 6, top: 2, bottom: 2 }
    }).setOrigin(0.5, 0.5).setDepth(20);

    // Proximity Prompt (NPCs)
    this.proximityPrompt = this.add.container(0, 0);
    const promptGfx = this.add.graphics();
    promptGfx.fillStyle(0xf97316, 0.98);
    promptGfx.fillRoundedRect(-64, -15, 128, 30, 15);
    promptGfx.lineStyle(2.5, 0xf5dfc0, 1);
    promptGfx.strokeRoundedRect(-64, -15, 128, 30, 15);
    const promptHit = this.add.rectangle(0, 0, 128, 30, 0x000000, 0).setInteractive({ useHandCursor: true });
    promptHit.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      if (this.activePromptNpcId) {
        this.questService.openDialogue(this.activePromptNpcId);
      }
    });
    const promptText = this.add.text(0, 0, '💬 [E] Hablar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '16px',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);
    this.proximityPrompt.add([promptGfx, promptText, promptHit]);
    this.proximityPrompt.setVisible(false);
    this.proximityPrompt.setDepth(30);

    // Suitcase Proximity Prompt ([R] Seleccionar)
    this.suitcasePrompt = this.add.container(0, 0);
    const bagPromptGfx = this.add.graphics();
    bagPromptGfx.fillStyle(0xf59e0b, 0.98);
    bagPromptGfx.fillRoundedRect(-74, -15, 148, 30, 15);
    bagPromptGfx.lineStyle(2.5, 0xf5dfc0, 1);
    bagPromptGfx.strokeRoundedRect(-74, -15, 148, 30, 15);
    const bagPromptHit = this.add.rectangle(0, 0, 148, 30, 0x000000, 0).setInteractive({ useHandCursor: true });
    bagPromptHit.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      if (this.activePromptBag) {
        this.handleBagClick(this.activePromptBag);
      }
    });
    const bagPromptText = this.add.text(0, 0, '🎒 [R] Seleccionar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '12px',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);
    this.suitcasePrompt.add([bagPromptGfx, bagPromptText, bagPromptHit]);
    this.suitcasePrompt.setVisible(false);
    this.suitcasePrompt.setDepth(31);

    this.instructionText = this.add.text(width / 2, height - 20, 'Acércate al turista para conversar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(35);

    // Keyboard & Focus
    this.game.canvas.setAttribute('tabindex', '0');
    this.game.canvas.focus();
    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasdKeys = this.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D,
        E: Phaser.Input.Keyboard.KeyCodes.E,
        R: Phaser.Input.Keyboard.KeyCodes.R
      }) as typeof this.wasdKeys;
    }

    // Click to move
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      this.game.canvas.focus();
      if (currentlyOver && currentlyOver.length > 0) return;
      if (pointer.y < 92) return;
      if (this.physics.world.isPaused || this.isCutsceneRunning) return;
      activityPanel.setVisible(false);
      this.moveTarget = {
        x: Phaser.Math.Clamp(pointer.x, 40, width - 40),
        y: Phaser.Math.Clamp(pointer.y, 110, height - 30)
      };
    });

    // Apply initial zone layout immediately
    this.applyZoneLayout(this.questService.airportZone(), false);
  }

  private applyZoneLayout(zone: AirportZone, fade: boolean): void {
    const width = this.cameras.main.width;
    this.renderedZone = zone;
    this.moveTarget = null;

    this.interiorLayer.setVisible(zone === 'interior');
    this.exteriorDoorsLayer.setVisible(zone === 'exterior_doors');
    this.exteriorTaxiLayer.setVisible(zone === 'exterior_taxi');

    const johnContainer = this.npcSprites.get('john');
    const mateoContainer = this.npcSprites.get('mateo');

    if (mateoContainer) {
      mateoContainer.setVisible(zone === 'interior');
    }

    if (zone === 'interior') {
      if (johnContainer) {
        johnContainer.setPosition(410, 402);
        johnContainer.setScale(1);
      }
      this.playerSprite.setDisplaySize(136, 100);
      if (fade) {
        this.playerSprite.setPosition(220, 380);
      }
    } else if (zone === 'exterior_doors') {
      // Matches fueraaeropuerto.png framing
      if (johnContainer) {
        johnContainer.setPosition(330, 415);
        johnContainer.setScale(1.06);
      }
      this.playerSprite.setDisplaySize(144, 106);
      this.playerSprite.setPosition(620, 422);
    } else if (zone === 'exterior_taxi') {
      // Matches fueraareopuerto2.png / fuera de aeropuerto3.png framing
      if (johnContainer) {
        johnContainer.setPosition(425, 418);
        johnContainer.setScale(0.92);
      }
      this.playerSprite.setDisplaySize(124, 91);
      this.playerSprite.setPosition(540, 422);

      if (this.questService.taxiParked()) {
        this.taxiSprite.setPosition(760, 428);
      } else {
        this.taxiSprite.setPosition(width + 180, 428);
      }
    }

    if (fade) {
      this.cameras.main.fadeIn(320, 15, 23, 42);
    }
  }

  private applyCameraShot(shot: CameraShot): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    this.renderedShot = shot;

    const showHud = shot === 'general';
    this.backBtn?.setVisible(showHud);
    this.menuBtn?.setVisible(showHud);
    this.pauseBtn?.setVisible(showHud);
    this.instructionText?.setVisible(showHud);

    if (shot === 'medium') {
      const john = this.npcSprites.get('john');
      const targetX = john ? john.x + 55 : width / 2;
      const targetY = john ? john.y - 30 : height / 2;
      this.cameras.main.pan(targetX, targetY, 480, 'Sine.easeInOut');
      this.cameras.main.zoomTo(1.55, 480, 'Sine.easeInOut');
    } else {
      this.cameras.main.pan(width / 2, height / 2, 480, 'Sine.easeInOut');
      this.cameras.main.zoomTo(1.0, 480, 'Sine.easeInOut');
    }
  }

  private playWalkToTaxiCutscene(onComplete?: () => void): void {
    const width = this.cameras.main.width;
    const john = this.npcSprites.get('john');
    this.isCutsceneRunning = true;
    this.moveTarget = null;
    this.proximityPrompt.setVisible(false);

    if (!john) {
      this.questService.airportZone.set('exterior_taxi');
      this.isCutsceneRunning = false;
      onComplete?.();
      return;
    }

    this.tweens.add({
      targets: john,
      x: width + 100,
      duration: 950,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.questService.airportZone.set('exterior_taxi');
        this.isCutsceneRunning = false;
        onComplete?.();
      }
    });
  }

  private playTaxiParkCutscene(): void {
    const width = this.cameras.main.width;
    this.isCutsceneRunning = true;
    this.moveTarget = null;
    this.proximityPrompt.setVisible(false);

    this.taxiSprite.setPosition(width + 180, 428);
    this.tweens.add({
      targets: this.taxiSprite,
      x: 760,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.questService.taxiParked.set(true);
        this.isCutsceneRunning = false;
        this.questService.openDialogue('john', 'act4_end_2');
      }
    });
  }

  private createNpc(
    npcData: typeof NPCS_DATA['john'],
    textureKey: string,
    displayW: number,
    displayH: number
  ): void {
    const container = this.add.container(npcData.x, npcData.y);
    const sprite = this.add.sprite(0, 0, textureKey);
    sprite.setDisplaySize(displayW, displayH);
    sprite.setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, container.x, container.y);
      if (dist <= 130) {
        this.questService.openDialogue(npcData.id);
      } else {
        this.moveTarget = { x: container.x + 55, y: container.y + 18 };
      }
    });

    const nameText = this.add.text(0, -34, npcData.name, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '10px',
      color: '#ffffff',
      backgroundColor: npcData.color,
      padding: { left: 5, right: 5, top: 2, bottom: 2 }
    }).setOrigin(0.5, 0.5);

    const indicator = this.add.text(0, -50, '❓', { fontSize: '14px' }).setOrigin(0.5, 0.5);
    this.tweens.add({
      targets: indicator,
      y: -56,
      duration: 700,
      yoyo: true,
      repeat: -1
    });

    container.add([sprite, nameText, indicator]);
    container.setDepth(15);
    this.npcSprites.set(npcData.id, container);
  }

  private createSuitcases(carouselImg: Phaser.GameObjects.Image): void {
    const mapTextures: Record<string, string> = {
      'suitcase-blue-cross': 'bag_blue_cross',
      'suitcase-red-square': 'bag_red_square',
      'suitcase-green-triangle': 'bag_green_triangle',
      'suitcase-yellow-star': 'bag_yellow_star'
    };

    const bagCenters: Record<string, { cx: number; cy: number }> = {
      'suitcase-blue-cross': { cx: 0.5, cy: 0.482 },
      'suitcase-red-square': { cx: 0.539, cy: 0.514 },
      'suitcase-green-triangle': { cx: 0.478, cy: 0.438 },
      'suitcase-yellow-star': { cx: 0.568, cy: 0.508 }
    };

    const imgLeft = carouselImg.x - carouselImg.displayWidth * 0.5;
    const imgTop = carouselImg.y - carouselImg.displayHeight * 0.5;
    const beltPoint = (nx: number, ny: number) => ({
      x: imgLeft + nx * carouselImg.displayWidth,
      y: imgTop + ny * carouselImg.displayHeight
    });

    const carouselPositions: Record<string, { x: number; y: number }> = {
      'suitcase-red-square': beltPoint(0.544, 0.348),
      'suitcase-green-triangle': beltPoint(0.309, 0.500),
      'suitcase-yellow-star': beltPoint(0.778, 0.500),
      'suitcase-blue-cross': beltPoint(0.544, 0.654),
    };

    const bagDisplayW = 58;
    const bagDisplayH = Math.round(bagDisplayW * (1849 / 1137));

    SUITCASES_DATA.forEach(bag => {
      const pos = carouselPositions[bag.id] || { x: bag.x, y: bag.y };
      const center = bagCenters[bag.id] || { cx: 0.5, cy: 0.5 };
      const container = this.add.container(pos.x, pos.y);
      const ring = this.add.circle(0, 0, 32, 0xfbbf24, 0.22)
        .setStrokeStyle(3, 0xf5dfc0, 0.95)
        .setVisible(false);

      const sprite = this.add.sprite(
        (0.5 - center.cx) * bagDisplayW,
        (0.5 - center.cy) * bagDisplayH,
        mapTextures[bag.id] || 'bag_blue_cross'
      );
      sprite.setDisplaySize(bagDisplayW, bagDisplayH);
      sprite.setInteractive({ useHandCursor: true });

      const tween = this.tweens.add({
        targets: container,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 800,
        yoyo: true,
        repeat: -1,
        paused: true
      });
      this.suitcaseTweens.set(bag.id, tween);
      this.suitcaseCorrectMap.set(bag.id, bag.isCorrect);
      this.suitcaseItems.set(bag.id, bag);
      this.suitcaseRings.set(bag.id, ring);

      sprite.on('pointerdown', () => this.handleBagClick(bag));
      container.add([ring, sprite]);
      container.setDepth(12);
      this.suitcaseSprites.set(bag.id, container);
    });
  }

  public handleBagClick(bag: SuitcaseItem): void {
    if (this.isUiBlocked()) return;
    if (this.questService.airportZone() !== 'interior') return;
    if (!this.questService.suitcasesVisible() || this.questService.hasFoundBackpack()) return;
    if (this.isSubmittingBag) return;

    this.bagAttempts++;
    const attempts = this.bagAttempts;
    const firstCompletion = !this.questService.quest().steps[1]?.isCompleted;
    const exercise = this.gameApi?.exerciseByType('BUSCAR_OBJETOS');
    const target = exercise?.busqueda_objetos?.objetos[0];
    if (!this.gameApi || !exercise || !target) {
      this.gameService.showFeedback({
        title: 'Actividad no disponible',
        message: 'El backend no tiene configurada la búsqueda de equipaje para este nivel.',
        isSuccess: false,
      });
      return;
    }

    if (!bag.isCorrect) {
      const messages = levelOneDialogues.airportArrivalActivity.backpackSearch.incorrectSelections;
      const msg = messages[(this.bagAttempts - 1) % messages.length];
      this.gameService.showFeedback({
        title: '¡Esa no es su mochila!',
        message: msg,
        tip: 'Busca la mochila grande de color azul con forma rectangular en la faja de equipaje.',
        isSuccess: false,
        primaryActionLabel: 'VOLVER A INTENTAR ↺',
        onRetry: () => undefined,
      });
    }

    const container = this.suitcaseSprites.get(bag.id);
    const renderedPos = container
      ? { x: container.x, y: container.y }
      : { x: bag.x, y: bag.y };
    const normalizedPoint = normalizeLogicalPoint(
      renderedPos.x,
      renderedPos.y,
      this.scale.width,
      this.scale.height,
    );

    this.isSubmittingBag = true;
    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      objetos_encontrados: [{
        objeto_id: target.objeto_id,
        x: normalizedPoint.x,
        y: normalizedPoint.y,
      }],
    }).subscribe({
      next: (attempt) => {
        this.isSubmittingBag = false;
        if (attempt.completado) {
          this.completeBagSearch(attempts, firstCompletion);
        } else if (bag.isCorrect) {
          this.gameService.showFeedback({
            title: 'No se pudo validar la mochila',
            message: attempt.retroalimentaciones[0]?.mensaje_es ?? 'Revisa la búsqueda e inténtalo otra vez.',
            isSuccess: false,
          });
        }
      },
      error: (error: unknown) => {
        this.isSubmittingBag = false;
        this.gameService.showFeedback({
          title: 'No se pudo guardar la actividad',
          message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
          isSuccess: false,
        });
      },
    });
  }

  private isUiBlocked(): boolean {
    return (
      this.isCutsceneRunning ||
      this.questService.activeDialogueNpcId() !== null ||
      this.questService.activeActivityModal() !== 'none' ||
      this.gameService.feedbackModal() !== null ||
      this.gameService.isPauseOpen() ||
      this.gameService.isHistoryOpen() ||
      this.physics.world.isPaused
    );
  }

  private completeBagSearch(attempts: number, firstCompletion: boolean): void {
    this.bagAttempts = 0;

    this.questService.hasFoundBackpack.set(true);
    this.questService.suitcasesVisible.set(false);
    this.activePromptBag = null;
    this.suitcasePrompt.setVisible(false);
    this.suitcaseRings.forEach((ring) => ring.setVisible(false));
    if (firstCompletion) {
      this.playerService.addXp(100);
    }

    try {
      confetti({ particleCount: 85, spread: 65, origin: { y: 0.6 } });
    } catch {}

    const grade = this.gameService.calculateGradeFromAttempts(attempts);
    this.gameService.showFeedback({
      title: `¡BIEN HECHO! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
      message: `¡Encontraste la mochila azul rectangular del turista en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}!`,
      englishPhrase: levelOneDialogues.airportArrivalActivity.backpackSearch.foundBackpack,
      tip: 'Habla con el turista para continuar con la siguiente actividad en la zona de taxis.',
      isSuccess: true,
      primaryActionLabel: 'CONTINUAR ➔',
      onContinue: () => {
        this.questService.openDialogue('john', 'bag_found');
      },
    });
  }

  override update(): void {
    if (this.questService.pendingLevelSelectReturn()) {
      this.questService.clearLevelSelectReturn();
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.questService.cameraShot.set('general');
      this.questService.closeDialogue();
      this.questService.activeActivityModal.set('none');
      this.gameService.closeFeedback();
      this.scene.start('LevelSelectScene');
      return;
    }

    if (this.questService.pendingLevelOneReplay()) {
      this.questService.clearLevelOneReplay();
      this.scene.restart();
      return;
    }

    if (!this.playerSprite || !this.playerSprite.body) return;

    const currentSignature = getAvatarSignature(this.playerService.player());
    if (currentSignature !== this.playerAvatarSignature) {
      this.playerAvatarSignature = currentSignature;
      const updatedTextureKey = buildTopDownPlayerTexture(this, this.playerService.player(), 'hero_guia');
      this.playerSprite.setTexture(updatedTextureKey);
      if (this.renderedZone === 'exterior_doors') {
        this.playerSprite.setDisplaySize(144, 106);
      } else if (this.renderedZone === 'exterior_taxi') {
        this.playerSprite.setDisplaySize(124, 91);
      } else {
        this.playerSprite.setDisplaySize(136, 100);
      }
    }

    // Sync zone & camera shot transitions
    const desiredZone = this.questService.airportZone();
    if (desiredZone !== this.renderedZone && !this.isCutsceneRunning) {
      this.applyZoneLayout(desiredZone, this.renderedZone !== null);
    }

    const desiredShot = this.questService.cameraShot();
    if (desiredShot !== this.renderedShot) {
      this.applyCameraShot(desiredShot);
    }

    if (this.questService.pendingWalkToTaxi()) {
      this.questService.pendingWalkToTaxi.set(false);
      this.playWalkToTaxiCutscene();
    }

    if (this.questService.pendingTaxiAnimation()) {
      this.questService.pendingTaxiAnimation.set(false);
      this.playTaxiParkCutscene();
    }

    // Suitcases visibility only inside interior
    const inInterior = this.renderedZone === 'interior';
    const activeMission = this.questService.suitcasesVisible();
    const found = this.questService.hasFoundBackpack();
    this.suitcaseSprites.forEach((cont, id) => {
      const isCorrect = this.suitcaseCorrectMap.get(id) === true;
      cont.setVisible(inInterior && !(found && isCorrect));
      const tween = this.suitcaseTweens.get(id);
      if (tween) {
        if (inInterior && activeMission && !found) {
          tween.resume();
        } else {
          tween.pause();
          cont.setScale(1);
        }
      }
    });

    // Disable player movement during modal, dialogue, pause, or cutscene
    const isModalOpen =
      this.isCutsceneRunning ||
      this.questService.activeDialogueNpcId() !== null ||
      this.questService.activeActivityModal() !== 'none' ||
      this.gameService.feedbackModal() !== null ||
      this.physics.world.isPaused;

    if (isModalOpen) {
      this.moveTarget = null;
      this.playerSprite.setVelocity(0, 0);
      this.playerService.setMoving(false);
      this.suitcasePrompt.setVisible(false);
      this.questService.nearbyInteractTarget.set('none');
      this.virtualInput.interact = false;
      this.virtualInput.bagInteract = false;
      return;
    }

    const speed = 155;
    let vx = 0;
    let vy = 0;
    let dir: 'up' | 'down' | 'left' | 'right' = this.playerService.player().direction;

    const leftDown = this.cursors?.left?.isDown || this.wasdKeys?.A?.isDown || this.virtualInput.left;
    const rightDown = this.cursors?.right?.isDown || this.wasdKeys?.D?.isDown || this.virtualInput.right;
    const upDown = this.cursors?.up?.isDown || this.wasdKeys?.W?.isDown || this.virtualInput.up;
    const downDown = this.cursors?.down?.isDown || this.wasdKeys?.S?.isDown || this.virtualInput.down;
    const interactDown = (this.wasdKeys?.E && Phaser.Input.Keyboard.JustDown(this.wasdKeys.E)) || this.virtualInput.interact;
    const bagInteractDown = (this.wasdKeys?.R && Phaser.Input.Keyboard.JustDown(this.wasdKeys.R)) || this.virtualInput.bagInteract;

    if (leftDown || rightDown || upDown || downDown) {
      this.moveTarget = null;
    }

    if (leftDown) {
      vx = -speed;
      dir = 'left';
      this.playerSprite.setFlipX(true);
    } else if (rightDown) {
      vx = speed;
      dir = 'right';
      this.playerSprite.setFlipX(false);
    }

    if (upDown) {
      vy = -speed;
      dir = 'up';
    } else if (downDown) {
      vy = speed;
      dir = 'down';
    }

    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.playerSprite.x;
      const dy = this.moveTarget.y - this.playerSprite.y;
      const distToTarget = Math.hypot(dx, dy);
      if (distToTarget <= 6) {
        this.moveTarget = null;
      } else {
        vx = (dx / distToTarget) * speed;
        vy = (dy / distToTarget) * speed;
        if (Math.abs(dx) >= Math.abs(dy)) {
          dir = dx < 0 ? 'left' : 'right';
          this.playerSprite.setFlipX(dx < 0);
        } else {
          dir = dy < 0 ? 'up' : 'down';
        }
      }
    }

    this.playerSprite.setVelocity(vx, vy);

    const isMoving = vx !== 0 || vy !== 0;
    this.playerService.setPosition(this.playerSprite.x, this.playerSprite.y, dir);
    this.playerService.setMoving(isMoving, dir);

    this.nameTag.setPosition(this.playerSprite.x, this.playerSprite.y - 36);

    // NPC Proximity Check (only visible NPCs)
    let nearestNpcId: string | null = null;
    let nearestDist = 9999;

    this.npcSprites.forEach((container, id) => {
      if (!container.visible) return;
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, container.x, container.y);
      if (dist < 130 && dist < nearestDist) {
        nearestDist = dist;
        nearestNpcId = id;
      }
    });

    this.activePromptNpcId = nearestNpcId;
    if (nearestNpcId) {
      const npcContainer = this.npcSprites.get(nearestNpcId);
      if (npcContainer) {
        this.proximityPrompt.setPosition(npcContainer.x, npcContainer.y - 72);
        this.proximityPrompt.setVisible(true);
      }

      if (interactDown) {
        this.questService.openDialogue(nearestNpcId);
      }
    } else {
      this.proximityPrompt.setVisible(false);
    }

    // Suitcase Proximity Check ([R] to interact & select)
    let nearestBag: SuitcaseItem | null = null;
    let nearestBagDist = 9999;

    if (inInterior && activeMission && !found) {
      this.suitcaseSprites.forEach((container, id) => {
        if (!container.visible) return;
        const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, container.x, container.y);
        if (dist < 105 && dist < nearestBagDist) {
          nearestBagDist = dist;
          nearestBag = this.suitcaseItems.get(id) ?? null;
        }
      });
    }

    this.activePromptBag = nearestBag;
    this.suitcaseRings.forEach((ring, id) => {
      ring.setVisible(nearestBag !== null && nearestBag.id === id);
    });

    if (nearestBag) {
      const bagCont = this.suitcaseSprites.get((nearestBag as SuitcaseItem).id);
      if (bagCont) {
        const promptX = Phaser.Math.Clamp(bagCont.x, 86, this.cameras.main.width - 86);
        const promptY = Math.max(104, bagCont.y - 44);
        this.suitcasePrompt.setPosition(promptX, promptY);
        this.suitcasePrompt.setVisible(true);
      }

      if (bagInteractDown) {
        this.handleBagClick(nearestBag);
      }
    } else {
      this.suitcasePrompt.setVisible(false);
    }

    const nextTarget: 'none' | 'npc' | 'bag' =
      nearestBag && (!nearestNpcId || nearestBagDist <= nearestDist)
        ? 'bag'
        : (nearestNpcId ? 'npc' : 'none');
    if (this.questService.nearbyInteractTarget() !== nextTarget) {
      this.questService.nearbyInteractTarget.set(nextTarget);
    }

    if (nearestBag) {
      this.instructionText.setText('Pulsa R o toca Elegir para seleccionar la maleta');
    } else if (nearestNpcId) {
      this.instructionText.setText('Pulsa E o toca Hablar para conversar');
    } else if (inInterior && activeMission && !found) {
      this.instructionText.setText('Busca la mochila azul rectangular en la faja (acércate y pulsa R o tócala)');
    } else {
      this.instructionText.setText('Muévete con WASD, Flechas o clic en el mapa y acércate al turista');
    }

    this.virtualInput.interact = false;
    this.virtualInput.bagInteract = false;
  }
}
