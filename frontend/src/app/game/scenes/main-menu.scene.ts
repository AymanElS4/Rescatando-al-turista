import * as Phaser from 'phaser';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';

export class MainMenuScene extends Phaser.Scene {
  constructor(
    private gameService?: GameService,
    private playerService?: PlayerService,
  ) {
    super({ key: 'MainMenuScene' });
  }

  preload(): void {
    const base = '/assets/MENU PRINCIPAL';
    this.load.image('mm_fondo', `${base}/Fondo.png`);
    this.load.image('mm_logo', `${base}/Logo.png`);
    this.load.image('mm_btn_play', `${base}/Boton Play.png`);
    this.load.image('mm_btn_continue', `${base}/Boton Continue.png`);
    this.load.image('mm_btn_character', `${base}/Boton Character.png`);
    this.load.image('mm_btn_config', `${base}/Boton Configuracion.png`);
  }

  create(): void {
    const { width, height } = this.cameras.main;

    this.add.image(width / 2, height / 2, 'mm_fondo').setDisplaySize(width, height);
    this.add.image(width / 2, height * 0.24, 'mm_logo').setDisplaySize(360, 150);

    // Soles balance badge at top-left
    const solesCount = this.playerService?.soles() ?? 0;
    const solesBg = this.add.graphics();
    solesBg.fillStyle(0x1e293b, 0.85);
    solesBg.fillRoundedRect(20, 20, 156, 40, 20);
    solesBg.lineStyle(2, 0xfbbf24, 1);
    solesBg.strokeRoundedRect(20, 20, 156, 40, 20);
    this.add.text(98, 40, `🪙 ${solesCount} Soles`, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0.5);

    const addButton = (x: number, y: number, key: string, w: number, h: number, onClick: () => void) => {
      const btn = this.add.image(x, y, key).setDisplaySize(w, h).setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setScale(btn.scaleX * 1.05, btn.scaleY * 1.05));
      btn.on('pointerout', () => btn.setDisplaySize(w, h));
      btn.on('pointerdown', onClick);
      return btn;
    };

    addButton(width / 2, height * 0.52, 'mm_btn_play', 210, 62, () => {
      this.scene.start('LevelSelectScene');
    });

    addButton(width / 2, height * 0.65, 'mm_btn_character', 210, 56, () => {
      this.scene.start('CharacterCustomizationScene');
    });

    // Replace Levels button with Bitácora button matching the menu pill style
    this.createBitacoraButton(width / 2, height * 0.78, 210, 56, () => {
      if (this.gameService) {
        this.gameService.isHistoryOpen.set(true);
      }
    });

    addButton(width - 54, 48, 'mm_btn_config', 56, 56, () => {
      this.sound.mute = !this.sound.mute;
    });
  }

  private createBitacoraButton(x: number, y: number, w: number, h: number, onClick: () => void): void {
    const container = this.add.container(x, y);
    const gfx = this.add.graphics();
    gfx.fillStyle(0xfef3c7, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 24);
    gfx.fillStyle(0xf97316, 1);
    gfx.fillRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 20);
    gfx.fillStyle(0xfb923c, 1);
    gfx.fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 16, 18);

    const label = this.add.text(0, 0, 'BITÁCORA', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#c2410c',
      strokeThickness: 4,
    }).setOrigin(0.5);

    const hitArea = this.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    hitArea.on('pointerover', () => container.setScale(1.05));
    hitArea.on('pointerout', () => container.setScale(1));
    hitArea.on('pointerdown', onClick);

    container.add([gfx, label, hitArea]);
  }
}
