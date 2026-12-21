import * as Phaser from 'phaser';
import { switchMap } from 'rxjs';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { GameApiService } from '../../services/game-api.service';
import type { LevelHubLevel } from '../../services/quest.service';
import { LEVEL_HUB_SCENE_CONFIGS } from './shared/level-hub.registry';
import { BURNED_LEVELS_ENABLED, BURNED_LEVELS_UNLOCK_ALL } from '../../data/burned-levels.config';
import { computeMapUnlockState, type LevelNumber } from './level-select.utils';

interface LevelButtonDef {
  level: LevelNumber;
  xRatio: number;
  yRatio: number;
  size: number;
}

/** Posición de cada botón del mapa; los niveles 3-6 comparten el mismo flujo (escena hub). */
const LEVEL_BUTTONS: readonly LevelButtonDef[] = [
  { level: 1, xRatio: 0.22, yRatio: 0.62, size: 90 },
  { level: 2, xRatio: 0.38, yRatio: 0.44, size: 76 },
  { level: 3, xRatio: 0.54, yRatio: 0.60, size: 76 },
  { level: 4, xRatio: 0.68, yRatio: 0.38, size: 76 },
  { level: 5, xRatio: 0.80, yRatio: 0.58, size: 76 },
  { level: 6, xRatio: 0.86, yRatio: 0.32, size: 76 },
];

const HUB_LEVELS: readonly LevelHubLevel[] = [3, 4, 5, 6];

export class LevelSelectScene extends Phaser.Scene {
  private startPending = false;
  private errorNotified = false;

  constructor(
    private questService?: QuestService,
    private gameService?: GameService,
    private gameApi?: GameApiService,
  ) {
    super({ key: 'LevelSelectScene' });
  }

