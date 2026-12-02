import * as Phaser from 'phaser';
import { PlayerService } from '../../services/player.service';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { NPCS_DATA } from '../../data/npcs.data';
import { SUITCASES_DATA, SuitcaseItem } from '../../data/suitcases.data';

export class AirportScene extends Phaser.Scene {
  private playerSprite!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key; E: Phaser.Input.Keyboard.Key };
  
  private npcSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private suitcaseSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private suitcaseTweens: Map<string, Phaser.Tweens.Tween> = new Map();
  private suitcaseCorrectMap: Map<string, boolean> = new Map();
  private nameTag!: Phaser.GameObjects.Text;
  private proximityPrompt!: Phaser.GameObjects.Container;
  private activePromptNpcId: string | null = null;
  private moveTarget: { x: number; y: number } | null = null;
  private pauseOverlay!: Phaser.GameObjects.Text;
  private bagAttempts = 0;

  private playerService: PlayerService;
  private questService: QuestService;
  private gameService: GameService;

  // Virtual input states from Angular on-screen D-Pad
  public virtualInput = { up: false, down: false, left: false, right: false, interact: false };

  constructor(playerService: PlayerService, questService: QuestService, gameService: GameService) {
    super({ key: 'AirportScene' });
    this.playerService = playerService;
    this.questService = questService;
    this.gameService = gameService;
  }

  preload(): void {
    const basePath = '/assets/nivel 1 fondo 1 pngs';

    // Background & Airport Props
    this.load.image('fondo_aeropuerto', `${basePath}/fondoaeropuerto.png`);
    this.load.image('btn_retroceder', `${basePath}/botonretroceder.png`);
    this.load.image('btn_menu_nivel1', `${basePath}/botonmenunivel1.png`);
    this.load.image('btn_pausa', `${basePath}/botonpausa.png`);
    this.load.image('act_1', `${basePath}/encabezadoactividad1.png`);
    this.load.image('act_2', `${basePath}/encabezadoactividad2.png`);
    this.load.image('act_3', `${basePath}/encabezadoactividad3.png`);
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

    // Character Sprites
    this.load.image('hero_guia', `${basePath}/guia.png`);

    // NPCs
    this.load.image('npc_turista', `${basePath}/turista.png`);
    this.load.image('npc_recepcionista', `${basePath}/recepcionistadelareopuerto+.png`);

    // Suitcases
    this.load.image('bag_blue_cross', `${basePath}/maletaazulconuntriangulorojocirucloamarillo+.png`);
    this.load.image('bag_red_square', `${basePath}/maletaroja.png`);
    this.load.image('bag_green_triangle', `${basePath}/maletaverde.png`);
    this.load.image('bag_yellow_star', `${basePath}/maletaamarilla.png`);
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Reset scene collections and transient UI state on (re)entry
    this.npcSprites.clear();
    this.suitcaseSprites.clear();
    this.suitcaseTweens.clear();
    this.suitcaseCorrectMap.clear();
    this.activePromptNpcId = null;
    this.moveTarget = null;
    this.bagAttempts = 0;
    this.virtualInput = { up: false, down: false, left: false, right: false, interact: false };
    this.questService.syncFromQuest();
    this.questService.closeDialogue();
    this.questService.activeActivityModal.set('none');
    this.gameService.closeFeedback();

    // Background Map (16:9 exact match)
    const bg = this.add.image(width / 2, height / 2, 'fondo_aeropuerto');
    bg.setDisplaySize(width, height);
    bg.setOrigin(0.5, 0.5);
    bg.setDepth(0);

    // Top Arrivals / Baggage Claim sign (4847x1840 -> aspect 2.634:1)
    this.add.image(width / 2, 34, 'letrero_superior')
      .setDisplaySize(340, 129)
      .setDepth(5);

    // Potted plants in floor corners without overlapping top HUD buttons (2264x3248 -> 0.697:1)
    this.add.image(115, 118, 'maceta_planta').setDisplaySize(86, 123).setDepth(6);
    this.add.image(width - 115, 118, 'maceta_planta').setDisplaySize(86, 123).setDepth(6);

    // Flight board on the left (2679x3248 -> 0.825:1, visual center shifted upper-left in PNG)
    this.add.image(132, 265, 'letrero_vuelos')
      .setDisplaySize(248, 300)
      .setDepth(6);

    // Baggage claim carousel centered visually in the room (6514x3248 -> 2.0055:1, visual center x=0.544)
    const carouselDisplayW = 760;
    const carouselDisplayH = Math.round(carouselDisplayW * (3248 / 6514));
    const carouselImgX = width / 2 - (0.544 - 0.5) * carouselDisplayW;
    const carouselImgY = height * 0.504;
    const carouselImg = this.add.image(carouselImgX, carouselImgY, 'lugar_maletas')
      .setDisplaySize(carouselDisplayW, carouselDisplayH)
      .setDepth(4);

    // Bottom seating & barrier (preserving natural aspect ratios, clear of characters & corners)
    this.add.image(235, 452, 'sillas_1').setDisplaySize(270, 159).setDepth(5);
    this.add.image(width - 235, 452, 'sillas_2').setDisplaySize(270, 159).setDepth(5);
    this.add.image(width / 2, 476, 'parador').setDisplaySize(130, 96).setDepth(5);

    // Bottom corner potted plants
    this.add.image(52, height - 84, 'maceta_planta').setDisplaySize(86, 123).setDepth(6);
    this.add.image(width - 52, height - 84, 'maceta_planta').setDisplaySize(86, 123).setDepth(6);

    // Top HUD Buttons (Back, Menu, Pause)
    const backBtn = this.add.image(52, 46, 'btn_retroceder').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      this.questService.closeDialogue();
      this.questService.activeActivityModal.set('none');
      this.gameService.closeFeedback();
      this.scene.start('LevelSelectScene');
    });

    const menuBtn = this.add.image(width - 116, 46, 'btn_menu_nivel1').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });

    // Panel desplegable de las 4 actividades
    const activityPanel = this.add.container(width - 205, 92).setDepth(45).setVisible(false);
    const activities: Array<{ key: string; modal: 'activity_1_intro' | 'activity_2_intro' | 'activity_3_intro' | 'listening_speaking' }> = [
      { key: 'act_1', modal: 'activity_1_intro' },
      { key: 'act_2', modal: 'activity_2_intro' },
      { key: 'act_3', modal: 'activity_3_intro' },
      { key: 'act_4', modal: 'listening_speaking' },
    ];
    const actButtons: Phaser.GameObjects.Image[] = [];
    activities.forEach((act, idx) => {
      const btn = this.add.image(0, idx * 36, act.key)
        .setDisplaySize(180, 32)
        .setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        activityPanel.setVisible(false);
        this.questService.closeDialogue();
        if (act.modal === 'activity_1_intro' && this.questService.hasFoundBackpack()) {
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
      this.questService.restartLevelOne();
      this.scene.restart();
    });
    activityPanel.add([replayBtnBg, replayBtnTxt]);

    menuBtn.on('pointerdown', () => {
      const nextVisible = !activityPanel.visible;
      activityPanel.setVisible(nextVisible);
      if (nextVisible) {
        const currentModal = this.questService.activeActivityModal();
        const activeIdx =
          currentModal === 'activity_2_intro' || currentModal === 'word_search' ? 1 :
          currentModal === 'activity_3_intro' || currentModal === 'sentence_matching' ? 2 :
          currentModal === 'listening_speaking' ? 3 : 0;
        actButtons.forEach((b, i) => {
          b.setAlpha(1);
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

    const pauseBtn = this.add.image(width - 52, 46, 'btn_pausa').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    pauseBtn.on('pointerdown', () => {
      if (this.physics.world.isPaused) {
        this.physics.resume();
        this.pauseOverlay.setVisible(false);
      } else {
        this.physics.pause();
        this.moveTarget = null;
        this.pauseOverlay.setVisible(true);
      }
    });

    // Colliders (Walls / bounds)
    this.physics.world.setBounds(24, 96, width - 48, height - 116);

    // Setup NPCs cleanly around the carousel without overlapping benches or barriers
    this.createNpc({ ...NPCS_DATA['john'], x: 410, y: 402 }, 'npc_turista', 136, 100);
    this.createNpc({ ...NPCS_DATA['mateo'], x: 815, y: 245 }, 'npc_recepcionista', 148, 105);

    // Setup Suitcases directly on the conveyor belt track
    this.createSuitcases(carouselImg);

    // Setup Player with Arcade Physics (1963x1448 -> 136x100 keeps exact proportions)
    const pState = this.playerService.player();
    const spawnX = Phaser.Math.Clamp(pState.x, 48, width - 48);
    const spawnY = Phaser.Math.Clamp(pState.y, 120, height - 40);
    this.playerSprite = this.physics.add.sprite(spawnX, spawnY, 'hero_guia');
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setDisplaySize(136, 100);
    this.playerSprite.body?.setSize(520, 620);
    this.playerSprite.setDepth(18);

    // Player Nametag
    this.nameTag = this.add.text(spawnX, spawnY - 36, pState.customization.name, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '11px',
      color: '#fef08a',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 6, right: 6, top: 2, bottom: 2 }
    }).setOrigin(0.5, 0.5).setDepth(20);

    // Proximity Prompt Container ("Presiona E para hablar" — also clickable!)
    this.proximityPrompt = this.add.container(0, 0);
    const promptBg = this.add.rectangle(0, 0, 120, 24, 0x16a34a, 0.95);
    promptBg.setStrokeStyle(2, 0xffffff);
    promptBg.setInteractive({ useHandCursor: true });
    promptBg.on('pointerdown', () => {
      if (this.activePromptNpcId) {
        this.questService.openDialogue(this.activePromptNpcId);
      }
    });
    const promptText = this.add.text(0, 0, '💬 [E] Hablar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '11px',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);
    this.proximityPrompt.add([promptBg, promptText]);
    this.proximityPrompt.setVisible(false);
    this.proximityPrompt.setDepth(30);

    // Input Keys & Focus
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
        E: Phaser.Input.Keyboard.KeyCodes.E
      }) as typeof this.wasdKeys;
    }

    // Pointer Click to Move (ignore clicks on interactive objects or top HUD bar)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      this.game.canvas.focus();
      if (currentlyOver && currentlyOver.length > 0) return;
      if (pointer.y < 92) return;
      if (this.physics.world.isPaused) return;
      activityPanel.setVisible(false);
      this.moveTarget = {
        x: Phaser.Math.Clamp(pointer.x, 40, width - 40),
        y: Phaser.Math.Clamp(pointer.y, 110, height - 30)
      };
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
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, container.x, container.y);
      if (dist <= 95) {
        this.questService.openDialogue(npcData.id);
      } else {
        this.moveTarget = { x: container.x, y: container.y + 42 };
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

    // Visual centers inside each 1137x1849 PNG so each bag centers on its belt point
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

    // All 4 positions lie directly on the dark-grey conveyor belt track of lugardemaletas.png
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
      const sprite = this.add.sprite(
        (0.5 - center.cx) * bagDisplayW,
        (0.5 - center.cy) * bagDisplayH,
        mapTextures[bag.id] || 'bag_blue_cross'
      );
      sprite.setDisplaySize(bagDisplayW, bagDisplayH);
      sprite.setInteractive({ useHandCursor: true });

      // Pulsing glow on container so sprite aspect ratio stays exact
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

      sprite.on('pointerdown', () => this.handleBagClick(bag));
      container.add(sprite);
      container.setDepth(12);
      this.suitcaseSprites.set(bag.id, container);
    });
  }

  public handleBagClick(bag: SuitcaseItem): void {
    if (!this.questService.suitcasesVisible() || this.questService.hasFoundBackpack()) return;

    this.bagAttempts++;

    if (bag.isCorrect) {
      const attempts = this.bagAttempts;
      this.bagAttempts = 0;
      const wasAlreadyCompleted = this.questService.quest().status === 'completed';

      const grade = this.gameService.recordActivityGrade({
        levelId: 1,
        activityType: 'suitcase_search',
        title: 'Actividad 1: Búsqueda del Equipaje',
        attempts,
        notes: `Mochila azul encontrada en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}.`,
      });

      this.questService.hasFoundBackpack.set(true);
      this.questService.suitcasesVisible.set(false);
      if (!wasAlreadyCompleted) {
        this.questService.advanceQuestTo(2);
      }

      this.gameService.showFeedback({
        title: `¡EXCELENTE! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
        message: `¡Encontraste la mochila correcta de Mr. John en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}!`,
        englishPhrase: 'Here is your blue backpack with a cross!',
        isSuccess: true,
        tip: wasAlreadyCompleted
          ? 'Actividad 1 completada nuevamente. Tu nota ha sido actualizada en la Bitácora.'
          : 'Acércate a Mr. John y presiona Hablar para continuar.',
        onContinue: () => {
          this.gameService.closeFeedback();
          if (!wasAlreadyCompleted) {
            this.questService.openDialogue('john', 'bag_found');
          }
        }
      });
    } else {
      this.gameService.showFeedback({
        title: '¡No es esta mochila! / Not this one!',
        message: bag.feedbackEs,
        isSuccess: false,
        tip: `Intento #${this.bagAttempts} • Mr. John mencionó: "blue backpack with a cross".`,
        onRetry: () => this.gameService.closeFeedback()
      });
    }
  }

  override update(): void {
    if (this.questService.pendingLevelSelectReturn()) {
      this.questService.clearLevelSelectReturn();
      this.scene.start('LevelSelectScene');
      return;
    }

    if (!this.playerSprite || !this.playerSprite.body) return;

    // Visibility of suitcases based on quest state
    // Suitcases state: visible before mission (still), pulsing during mission, hide correct bag after completion
    const activeMission = this.questService.suitcasesVisible();
    const found = this.questService.hasFoundBackpack();
    this.suitcaseSprites.forEach((cont, id) => {
      const isCorrect = this.suitcaseCorrectMap.get(id) === true;
      cont.setVisible(!(found && isCorrect));
      const tween = this.suitcaseTweens.get(id);
      if (tween) {
        if (activeMission && !found) {
          tween.resume();
        } else {
          tween.pause();
          cont.setScale(1);
        }
      }
    });

    // Disable player movement if a modal, dialogue, or pause is active
    const isModalOpen = this.questService.activeDialogueNpcId() !== null || 
                        this.questService.activeActivityModal() !== 'none' ||
                        this.gameService.feedbackModal() !== null ||
                        this.physics.world.isPaused;

    if (isModalOpen) {
      this.moveTarget = null;
      this.playerSprite.setVelocity(0, 0);
      this.playerService.setMoving(false);
      return;
    }

    const speed = 150;
    let vx = 0;
    let vy = 0;
    let dir: 'up' | 'down' | 'left' | 'right' = this.playerService.player().direction;

    // Keyboard Check
    const leftDown = this.cursors?.left?.isDown || this.wasdKeys?.A?.isDown || this.virtualInput.left;
    const rightDown = this.cursors?.right?.isDown || this.wasdKeys?.D?.isDown || this.virtualInput.right;
    const upDown = this.cursors?.up?.isDown || this.wasdKeys?.W?.isDown || this.virtualInput.up;
    const downDown = this.cursors?.down?.isDown || this.wasdKeys?.S?.isDown || this.virtualInput.down;
    const interactDown = (this.wasdKeys?.E && Phaser.Input.Keyboard.JustDown(this.wasdKeys.E)) || this.virtualInput.interact;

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

    // Normalizing diagonal movement speed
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

    // Update nametag position above visible guide head
    this.nameTag.setPosition(this.playerSprite.x, this.playerSprite.y - 36);

    // NPC Proximity Check using actual scene container coordinates
    let nearestNpcId: string | null = null;
    let nearestDist = 9999;

    this.npcSprites.forEach((container, id) => {
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, container.x, container.y);
      if (dist < 95 && dist < nearestDist) {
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

    // Reset single virtual interact trigger
    this.virtualInput.interact = false;
  }
}
