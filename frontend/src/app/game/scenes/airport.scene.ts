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

    // Background Map (tiled/stretched floor)
    const bg = this.add.image(width / 2, height / 2, 'fondo_aeropuerto');
    bg.setDisplaySize(width, height);
    bg.setOrigin(0.5, 0.5);

    // Decorative Airport Props (4x / large scale)
    // Top Arrivals / Baggage Claim sign
    this.add.image(width / 2, 68, 'letrero_superior').setDisplaySize(width * 0.85, 160).setDepth(2);

    // Top potted plants
    this.add.image(width * 0.14, 72, 'maceta_planta').setDisplaySize(160, 175).setDepth(3);
    this.add.image(width * 0.86, 72, 'maceta_planta').setDisplaySize(160, 175).setDepth(3);

    // Flight board on the left
    this.add.image(140, 240, 'letrero_vuelos').setDisplaySize(300, 280).setDepth(3);

    // Baggage claim carousel in the center
    const carouselX = width / 2;
    const carouselY = height * 0.50;
    this.add.image(carouselX, carouselY, 'lugar_maletas').setDisplaySize(width * 0.82, 370).setDepth(4);

    // Bottom seating & barrier
    this.add.image(width * 0.22, height - 88, 'sillas_1').setDisplaySize(420, 180).setDepth(3);
    this.add.image(width * 0.78, height - 88, 'sillas_2').setDisplaySize(420, 180).setDepth(3);
    this.add.image(width / 2, height - 56, 'parador').setDisplaySize(240, 160).setDepth(3);

    // Bottom corner potted plants
    this.add.image(64, height - 88, 'maceta_planta').setDisplaySize(160, 175).setDepth(4);
    this.add.image(width - 64, height - 88, 'maceta_planta').setDisplaySize(160, 175).setDepth(4);

    // Top HUD Buttons (Back, Menu, Pause)
    const backBtn = this.add.image(52, 46, 'btn_retroceder').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('LevelSelectScene'));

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
        this.questService.activeActivityModal.set(act.modal);
      });
      activityPanel.add(btn);
      actButtons.push(btn);
    });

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

    const pauseBtn = this.add.image(width - 52, 46, 'btn_pausa').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    pauseBtn.on('pointerdown', () => {
      if (this.physics.world.isPaused) {
        this.physics.resume();
      } else {
        this.physics.pause();
      }
    });

    // Colliders (Walls / bounds)
    this.physics.world.setBounds(20, 90, width - 40, height - 120);

    // Setup NPCs (matching reference layout)
    this.createNpc({ ...NPCS_DATA['john'], x: width * 0.46, y: height * 0.74 }, 'npc_turista');
    this.createNpc({ ...NPCS_DATA['mateo'], x: width * 0.84, y: 175 }, 'npc_recepcionista');

    // Setup Suitcases Container
    this.createSuitcases();

    // Setup Player with Arcade Physics for silky smooth movement
    const pState = this.playerService.player();
    this.playerSprite = this.physics.add.sprite(pState.x, pState.y, 'hero_guia');
    this.playerSprite.setCollideWorldBounds(true);
    this.playerSprite.setDisplaySize(64, 74);
    this.playerSprite.body?.setSize(32, 36);
    this.playerSprite.body?.setOffset(8, 16);
    this.playerSprite.setDepth(18);

    // Player Nametag
    this.nameTag = this.add.text(pState.x, pState.y - 36, pState.customization.name, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '11px',
      color: '#fef08a',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 6, right: 6, top: 2, bottom: 2 }
    }).setOrigin(0.5, 0.5).setDepth(20);

    // Proximity Prompt Container ("Presiona E para hablar")
    this.proximityPrompt = this.add.container(0, 0);
    const promptBg = this.add.rectangle(0, 0, 120, 24, 0x16a34a, 0.95);
    promptBg.setStrokeStyle(2, 0xffffff);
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

    // Pointer Click to Move
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.game.canvas.focus();
      if (pointer.y < 150) return; // Ignore click on top bar
      this.physics.moveTo(this.playerSprite, pointer.x, pointer.y, 140);
    });
  }

  private createNpc(npcData: typeof NPCS_DATA['john'], textureKey: string): void {
    const container = this.add.container(npcData.x, npcData.y);
    const sprite = this.add.sprite(0, 0, textureKey);
    sprite.setDisplaySize(62, 72);

    const nameText = this.add.text(0, -32, npcData.name, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '10px',
      color: '#ffffff',
      backgroundColor: npcData.color,
      padding: { left: 4, right: 4, top: 1, bottom: 1 }
    }).setOrigin(0.5, 0.5);

    const indicator = this.add.text(0, -48, '❓', { fontSize: '14px' }).setOrigin(0.5, 0.5);
    this.tweens.add({
      targets: indicator,
      y: -54,
      duration: 700,
      yoyo: true,
      repeat: -1
    });

    container.add([sprite, nameText, indicator]);
    container.setDepth(15);
    this.npcSprites.set(npcData.id, container);
  }

  private createSuitcases(): void {
    const mapTextures: Record<string, string> = {
      'suitcase-blue-cross': 'bag_blue_cross',
      'suitcase-red-square': 'bag_red_square',
      'suitcase-green-triangle': 'bag_green_triangle',
      'suitcase-yellow-star': 'bag_yellow_star'
    };

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height * 0.49;
    const carouselPositions: Record<string, { x: number; y: number }> = {
      'suitcase-red-square': { x: cx, y: cy - 92 },
      'suitcase-green-triangle': { x: cx - 230, y: cy },
      'suitcase-yellow-star': { x: cx + 230, y: cy },
      'suitcase-blue-cross': { x: cx, y: cy + 92 },
    };

    SUITCASES_DATA.forEach(bag => {
      const pos = carouselPositions[bag.id] || { x: bag.x, y: bag.y };
      const container = this.add.container(pos.x, pos.y);
      const sprite = this.add.sprite(0, 0, mapTextures[bag.id] || 'bag_blue_cross');
      sprite.setDisplaySize(86, 86);
      sprite.setInteractive({ useHandCursor: true });

      // Pulsing glow for interactive bags (paused until mission is accepted)
      const baseScaleX = sprite.scaleX;
      const baseScaleY = sprite.scaleY;
      const tween = this.tweens.add({
        targets: sprite,
        scaleX: baseScaleX * 1.12,
        scaleY: baseScaleY * 1.12,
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
    if (!this.questService.suitcasesVisible()) return;

    if (bag.isCorrect) {
      this.questService.hasFoundBackpack.set(true);
      this.questService.suitcasesVisible.set(false);
      this.questService.advanceQuestStep();
      this.gameService.showFeedback({
        title: '¡EXCELENTE! / Great Job!',
        message: '¡Encontraste la mochila correcta de Mr. John! Ahora regresa con él para devolvérsela.',
        englishPhrase: 'Here is your blue backpack with a cross!',
        isSuccess: true,
        tip: 'Acércate a Mr. John y presiona Hablar para continuar.',
        onContinue: () => {
          this.gameService.closeFeedback();
          this.questService.openDialogue('john', 'bag_found');
        }
      });
    } else {
      this.gameService.showFeedback({
        title: '¡No es esta mochila! / Not this one!',
        message: bag.feedbackEs,
        isSuccess: false,
        tip: 'Mr. John mencionó: "blue backpack with a cross" (mochila azul con una cruz).',
        onRetry: () => this.gameService.closeFeedback()
      });
    }
  }

  override update(): void {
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
        }
      }
    });

    // Disable player movement if a modal or dialogue is open
    const isModalOpen = this.questService.activeDialogueNpcId() !== null || 
                        this.questService.activeActivityModal() !== 'none' ||
                        this.gameService.feedbackModal() !== null;

    if (isModalOpen) {
      this.playerSprite.setVelocity(0, 0);
      this.playerService.setMoving(false);
      return;
    }

    const speed = 140;
    let vx = 0;
    let vy = 0;
    let dir: 'up' | 'down' | 'left' | 'right' = this.playerService.player().direction;

    // Keyboard Check
    const leftDown = this.cursors?.left?.isDown || this.wasdKeys?.A?.isDown || this.virtualInput.left;
    const rightDown = this.cursors?.right?.isDown || this.wasdKeys?.D?.isDown || this.virtualInput.right;
    const upDown = this.cursors?.up?.isDown || this.wasdKeys?.W?.isDown || this.virtualInput.up;
    const downDown = this.cursors?.down?.isDown || this.wasdKeys?.S?.isDown || this.virtualInput.down;
    const interactDown = (this.wasdKeys?.E && Phaser.Input.Keyboard.JustDown(this.wasdKeys.E)) || this.virtualInput.interact;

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
    }

    this.playerSprite.setVelocity(vx, vy);

    const isMoving = vx !== 0 || vy !== 0;
    this.playerService.setPosition(this.playerSprite.x, this.playerSprite.y, dir);
    this.playerService.setMoving(isMoving, dir);

    // Update nametag position
    this.nameTag.setPosition(this.playerSprite.x, this.playerSprite.y - 34);

    // NPC Proximity Check
    let nearestNpcId: string | null = null;
    let nearestDist = 9999;

    for (const [id, npc] of Object.entries(NPCS_DATA)) {
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, npc.x, npc.y);
      if (dist < 75 && dist < nearestDist) {
        nearestDist = dist;
        nearestNpcId = id;
      }
    }

    if (nearestNpcId) {
      const npc = NPCS_DATA[nearestNpcId];
      this.proximityPrompt.setPosition(npc.x, npc.y - 65);
      this.proximityPrompt.setVisible(true);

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
