import * as Phaser from 'phaser';
import { switchMap } from 'rxjs';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { GameApiService } from '../../services/game-api.service';

export class LevelSelectScene extends Phaser.Scene {
  private levelTwoStartPending = false;
  private levelTwoErrorNotified = false;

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
      ['ls_lvl1', `${base}/Boton Nivel 1.png`],
      ['ls_lvl1_selected', `${base}/Boton Nivel 1 Seleccionado.png`],
      ['ls_lvl1_label', `${base}/Letras Level 1.png`],
      ['ls_lvl2_lock', `${base}/Boton Nivel 2 Bloqueado.png`],
      ['ls_lvl2', `${base}/Boton Nivel 2.png`],
      ['ls_lvl2_selected', `${base}/Boton Nivel 2 Seleccionado.png`],
      ['ls_lvl2_label', `${base}/Lettas Level 2.png`],
      ['ls_lvl3_lock', `${base}/Boton Nivel 3 Bloqueado.png`],
      ['ls_lvl4_lock', `${base}/Boton Nivel 4 Bloqueado.png`],
      ['ls_lvl5_lock', `${base}/Boton Nivel 5 Bloqueado.png`],
      ['ls_lvl6_lock', `${base}/Boton Nivel 6 Bloqueado.png`],
    ];
    assets.forEach(([key, path]) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.levelTwoStartPending = false;

    this.add.image(width / 2, height / 2, 'ls_fondo').setDisplaySize(width, height);
    this.add.image(width / 2, height * 0.54, 'ls_calle').setDisplaySize(width * 0.85, height * 0.65);

    const backBtn = this.add.image(52, 46, 'ls_btn_back')
      .setDisplaySize(54, 54)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    const isLevel1Done = this.isLevelOneComplete();
    const isLevel2Done = this.isLevelTwoComplete();
    let selectedLevel: 1 | 2 = 1;
    let lvl2!: Phaser.GameObjects.Image;
    let playBtn!: Phaser.GameObjects.Image;
    let replayContainer: Phaser.GameObjects.Container | null = null;
    let replayText: Phaser.GameObjects.Text | null = null;
    const syncReplayButton = () => {
      if (!replayContainer || !replayText) return;
      const canReplay = selectedLevel === 1 ? isLevel1Done : isLevel2Done;
      replayContainer.setVisible(canReplay);
      replayText.setText(selectedLevel === 2 ? '🔄 VOLVER A JUGAR NIVEL 2' : '🔄 VOLVER A JUGAR NIVEL 1');
    };

    // Level 1 is always available.
    const lvl1 = this.add.image(width * 0.22, height * 0.62, 'ls_lvl1_selected')
      .setDisplaySize(90, 90)
      .setInteractive({ useHandCursor: true });
    this.add.image(width * 0.22, height * 0.74, 'ls_lvl1_label').setDisplaySize(110, 34);
    lvl1.on('pointerdown', () => {
      selectedLevel = 1;
      lvl1.setTexture('ls_lvl1_selected');
      lvl2.setTexture(isLevel1Done ? 'ls_lvl2' : 'ls_lvl2_lock');
      playBtn.setX(isLevel1Done ? width * 0.22 : width / 2);
      syncReplayButton();
    });

    // Level 2 unlocks when Level 1 is completed.
    lvl2 = this.add.image(
      width * 0.38,
      height * 0.44,
      isLevel1Done ? 'ls_lvl2' : 'ls_lvl2_lock',
    ).setDisplaySize(76, 76);
    this.add.image(width * 0.38, height * 0.52, 'ls_lvl2_label').setDisplaySize(110, 34);
    if (isLevel1Done) {
      this.prefetchLevelTwoData();
      lvl2.setInteractive({ useHandCursor: true });
      lvl2.on('pointerdown', () => {
        selectedLevel = 2;
        lvl2.setTexture('ls_lvl2_selected');
        lvl1.setTexture('ls_lvl1');
        playBtn.setX(width * 0.38);
        syncReplayButton();
      });
    }

    // Locked levels 3..6
    const lockedPositions: Array<[number, number, string]> = [
      [width * 0.54, height * 0.60, 'ls_lvl3_lock'],
      [width * 0.68, height * 0.38, 'ls_lvl4_lock'],
      [width * 0.80, height * 0.58, 'ls_lvl5_lock'],
      [width * 0.86, height * 0.32, 'ls_lvl6_lock'],
    ];
    lockedPositions.forEach(([x, y, key]) => {
      this.add.image(x, y, key).setDisplaySize(76, 76);
    });

    playBtn = this.add.image(isLevel1Done ? width * 0.22 : width / 2, height - 54, 'ls_btn_play')
      .setDisplaySize(170, 56)
      .setInteractive({ useHandCursor: true });
    const levelTwoLoadingHint = this.add.text(width * 0.38, height - 96, 'Iniciando Nivel 2…', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#713f12',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10).setVisible(false);
    playBtn.on('pointerdown', () => {
      if (selectedLevel === 2) {
        this.startLevelTwo(playBtn, levelTwoLoadingHint);
      } else {
        this.startLevel();
      }
    });

    if (isLevel1Done) {
      const badge = this.add.text(width * 0.22, height * 0.50, '✓ COMPLETADO', {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#15803d',
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      }).setOrigin(0.5);
      badge.setDepth(5);
    }

    if (isLevel2Done) {
      const badge2 = this.add.text(width * 0.38, height * 0.32, '✓ COMPLETADO', {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#15803d',
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      }).setOrigin(0.5);
      badge2.setDepth(5);
    }

    if (isLevel1Done || isLevel2Done) {
      replayContainer = this.add.container(width * 0.72, height - 54);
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
      replayHit.on('pointerdown', () => {
        if (selectedLevel === 2) {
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
            error: (error: unknown) => this.gameService?.showFeedback({
              title: 'No se pudo reiniciar el nivel',
              message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
              isSuccess: false,
            }),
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
          error: (error: unknown) => this.gameService?.showFeedback({
            title: 'No se pudo reiniciar el nivel',
            message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
            isSuccess: false,
          }),
        });
      });
      replayContainer.add([replayGfx, replayText, replayHit]);
      syncReplayButton();
    }
  }

  private startLevel(): void {
    if (!this.gameApi) {
      this.scene.start('LoadingScene', { targetScene: 'AirportScene' });
      return;
    }
    this.gameApi.startLevel().subscribe({
      next: () => this.scene.start('LoadingScene', { targetScene: 'AirportScene' }),
      error: (error: unknown) => this.gameService?.showFeedback({
        title: 'No se pudo iniciar el nivel',
        message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
        isSuccess: false,
      }),
    });
  }

  private isLevelOneComplete(): boolean {
    return this.gameApi?.progress()?.estado === 'COMPLETADO' ||
      this.questService?.quest().status === 'completed';
  }

  private isLevelTwoComplete(): boolean {
    const levelTwoId = this.gameApi?.levelTwo()?.nivel_id;
    if (levelTwoId) {
      return this.gameApi?.progresses().some(
        (item) => item.nivel === levelTwoId && item.estado === 'COMPLETADO',
      ) ?? false;
    }
    const levelTwoMeta = this.gameApi?.levels().find((item) => item.numero === 2);
    if (!levelTwoMeta) {
      return false;
    }
    return this.gameApi?.progresses().some(
      (item) => item.nivel === levelTwoMeta.nivel_id && item.estado === 'COMPLETADO',
    ) ?? false;
  }

  private startLevelTwo(
    playButton?: Phaser.GameObjects.Image,
    loadingHint?: Phaser.GameObjects.Text,
  ): void {
    if (this.levelTwoStartPending) return;
    if (!this.gameApi) {
      this.scene.start('LoadingScene', { targetScene: 'LevelTwoScene' });
      return;
    }

    this.levelTwoStartPending = true;
    this.levelTwoErrorNotified = false;
    playButton?.disableInteractive().setAlpha(0.6);
    loadingHint?.setVisible(true);
    this.gameApi.loadLevelTwoData().pipe(
      switchMap(() => this.gameApi!.startLevelTwo()),
    ).subscribe({
      next: () => this.scene.start('LoadingScene', { targetScene: 'LevelTwoScene' }),
      error: (error: unknown) => {
        this.levelTwoStartPending = false;
        playButton?.setInteractive({ useHandCursor: true }).setAlpha(1);
        loadingHint?.setVisible(false);
        this.showLevelTwoError(error, 'No se pudo iniciar el Nivel 2');
      },
    });
  }

  private prefetchLevelTwoData(): void {
    this.gameApi?.loadLevelTwoData().subscribe({
      error: (error: unknown) => this.showLevelTwoError(error, 'No se pudo cargar el Nivel 2'),
    });
  }

  private showLevelTwoError(error: unknown, title: string): void {
    if (this.levelTwoErrorNotified) return;
    this.levelTwoErrorNotified = true;
    this.gameService?.showFeedback({
      title,
      message: this.gameApi?.getErrorMessage(error) ?? 'Inténtalo de nuevo más tarde.',
      isSuccess: false,
    });
  }
}
