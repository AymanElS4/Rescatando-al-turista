import * as Phaser from 'phaser';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  preload(): void {
    const base = '/assets/MENU PRINCIPAL';
    this.load.image('mm_fondo', `${base}/Fondo.png`);
    this.load.image('mm_logo', `${base}/Logo.png`);
    this.load.image('mm_btn_play', `${base}/Boton Play.png`);
    this.load.image('mm_btn_continue', `${base}/Boton Continue.png`);
    this.load.image('mm_btn_levels', `${base}/Boton Levels.png`);
    this.load.image('mm_btn_character', `${base}/Boton Character.png`);
    this.load.image('mm_btn_config', `${base}/Boton Configuracion.png`);
  }

  create(): void {
    const { width, height } = this.cameras.main;

    this.add.image(width / 2, height / 2, 'mm_fondo').setDisplaySize(width, height);
    this.add.image(width / 2, height * 0.24, 'mm_logo').setDisplaySize(360, 150);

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

    addButton(width / 2, height * 0.78, 'mm_btn_levels', 210, 56, () => {
      this.scene.start('LevelSelectScene');
    });

    addButton(width - 54, 48, 'mm_btn_config', 56, 56, () => {
      // Toggle mute as quick config action
      this.sound.mute = !this.sound.mute;
    });
  }
}