  preload(): void {
    const base = '/assets/MENU NIVELES';
    const assets: Array<[string, string]> = [
      ['ls_fondo', `${base}/FONDO.png`],
      ['ls_calle', `${base}/Calle Guia.png`],
      ['ls_btn_back', `${base}/Boton Retroceder.png`],
      ['ls_btn_play', `${base}/Boton Play_1.png`],
      ['ls_lvl1_label', `${base}/Letras Level 1.png`],
      ['ls_lvl2_label', `${base}/Lettas Level 2.png`],
    ];
    // Botones por nivel: bloqueado / disponible / seleccionado (+ etiqueta de los niveles 3-6).
    LEVEL_BUTTONS.forEach(({ level }) => {
      assets.push([`ls_lvl${level}`, `${base}/Boton Nivel ${level}.png`]);
      assets.push([`ls_lvl${level}_selected`, `${base}/Boton Nivel ${level} Seleccionado.png`]);
      if (level >= 2) {
        assets.push([`ls_lvl${level}_lock`, `${base}/Boton Nivel ${level} Bloqueado.png`]);
      }
      if (level >= 3) {
        assets.push([`ls_lvl${level}_label`, `${base}/Letras Level ${level}.png`]);
      }
    });
    assets.forEach(([key, path]) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.startPending = false;

    this.add.image(width / 2, height / 2, 'ls_fondo').setDisplaySize(width, height);
    this.add.image(width / 2, height * 0.54, 'ls_calle').setDisplaySize(width * 0.85, height * 0.65);

    const backBtn = this.add.image(52, 46, 'ls_btn_back')
      .setDisplaySize(54, 54)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    // Estado por nivel: completado y desbloqueado (cada nivel se abre al completar el anterior,
    // y no vuelve a bloquearse si se reinicia un nivel anterior ya completado).
    const done = new Map<LevelNumber, boolean>();
    LEVEL_BUTTONS.forEach(({ level }) => {
      done.set(level, this.isLevelComplete(level));
    });
    const unlocked = computeMapUnlockState(
      LEVEL_BUTTONS.map((item) => item.level),
      (level) => done.get(level) === true,
      (level) => this.gameApi?.hasCompletedLevelRecord(level) ?? false,
      (level) => this.isLevelUnlockedInProgress(level),
      BURNED_LEVELS_ENABLED && BURNED_LEVELS_UNLOCK_ALL,
    );
    const hasUnlockedAfterOne = LEVEL_BUTTONS.some(({ level }) => level > 1 && unlocked.get(level) === true);

    let selectedLevel: LevelNumber = 1;
    const images = new Map<LevelNumber, Phaser.GameObjects.Image>();
    let playBtn!: Phaser.GameObjects.Image;
    let levelHint!: Phaser.GameObjects.Text;
    let replayContainer: Phaser.GameObjects.Container | null = null;
    let replayText: Phaser.GameObjects.Text | null = null;

    const buttonOf = (level: LevelNumber) => LEVEL_BUTTONS.find((item) => item.level === level)!;
    const syncSelection = () => {
      LEVEL_BUTTONS.forEach(({ level }) => {
        const image = images.get(level)!;
        if (!unlocked.get(level)) {
          image.setTexture(`ls_lvl${level}_lock`);
        } else {
          image.setTexture(level === selectedLevel ? `ls_lvl${level}_selected` : `ls_lvl${level}`);
        }
      });
      const def = buttonOf(selectedLevel);
      const playX = hasUnlockedAfterOne ? width * def.xRatio : width / 2;
      playBtn.setX(playX);
      levelHint.setX(playX).setText(`Iniciando Nivel ${selectedLevel}…`);
      if (replayContainer && replayText) {
        replayContainer.setVisible(done.get(selectedLevel) === true);
        replayContainer.setX(def.xRatio >= 0.55 ? width * 0.25 : width * 0.75);
        replayText.setText(`🔄 VOLVER A JUGAR NIVEL ${selectedLevel}`);
      }
    };

    LEVEL_BUTTONS.forEach((def) => {
      const { level, size } = def;
      const x = width * def.xRatio;
      const y = height * def.yRatio;
      const image = this.add.image(x, y, level === 1 ? 'ls_lvl1_selected' : `ls_lvl${level}_lock`)
        .setDisplaySize(size, size);
      images.set(level, image);
      if (level === 1) {
        this.add.image(x, height * 0.74, 'ls_lvl1_label').setDisplaySize(110, 34);
      } else if (level === 2) {
        this.add.image(x, height * 0.52, 'ls_lvl2_label').setDisplaySize(110, 34);
      } else if (unlocked.get(level)) {
        this.add.image(x, y + size * 0.62, `ls_lvl${level}_label`).setDisplaySize(110, 34);
      }
      if (unlocked.get(level)) {
        if (level >= 3) {
          this.prefetchLevelData(level as LevelHubLevel);
        } else if (level === 2) {
          this.prefetchLevelTwoData();
        }
        image.setInteractive({ useHandCursor: true });
        image.on('pointerdown', () => {
          selectedLevel = level;
          syncSelection();
        });
      }
      if (done.get(level)) {
        this.add.text(x, y - height * 0.12, '✓ COMPLETADO', {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#15803d',
          padding: { left: 8, right: 8, top: 3, bottom: 3 },
        }).setOrigin(0.5).setDepth(5);
      }
    });

    const bitacoraContainer = this.add.container(width - 84, 42);
    const bitacoraGfx = this.add.graphics();
    bitacoraGfx.fillStyle(0xfef3c7, 1);
    bitacoraGfx.fillRoundedRect(-62, -19, 124, 38, 16);
    bitacoraGfx.fillStyle(0xf97316, 1);
    bitacoraGfx.fillRoundedRect(-59, -16, 118, 32, 13);
    const bitacoraLabel = this.add.text(0, 0, '📖 BITÁCORA', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#9a3412',
      strokeThickness: 3,
    }).setOrigin(0.5);
    const bitacoraHit = this.add.rectangle(0, 0, 124, 38, 0x000000, 0).setInteractive({ useHandCursor: true });
    bitacoraHit.on('pointerover', () => bitacoraContainer.setScale(1.05));
    bitacoraHit.on('pointerout', () => bitacoraContainer.setScale(1));
    bitacoraHit.on('pointerdown', () => this.gameService?.isHistoryOpen.set(true));
    bitacoraContainer.add([bitacoraGfx, bitacoraLabel, bitacoraHit]).setDepth(15);

    playBtn = this.add.image(hasUnlockedAfterOne ? width * 0.22 : width / 2, height - 54, 'ls_btn_play')
      .setDisplaySize(170, 56)
      .setInteractive({ useHandCursor: true });
    levelHint = this.add.text(width * 0.38, height - 96, 'Iniciando Nivel 2…', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10).setVisible(false);
    playBtn.on('pointerdown', () => {
      if (selectedLevel === 1) {
        this.startLevel();
      } else if (selectedLevel === 2) {
        this.startLevelTwo(playBtn, levelHint);
      } else {
        this.startHubLevel(selectedLevel, playBtn, levelHint);
      }
    });

    if (LEVEL_BUTTONS.some(({ level }) => done.get(level))) {
      replayContainer = this.add.container(width * 0.75, height - 54);
      const replayGfx = this.add.graphics();
      replayGfx.fillStyle(0x0f766e, 1);
      replayGfx.fillRoundedRect(-115, -26, 230, 52, 18);
      replayGfx.lineStyle(3, 0xfef08a, 1);
      replayGfx.strokeRoundedRect(-115, -26, 230, 52, 18);
      replayText = this.add.text(0, 0, '🔄 VOLVER A JUGAR NIVEL 1', {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5);
      const replayHit = this.add.rectangle(0, 0, 230, 52, 0x000000, 0).setInteractive({ useHandCursor: true });
      replayHit.on('pointerdown', () => this.replayLevel(selectedLevel));
      replayContainer.add([replayGfx, replayText, replayHit]);
    }
    syncSelection();
  }

  private showStartError(error: unknown, title: string): void {
    this.gameService?.showFeedback({
      title,
      message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
      isSuccess: false,
    });
  }

  private replayLevel(level: LevelNumber): void {
    if (level >= 3) {
      this.replayHubLevel(level as LevelHubLevel);
      return;
    }
    if (level === 2) {
      if (!this.gameApi) {
        this.questService?.resetLevelTwoPassportState(false);
        this.scene.start('LoadingScene', { targetScene: 'LevelTwoScene' });
        return;
      }
      this.gameApi.resetLevelTwo().pipe(
        switchMap(() => this.gameApi!.startLevelTwo()),
      ).subscribe({
        next: () => {
          this.questService?.resetLevelTwoPassportState(false);
          this.scene.start('LoadingScene', { targetScene: 'LevelTwoScene' });
        },
        error: (error: unknown) => this.showStartError(error, 'No se pudo reiniciar el nivel'),
      });
      return;
    }
    if (!this.gameApi) {
      this.questService?.restartLevelOne();
      this.scene.start('LoadingScene', { targetScene: 'AirportScene' });
      return;
    }
    this.gameApi.resetLevel().pipe(
      switchMap(() => this.gameApi!.startLevel()),
    ).subscribe({
      next: () => this.scene.start('LoadingScene', { targetScene: 'AirportScene' }),
      error: (error: unknown) => this.showStartError(error, 'No se pudo reiniciar el nivel'),
    });
  }

  private startLevel(): void {
    if (!this.gameApi) {
      this.scene.start('LoadingScene', { targetScene: 'AirportScene' });
      return;
    }
    this.gameApi.startLevel().subscribe({
      next: () => this.scene.start('LoadingScene', { targetScene: 'AirportScene' }),
      error: (error: unknown) => this.showStartError(error, 'No se pudo iniciar el nivel'),
    });
  }

  private isLevelOneComplete(): boolean {
    return this.gameApi?.progress()?.estado === 'COMPLETADO' ||
      this.questService?.quest().status === 'completed';
  }

  /** Nivel completado según el progreso del backend (el nivel 1 también mira el estado local). */
  private isLevelComplete(level: LevelNumber): boolean {
    if (level === 1) {
      return this.isLevelOneComplete();
    }
    const levelId = this.levelIdFor(level);
    if (!levelId) {
      return false;
    }
    return this.gameApi?.progresses().some(
      (item) => item.nivel === levelId && item.estado === 'COMPLETADO',
    ) ?? false;
  }

  private isLevelUnlockedInProgress(level: LevelNumber): boolean {
    const levelId = this.levelIdFor(level);
    if (!levelId) {
      return false;
    }
    return this.gameApi?.progresses().some(
      (item) => item.nivel === levelId && item.estado !== 'BLOQUEADO',
    ) ?? false;
  }

  private levelIdFor(level: LevelNumber): string | undefined {
    return (level === 2 ? this.gameApi?.levelTwo() : this.gameApi?.levelData(level))?.nivel_id ??
      this.gameApi?.levels().find((item) => item.numero === level)?.nivel_id;
  }

  private startLevelTwo(
    playButton?: Phaser.GameObjects.Image,
    loadingHint?: Phaser.GameObjects.Text,
  ): void {
    if (this.startPending) return;
    if (!this.gameApi) {
      this.scene.start('LoadingScene', { targetScene: 'LevelTwoScene' });
      return;
    }

    this.startPending = true;
    this.errorNotified = false;
    playButton?.disableInteractive().setAlpha(0.6);
    loadingHint?.setVisible(true);
    this.gameApi.loadLevelTwoData().pipe(
      switchMap(() => this.gameApi!.startLevelTwo()),
    ).subscribe({
      next: () => this.scene.start('LoadingScene', { targetScene: 'LevelTwoScene' }),
      error: (error: unknown) => {
        this.startPending = false;
        playButton?.setInteractive({ useHandCursor: true }).setAlpha(1);
        loadingHint?.setVisible(false);
        this.notifyLoadError(error, 'No se pudo iniciar el Nivel 2');
      },
    });
  }

  /** Inicia cualquiera de los niveles 3-6: carga su contenido del backend y abre su escena. */
  private startHubLevel(
    level: LevelHubLevel,
    playButton?: Phaser.GameObjects.Image,
    loadingHint?: Phaser.GameObjects.Text,
  ): void {
    if (this.startPending) return;
    const targetScene = LEVEL_HUB_SCENE_CONFIGS[level].sceneKey;
    if (!this.gameApi) {
      this.scene.start('LoadingScene', { targetScene });
      return;
    }
    this.startPending = true;
    this.errorNotified = false;
    playButton?.disableInteractive().setAlpha(0.6);
    loadingHint?.setVisible(true);
    this.gameApi.loadLevelData(level).pipe(
      switchMap(() => this.gameApi!.startLevelByNumber(level)),
    ).subscribe({
      next: () => {
        this.questService?.levelHubLevel.set(level);
        this.questService?.resetLevelHubSearchState(false);
        this.scene.start('LoadingScene', { targetScene });
      },
      error: (error: unknown) => {
        this.startPending = false;
        playButton?.setInteractive({ useHandCursor: true }).setAlpha(1);
        loadingHint?.setVisible(false);
        this.notifyLoadError(error, `No se pudo iniciar el Nivel ${level}`);
      },
    });
  }

  private replayHubLevel(level: LevelHubLevel): void {
    const targetScene = LEVEL_HUB_SCENE_CONFIGS[level].sceneKey;
    if (!this.gameApi) {
      this.scene.start('LoadingScene', { targetScene });
      return;
    }
    this.gameApi.loadLevelData(level).pipe(
      switchMap(() => this.gameApi!.resetLevelByNumber(level)),
      switchMap(() => this.gameApi!.startLevelByNumber(level)),
    ).subscribe({
      next: () => {
        this.questService?.levelHubLevel.set(level);
        this.questService?.resetLevelHubSearchState(false);
        this.scene.start('LoadingScene', { targetScene });
      },
      error: (error: unknown) => this.showStartError(error, 'No se pudo reiniciar el nivel'),
    });
  }

  private prefetchLevelTwoData(): void {
    this.gameApi?.loadLevelTwoData().subscribe({
      error: (error: unknown) => this.notifyLoadError(error, 'No se pudo cargar el Nivel 2'),
    });
  }

  private prefetchLevelData(level: LevelHubLevel): void {
    this.gameApi?.loadLevelData(level).subscribe({
      error: (error: unknown) => this.notifyLoadError(error, `No se pudo cargar el Nivel ${level}`),
    });
  }

  private notifyLoadError(error: unknown, title: string): void {
    if (this.errorNotified) return;
    this.errorNotified = true;
    this.showStartError(error, title);
  }
}
