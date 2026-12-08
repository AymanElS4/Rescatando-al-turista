import * as Phaser from 'phaser';
import { switchMap } from 'rxjs';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { GameApiService } from '../../services/game-api.service';

export class LevelSelectScene extends Phaser.Scene {
  constructor(
    private questService?: QuestService,
    private gameService?: GameService,
    private gameApi?: GameApiService,
  ) {
    super({ key: 'LevelSelectScene' });
  }

  preload(): void {
    const base = '/assets/MENU NIVELES';
    this.load.image('ls_fondo', `${base}/FONDO.png`);
    this.load.image('ls_calle', `${base}/Calle Guia.png`);
    this.load.image('ls_btn_back', `${base}/Boton Retroceder.png`);
    this.load.image('ls_btn_play', `${base}/Boton Play_1.png`);
    this.load.image('ls_lvl1', `${base}/Boton Nivel 1 Seleccionado.png`);
    this.load.image('ls_lvl1_label', `${base}/Letras Level 1.png`);
    this.load.image('ls_lvl2_lock', `${base}/Boton Nivel 2 Bloqueado.png`);
    this.load.image('ls_lvl3_lock', `${base}/Boton Nivel 3 Bloqueado.png`);
    this.load.image('ls_lvl4_lock', `${base}/Boton Nivel 4 Bloqueado.png`);
    this.load.image('ls_lvl5_lock', `${base}/Boton Nivel 5 Bloqueado.png`);
    this.load.image('ls_lvl6_lock', `${base}/Boton Nivel 6 Bloqueado.png`);
  }

  create(): void {
    const { width, height } = this.cameras.main;

    this.add.image(width / 2, height / 2, 'ls_fondo').setDisplaySize(width, height);
    this.add.image(width / 2, height * 0.54, 'ls_calle').setDisplaySize(width * 0.85, height * 0.65);

    const backBtn = this.add.image(52, 46, 'ls_btn_back')
      .setDisplaySize(54, 54)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    // Level 1 (unlocked)
    const lvl1 = this.add.image(width * 0.22, height * 0.62, 'ls_lvl1')
      .setDisplaySize(90, 90)
      .setInteractive({ useHandCursor: true });
    this.add.image(width * 0.22, height * 0.74, 'ls_lvl1_label').setDisplaySize(110, 34);
    lvl1.on('pointerdown', () => this.startLevel());

    // Locked levels 2..6
    const lockedPositions: Array<[number, number, string]> = [
      [width * 0.38, height * 0.44, 'ls_lvl2_lock'],
      [width * 0.54, height * 0.60, 'ls_lvl3_lock'],
      [width * 0.68, height * 0.38, 'ls_lvl4_lock'],
      [width * 0.80, height * 0.58, 'ls_lvl5_lock'],
      [width * 0.86, height * 0.32, 'ls_lvl6_lock'],
    ];
    lockedPositions.forEach(([x, y, key]) => {
      this.add.image(x, y, key).setDisplaySize(76, 76);
    });

    // Play button for selected Level 1
    const isLevel1Done = this.gameApi?.progress()?.estado === 'COMPLETADO' ||
      this.questService?.quest().status === 'completed';

    const playBtn = this.add.image(isLevel1Done ? width * 0.37 : width / 2, height - 54, 'ls_btn_play')
      .setDisplaySize(170, 56)
      .setInteractive({ useHandCursor: true });
    playBtn.on('pointerdown', () => this.startLevel());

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

      const replayContainer = this.add.container(width * 0.64, height - 54);
      const replayGfx = this.add.graphics();
      replayGfx.fillStyle(0x0f766e, 1);
      replayGfx.fillRoundedRect(-115, -26, 230, 52, 18);
      replayGfx.lineStyle(3, 0xfef08a, 1);
      replayGfx.strokeRoundedRect(-115, -26, 230, 52, 18);
      const replayText = this.add.text(0, 0, '🔄 VOLVER A JUGAR NIVEL 1', {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5);
      const replayHit = this.add.rectangle(0, 0, 230, 52, 0x000000, 0).setInteractive({ useHandCursor: true });
      replayHit.on('pointerdown', () => {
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
}
