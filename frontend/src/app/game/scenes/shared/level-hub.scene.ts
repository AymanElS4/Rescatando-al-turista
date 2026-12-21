import * as Phaser from 'phaser';
import confetti from 'canvas-confetti';
import { switchMap } from 'rxjs';
import { CameraShot, QuestService } from '../../../services/quest.service';
import { BackendExercise, GameApiService, NormalizedRect, SearchExerciseContent } from '../../../services/game-api.service';
import { GameService } from '../../../services/game.service';
import { PlayerService } from '../../../services/player.service';
import {
  HUB_EXERCISE_TYPE,
  getHubPrerequisite,
  resolveNextHubActivity,
  startHubActivityDialogue,
} from '../../../features/game/dialogues/level-hub-flow';
import { LevelHubActivity } from '../../../services/quest.service';
import { parseExerciseContent } from '../../../activities/shared/level-hub.config';
import { normalizeLogicalPoint } from '../../../utils/coordinate.utils';
import {
  buildTopDownPlayerTexture,
  getAvatarSignature,
  queueTopDownAvatarLayers,
} from '../../../utils/avatar-renderer';
import { HUB_GUIDE_KEY, HUB_TOURIST_KEY, hubAssetEntries } from './level-hub.assets';
import { HubStageDef, LevelHubSceneConfig } from './level-hub.types';

/** Zona clicable de la actividad de búsqueda (el objeto correcto o uno de los señuelos). */
interface SearchZone {
  id: string;
  isTarget: boolean;
  name: string;
  errorMessage?: string;
  x: number;
  y: number;
  container: Phaser.GameObjects.Container;
}

const ACTIVITY_PANEL_ORDER: ReadonlyArray<{ key: string; activity: LevelHubActivity }> = [
  { key: 'act_1', activity: 'search' },
  { key: 'act_2', activity: 'matching' },
  { key: 'act_3', activity: 'word_search' },
  { key: 'act_4', activity: 'speaking' },
];

const LABEL_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'Outfit, sans-serif',
  fontSize: '11px',
  fontStyle: 'bold',
  color: '#ffffff',
  stroke: '#713f12',
  strokeThickness: 3,
};

/**
 * Escena compartida de los niveles 3 a 6.
 *
 * Reproduce el esquema de `LevelTwoScene` (jugador, turista, HUD, diálogos, cámara) pero todo lo que
 * cambia entre niveles viene de un `LevelHubSceneConfig`: etapas (fondo + NPCs), objeto a buscar,
 * señuelos y guion. Cada nivel solo crea una subclase mínima que pasa su configuración.
 */
export class LevelHubScene extends Phaser.Scene {
  public virtualInput = { up: false, down: false, left: false, right: false, interact: false, bagInteract: false };

  protected readonly config: LevelHubSceneConfig;
  private readonly questService: QuestService;
  private readonly gameService: GameService;
  private readonly gameApi?: GameApiService;
  private readonly playerService?: PlayerService;

  private playerSprite!: Phaser.Physics.Arcade.Sprite;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys?: Record<'W' | 'A' | 'S' | 'D' | 'E' | 'R', Phaser.Input.Keyboard.Key>;
  private background!: Phaser.GameObjects.Image;
  private backgroundTitle!: Phaser.GameObjects.Text;
  private touristSprite!: Phaser.GameObjects.Image;
  private touristLabel!: Phaser.GameObjects.Text;
  private stageObjects: Phaser.GameObjects.GameObject[] = [];
  private zones: SearchZone[] = [];
  private proximityPrompt!: Phaser.GameObjects.Container;
  private zonePrompt!: Phaser.GameObjects.Container;
  private activeZone: SearchZone | null = null;
  private instructionText!: Phaser.GameObjects.Text;
  private backBtn!: Phaser.GameObjects.Image;
  private menuBtn!: Phaser.GameObjects.Image;
  private pauseBtn!: Phaser.GameObjects.Image;
  private pauseOverlay!: Phaser.GameObjects.Text;
  private renderedStage = '';
  private renderedShot: CameraShot = 'general';
  private moveTarget: { x: number; y: number } | null = null;
  private isTouristNearby = false;
  private isSubmitting = false;
  private wrongAttempts = 0;
  private playerAvatarSignature = '';

  constructor(
    config: LevelHubSceneConfig,
    questService: QuestService,
    gameService: GameService,
    gameApi?: GameApiService,
    playerService?: PlayerService,
  ) {
    super({ key: config.sceneKey });
    this.config = config;
    this.questService = questService;
    this.gameService = gameService;
    this.gameApi = gameApi;
    this.playerService = playerService;
  }

  preload(): void {
    hubAssetEntries(this.config).forEach(([key, path]) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
    queueTopDownAvatarLayers(this);
  }

  create(): void {
    const { width, height } = this.cameras.main;
    const level = this.config.level;
    this.questService.levelHubLevel.set(level);
    this.questService.inAirportGameplay.set(true);
    this.questService.nearbyInteractTarget.set('none');
    this.questService.activeActivityModal.set('none');
    this.questService.levelHubStage.set(this.config.initialStage);
    this.questService.levelTwoCameraShot.set('general');
    this.questService.closeLevelTwoDialogue();
    this.gameService.closeFeedback();
    this.questService.resetLevelHubSearchState(this.isSearchCompleted());
    this.renderedStage = '';
    this.renderedShot = 'general';
    this.moveTarget = null;
    this.stageObjects = [];
    this.zones = [];
    this.activeZone = null;
    this.isTouristNearby = false;
    this.isSubmitting = false;
    this.wrongAttempts = 0;
    this.virtualInput = { up: false, down: false, left: false, right: false, interact: false, bagInteract: false };

    this.events.once('shutdown', () => {
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.questService.closeLevelTwoDialogue();
      this.questService.resetLevelHubSearchState(false);
    });

    const initial = this.stageDef(this.config.initialStage);
    this.background = this.add.image(width / 2, height / 2, initial.backgroundKey).setDisplaySize(width, height);
    this.backgroundTitle = this.add.text(width / 2, height * 0.16, '', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(1).setAlpha(0.7);

    const pState = this.playerService?.player();
    const guideKey = buildTopDownPlayerTexture(this, pState, HUB_GUIDE_KEY);
    this.playerAvatarSignature = getAvatarSignature(pState);
    this.playerSprite = this.physics.add.sprite(width * 0.18, height * 0.80, guideKey);
    this.playerSprite.setDisplaySize(156, 115).setCollideWorldBounds(true).setDepth(4);
    this.playerSprite.body?.setSize(580, 720).setOffset(690, 410);
    this.physics.world.setBounds(24, 96, width - 48, height - 116);

    this.touristSprite = this.add.image(width * initial.touristX, height * initial.touristY, HUB_TOURIST_KEY)
      .setDisplaySize(156, 115)
      .setDepth(3)
      .setInteractive({ useHandCursor: true });
    this.touristLabel = this.add.text(this.touristSprite.x, this.touristSprite.y + 40, this.config.touristLabel, {
      ...LABEL_STYLE,
      fontSize: '13px',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(4);

    this.proximityPrompt = this.createPrompt('E  Hablar', 134, 38, 0xf97316, '#9a3412', 0xffffff, 15, () => this.openTouristDialogue());
    this.proximityPrompt.setPosition(this.touristSprite.x, this.touristSprite.y - 48);
    this.zonePrompt = this.createPrompt('🔎 [R] Seleccionar', 148, 30, 0xf5dfc0, '#ffffff', 0xf59e0b, 12, () => {
      if (this.activeZone) this.handleZoneClick(this.activeZone);
    });

    this.instructionText = this.add.text(width / 2, height - 24, 'Acércate al turista para conversar', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(5);

    this.createHud(width, height);
    this.bindInput(width, height);
    this.applyStage(this.config.initialStage, false);
  }

  override update(): void {
    if (this.questService.pendingLevelHubSelectReturn()) {
      this.questService.clearLevelHubSelectReturn();
      this.questService.nearbyInteractTarget.set('none');
      this.scene.start('LevelSelectScene');
      return;
    }
    if (this.questService.pendingLevelHubReplay()) {
      this.questService.clearLevelHubReplay();
      this.scene.restart();
      return;
    }
    if (!this.playerSprite?.active) return;

    if (this.playerService) {
      const signature = getAvatarSignature(this.playerService.player());
      if (signature !== this.playerAvatarSignature) {
        this.playerAvatarSignature = signature;
        const key = buildTopDownPlayerTexture(this, this.playerService.player(), HUB_GUIDE_KEY);
        this.playerSprite.setTexture(key).setDisplaySize(156, 115);
      }
    }

    this.syncStageAndCamera();
    this.syncSearchZones();

    if (this.isUiBlocked()) {
      this.playerSprite.setVelocity(0, 0);
      this.moveTarget = null;
      this.proximityPrompt.setVisible(false);
      this.zonePrompt.setVisible(false);
      this.activeZone = null;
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
    const interact = Boolean((this.wasdKeys?.E && Phaser.Input.Keyboard.JustDown(this.wasdKeys.E)) || this.virtualInput.interact);
    const zoneInteract = Boolean((this.wasdKeys?.R && Phaser.Input.Keyboard.JustDown(this.wasdKeys.R)) || this.virtualInput.bagInteract);
    this.virtualInput.interact = false;
    this.virtualInput.bagInteract = false;

    const speed = 155;
    let vx = left ? -speed : right ? speed : 0;
    let vy = up ? -speed : down ? speed : 0;
    if (vx !== 0 || vy !== 0) {
      this.moveTarget = null;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.playerSprite.x;
      const dy = this.moveTarget.y - this.playerSprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 10) {
        this.moveTarget = null;
      } else {
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
      }
    }
    if (vx !== 0 && vy !== 0) {
      vx *= Math.SQRT1_2;
      vy *= Math.SQRT1_2;
    }
    this.playerSprite.setVelocity(vx, vy);
    if (vx !== 0) this.playerSprite.setFlipX(vx < 0);

    const touristDistance = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, this.touristSprite.x, this.touristSprite.y);
    const isNearby = touristDistance <= 132;
    this.isTouristNearby = isNearby;
    this.proximityPrompt.setVisible(isNearby);

    let nearest: SearchZone | null = null;
    let nearestDistance = 9999;
    this.zones.forEach((zone) => {
      const dist = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, zone.x, zone.y);
      if (dist < 105 && dist < nearestDistance) {
        nearest = zone;
        nearestDistance = dist;
      }
    });
    this.activeZone = nearest;
    const zone = nearest as SearchZone | null;
    if (zone) {
      this.zonePrompt.setPosition(
        Phaser.Math.Clamp(zone.x, 86, this.cameras.main.width - 86),
        Math.max(104, zone.y - 42),
      ).setVisible(true);
      if (zoneInteract) this.handleZoneClick(zone);
    } else {
      this.zonePrompt.setVisible(false);
    }

    const target: 'none' | 'npc' | 'passport' = zone && (!isNearby || nearestDistance <= touristDistance)
      ? 'passport'
      : (isNearby ? 'npc' : 'none');
    this.questService.nearbyInteractTarget.set(target);

    if (zone) {
      this.instructionText.setText('Pulsa R o toca Elegir para revisar el objeto');
    } else if (isNearby) {
      this.instructionText.setText('Pulsa E o toca Hablar para conversar');
    } else if (this.zones.length) {
      this.instructionText.setText('Busca el objeto por la escena (acércate y pulsa R, o tócalo)');
    } else {
      this.instructionText.setText('Acércate al turista para conversar');
    }

    if (isNearby && interact && target === 'npc') {
      this.openTouristDialogue();
    }
  }

  triggerMobileInteract(): void {
    if (this.activeZone) {
      this.virtualInput.bagInteract = true;
    } else if (this.isTouristNearby) {
      this.virtualInput.interact = true;
    }
  }

  // ---------------------------------------------------------------- etapas, NPCs y cámara

  private stageDef(stage: string): HubStageDef {
    return this.config.stages[stage] ?? this.config.stages[this.config.initialStage];
  }

  /** Cambia fondo y NPCs de la etapa; los recursos que aún no existen se sustituyen por un marcador. */
  private applyStage(stage: string, animate: boolean): void {
    const { width, height } = this.cameras.main;
    const def = this.stageDef(stage);
    this.renderedStage = stage;

    const hasBackground = this.textures.exists(def.backgroundKey);
    if (hasBackground) {
      this.background.setTexture(def.backgroundKey).setDisplaySize(width, height).clearTint();
    } else {
      this.background.setTexture('__WHITE').setDisplaySize(width, height).setTint(def.fallbackColor);
    }
    this.backgroundTitle.setText(hasBackground ? '' : def.title);

    this.stageObjects.forEach((object) => object.destroy());
    this.stageObjects = [];
    def.npcs.forEach((npc) => {
      const x = width * npc.x;
      const y = height * npc.y;
      const visual = this.textures.exists(npc.textureKey)
        ? this.add.image(x, y, npc.textureKey).setOrigin(0.5, 1).setDisplaySize(npc.width, npc.height)
        : this.add.rectangle(x, y, npc.width, npc.height, 0x94a3b8, 0.85).setOrigin(0.5, 1);
      visual.setDepth(2);
      const label = this.add.text(x, y - npc.height - 8, npc.label, LABEL_STYLE).setOrigin(0.5).setDepth(3);
      this.stageObjects.push(visual, label);
    });

    const targetX = width * def.touristX;
    const targetY = height * def.touristY;
    if (!animate) {
      this.touristSprite.setPosition(targetX, targetY);
      this.touristLabel.setPosition(targetX, targetY + 40);
      this.proximityPrompt?.setPosition(targetX, targetY - 48);
      return;
    }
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

  private syncStageAndCamera(): void {
    const { width, height } = this.cameras.main;
    const stage = this.questService.levelHubStage() || this.config.initialStage;
    if (stage !== this.renderedStage) {
      this.applyStage(stage, true);
    }

    const shot = this.questService.levelTwoCameraShot();
    if (shot === this.renderedShot) return;
    this.renderedShot = shot;
    const showHud = shot === 'general';
    this.backBtn?.setVisible(showHud);
    this.menuBtn?.setVisible(showHud);
    this.pauseBtn?.setVisible(showHud);
    this.instructionText?.setVisible(showHud);

    if (shot === 'medium') {
      const zoom = 1.42;
      const halfW = width / (2 * zoom);
      const halfH = height / (2 * zoom);
      const panX = Phaser.Math.Clamp(this.touristSprite.x - 70, halfW, width - halfW);
      const panY = Phaser.Math.Clamp(this.touristSprite.y - 60, halfH, height - halfH);
      this.cameras.main.pan(panX, panY, 450, 'Sine.easeInOut');
      this.cameras.main.zoomTo(zoom, 450, 'Sine.easeInOut');
    } else {
      this.cameras.main.pan(width / 2, height / 2, 450, 'Sine.easeInOut');
      this.cameras.main.zoomTo(1.0, 450, 'Sine.easeInOut');
    }
  }

  // ---------------------------------------------------------------- actividad de búsqueda

  private searchExercise(): BackendExercise | null {
    return this.gameApi?.levelExerciseByType(this.config.level, HUB_EXERCISE_TYPE.search) ?? null;
  }

  private isSearchCompleted(): boolean {
    const exercise = this.searchExercise();
    return Boolean(exercise && this.gameApi?.isLevelExerciseCompleted(this.config.level, exercise));
  }

  /** Crea o destruye las zonas según el estado de la actividad (`levelHubSearchActive/Found`). */
  private syncSearchZones(): void {
    const shouldShow = this.questService.levelHubSearchActive() && !this.questService.levelHubSearchFound();
    if (shouldShow && !this.zones.length) {
      this.buildZones();
    } else if (!shouldShow && this.zones.length) {
      this.clearZones();
    }
  }

  private buildZones(): void {
    const { width, height } = this.cameras.main;
    const content = parseExerciseContent(this.searchExercise()) as SearchExerciseContent;
    const fallback = this.config.search.fallback;
    const target: NormalizedRect = content.objetivo ?? fallback.target;
    const decoys = content.senuelos?.length ? content.senuelos : fallback.decoys;
    const targetName = this.searchExercise()?.busqueda_objetos?.objetos?.[0]?.nombre ?? this.config.search.objectLabel;

    const defs: Array<{ id: string; isTarget: boolean; name: string; rect: NormalizedRect; errorMessage?: string }> = [
      { id: 'target', isTarget: true, name: targetName, rect: target },
      ...decoys.map((decoy, index) => ({
        id: `decoy-${index}`,
        isTarget: false,
        name: decoy.nombre,
        rect: decoy as NormalizedRect,
        errorMessage: decoy.mensaje_error,
      })),
    ];

    defs.forEach((def) => {
      const w = Math.max(def.rect.ancho * width, 28);
      const h = Math.max(def.rect.alto * height, 28);
      const x = (def.rect.x + def.rect.ancho / 2) * width;
      const y = (def.rect.y + def.rect.alto / 2) * height;
      const container = this.add.container(x, y).setDepth(3);
      const hasTexture = def.isTarget && this.textures.exists(this.config.search.objectTextureKey);
      if (hasTexture) {
        container.add(this.add.image(0, 0, this.config.search.objectTextureKey).setDisplaySize(w, h));
      } else {
        // Marcador mientras no existan los recursos visuales: recuadro translúcido con el nombre.
        container.add([
          this.add.rectangle(0, 0, w, h, 0xfbbf24, 0.16).setStrokeStyle(2, 0xf5dfc0, 0.8),
          this.add.text(0, h / 2 + 10, def.name, { ...LABEL_STYLE, fontSize: '10px' }).setOrigin(0.5),
        ]);
      }
      const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
      const zone: SearchZone = { id: def.id, isTarget: def.isTarget, name: def.name, errorMessage: def.errorMessage, x, y, container };
      hit.on('pointerdown', () => this.handleZoneClick(zone));
      container.add(hit);
      this.zones.push(zone);
    });
  }

  private clearZones(): void {
    this.zones.forEach((zone) => zone.container.destroy());
    this.zones = [];
    this.activeZone = null;
    this.zonePrompt?.setVisible(false);
  }

  private handleZoneClick(zone: SearchZone): void {
    if (this.isUiBlocked() || this.isSubmitting) return;
    const exercise = this.searchExercise();
    const objectId = exercise?.busqueda_objetos?.objetos?.[0]?.objeto_id ?? '';
    if (!this.gameApi || !exercise || !objectId) {
      this.gameService.showFeedback({
        title: 'Actividad no disponible',
        message: 'El backend no tiene configurada la búsqueda de este nivel.',
        isSuccess: false,
      });
      return;
    }

    this.isSubmitting = true;
    const point = normalizeLogicalPoint(zone.x, zone.y, this.scale.width, this.scale.height);
    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      objetos_encontrados: [{ objeto_id: objectId, x: point.x, y: point.y }],
    }).subscribe({
      next: (attempt) => {
        this.isSubmitting = false;
        if (attempt.completado) {
          this.completeSearch();
        } else {
          this.showWrongObject(zone);
        }
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        this.gameService.showFeedback({
          title: 'No se pudo guardar la actividad',
          message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
          isSuccess: false,
        });
      },
    });
  }

  private showWrongObject(zone: SearchZone): void {
    const script = this.config.script;
    const responses = script.incorrectResponses;
    const message = zone.errorMessage || responses[this.wrongAttempts % Math.max(responses.length, 1)] || '';
    this.wrongAttempts++;
    this.gameService.showFeedback({
      title: script.searchWrongTitle,
      message,
      tip: script.searchWrongTip,
      isSuccess: false,
      primaryActionLabel: 'VOLVER A INTENTAR ↺',
      onRetry: () => undefined,
    });
  }

  private completeSearch(): void {
    this.wrongAttempts = 0;
    this.questService.levelHubSearchFound.set(true);
    this.questService.levelHubSearchActive.set(false);
    this.clearZones();
    try {
      confetti({ particleCount: 85, spread: 65, origin: { y: 0.6 } });
    } catch {
      /* el confeti es decorativo */
    }
    this.gameService.showFeedback({
      ...this.config.script.activities.search.success,
      isSuccess: true,
      primaryActionLabel: 'CONTINUAR ➔',
      onContinue: () => this.config.search.flow.complete(this.questService),
    });
  }

  // ---------------------------------------------------------------- HUD, entrada y utilidades

  private createPrompt(
    text: string,
    w: number,
    h: number,
    borderColor: number,
    textColor: string,
    fillColor: number,
    fontSize: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const background = this.add.graphics();
    background.fillStyle(fillColor, 0.97);
    background.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2.6);
    background.lineStyle(2.5, borderColor, 1);
    background.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2.6);
    const label = this.add.text(0, 0, text, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: textColor,
    }).setOrigin(0.5);
    const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      if (!this.isUiBlocked()) onClick();
    });
    return this.add.container(0, 0, [background, label, hit]).setDepth(6).setVisible(false);
  }

  private createHud(width: number, height: number): void {
    const level = this.config.level;
    this.backBtn = this.add.image(52, 46, 'btn_retroceder').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    this.backBtn.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      this.questService.inAirportGameplay.set(false);
      this.questService.nearbyInteractTarget.set('none');
      this.questService.closeDialogue();
      this.questService.activeActivityModal.set('none');
      this.questService.levelTwoCameraShot.set('general');
      this.gameService.closeFeedback();
      if (this.physics?.world) this.physics.resume();
      this.scene.start('LevelSelectScene');
    });

    this.menuBtn = this.add.image(width - 116, 46, 'btn_menu_nivel1').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
    const panel = this.add.container(width - 205, 92).setDepth(45).setVisible(false);
    const script = this.config.script;
    const buttons = ACTIVITY_PANEL_ORDER.map(({ key, activity }, index) => {
      const button = this.add.image(0, index * 36, key).setDisplaySize(180, 32).setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => {
        if (this.isUiBlocked()) return;
        const prerequisite = getHubPrerequisite(this.gameApi, script, activity);
        if (prerequisite) {
          this.gameService.showFeedback({
            title: 'Completa el ejercicio anterior',
            message: prerequisite.enunciado,
            isSuccess: false,
            primaryActionLabel: 'ENTENDIDO',
          });
          return;
        }
        panel.setVisible(false);
        this.questService.closeDialogue();
        this.wrongAttempts = 0;
        startHubActivityDialogue(this.questService, script, activity);
      });
      panel.add(button);
      return { button, activity };
    });

    const resetY = ACTIVITY_PANEL_ORDER.length * 36 + 2;
    const resetBg = this.add.rectangle(0, resetY, 180, 30, 0x0f766e, 0.95).setStrokeStyle(2, 0xfef08a).setInteractive({ useHandCursor: true });
    const resetText = this.add.text(0, resetY, `🔄 Reiniciar Nivel ${level}`, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    resetBg.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      panel.setVisible(false);
      this.wrongAttempts = 0;
      if (!this.gameApi) {
        this.scene.restart();
        return;
      }
      this.gameApi.resetLevelByNumber(level).pipe(
        switchMap(() => this.gameApi!.startLevelByNumber(level)),
      ).subscribe({
        next: () => this.scene.restart(),
        error: (error: unknown) => this.gameService.showFeedback({
          title: 'No se pudo reiniciar el nivel',
          message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
          isSuccess: false,
        }),
      });
    });
    panel.add([resetBg, resetText]);

    this.menuBtn.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      const visible = !panel.visible;
      panel.setVisible(visible);
      if (!visible) return;
      const current = this.questService.activeActivityModal() === 'level_hub_activities'
        ? this.questService.levelHubStartActivity()
        : resolveNextHubActivity(this.gameApi, script);
      buttons.forEach(({ button, activity }) => {
        const blocked = getHubPrerequisite(this.gameApi, script, activity) !== null;
        const active = activity === current;
        button.setAlpha(blocked ? 0.45 : 1).setDisplaySize(active ? 192 : 176, active ? 35 : 30);
      });
    });

    this.pauseOverlay = this.add.text(width / 2, height / 2, '⏸ PAUSA', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 22, right: 22, top: 12, bottom: 12 },
    }).setOrigin(0.5).setDepth(50).setVisible(false);

    this.pauseBtn = this.add.image(width - 52, 46, 'btn_pausa').setDisplaySize(54, 54).setDepth(40).setInteractive({ useHandCursor: true });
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

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.isUiBlocked() || currentlyOver?.length || pointer.y < 92) return;
      panel.setVisible(false);
      this.moveTarget = {
        x: Phaser.Math.Clamp(pointer.x, 40, width - 40),
        y: Phaser.Math.Clamp(pointer.y, 120, height - 30),
      };
    });
  }

  private bindInput(width: number, height: number): void {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      const codes = Phaser.Input.Keyboard.KeyCodes;
      this.wasdKeys = {
        W: this.input.keyboard.addKey(codes.W),
        A: this.input.keyboard.addKey(codes.A),
        S: this.input.keyboard.addKey(codes.S),
        D: this.input.keyboard.addKey(codes.D),
        E: this.input.keyboard.addKey(codes.E),
        R: this.input.keyboard.addKey(codes.R),
      };
    }
    this.touristSprite.on('pointerdown', () => {
      if (this.isUiBlocked()) return;
      const near = Phaser.Math.Distance.Between(this.playerSprite.x, this.playerSprite.y, this.touristSprite.x, this.touristSprite.y) <= 132;
      if (near) {
        this.openTouristDialogue();
      } else {
        this.moveTarget = {
          x: Phaser.Math.Clamp(this.touristSprite.x - 56, 40, width - 40),
          y: Phaser.Math.Clamp(this.touristSprite.y + 18, 120, height - 30),
        };
      }
    });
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
    startHubActivityDialogue(this.questService, this.config.script, resolveNextHubActivity(this.gameApi, this.config.script));
  }
}

