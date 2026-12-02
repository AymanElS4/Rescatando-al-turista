import * as Phaser from 'phaser';

export class CharacterCustomizationScene extends Phaser.Scene {
  private selectedGender: 'male' | 'female' = 'male';
  private selectedTab: 'skin' | 'head' | 'shirt' | 'pants' = 'skin';

  constructor() {
    super({ key: 'CharacterCustomizationScene' });
  }

  preload(): void {
    const base = '/assets/MENU PERSONALIZACION';
    this.load.image('cc_fondo', `${base}/FONDO.png`);
    this.load.image('cc_back', `${base}/Boton Retroceder.png`);
    this.load.image('cc_pause', `${base}/Boton Pausa.png`);
    this.load.image('cc_continue', `${base}/Boton Continue.png`);
    this.load.image('cc_slot', `${base}/Recuadro de atributo sin seleecionar.png`);
    this.load.image('cc_slot_sel', `${base}/Recuadro de atributo seleecionado.png`);
    this.load.image('cc_char', `${base}/Personaje 1.png`);
    this.load.image('cc_male', `${base}/Opcion Masculino.png`);
    this.load.image('cc_male_sel', `${base}/Seleccionado Masculino.png`);
    this.load.image('cc_female', `${base}/Opcion Femenino.png`);
    this.load.image('cc_female_sel', `${base}/Seleccionado Femenino.png`);
    this.load.image('cc_skin', `${base}/Piel sin seleccionar.png`);
    this.load.image('cc_skin_sel', `${base}/Piel Selecccionado.png`);
    this.load.image('cc_head', `${base}/Cabeza sin seleccionar.png`);
    this.load.image('cc_head_sel', `${base}/Cabeza Seleccionada.png`);
    this.load.image('cc_shirt', `${base}/Camisa sin seleccionar.png`);
    this.load.image('cc_shirt_sel', `${base}/Camisa Seleccionada.png`);
    this.load.image('cc_pants', `${base}/Pantalon sin seleccionar.png`);
    this.load.image('cc_pants_sel', `${base}/Pantalon Seleccionado.png`);
  }

  create(): void {
    const { width, height } = this.cameras.main;

    this.add.image(width / 2, height / 2, 'cc_fondo').setDisplaySize(width, height);

    const backBtn = this.add.image(48, 42, 'cc_back')
      .setDisplaySize(48, 48)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    this.add.image(width - 48, 42, 'cc_pause').setDisplaySize(48, 48);

    // Gender buttons above character
    const femaleBtn = this.add.image(width * 0.12, height * 0.18, 'cc_female')
      .setDisplaySize(64, 58)
      .setInteractive({ useHandCursor: true });
    const maleBtn = this.add.image(width * 0.30, height * 0.18, 'cc_male_sel')
      .setDisplaySize(64, 58)
      .setInteractive({ useHandCursor: true });

    const refreshGender = () => {
      maleBtn.setTexture(this.selectedGender === 'male' ? 'cc_male_sel' : 'cc_male');
      femaleBtn.setTexture(this.selectedGender === 'female' ? 'cc_female_sel' : 'cc_female');
    };
    maleBtn.on('pointerdown', () => { this.selectedGender = 'male'; refreshGender(); });
    femaleBtn.on('pointerdown', () => { this.selectedGender = 'female'; refreshGender(); });

    // Character preview on the left
    this.add.image(width * 0.21, height * 0.52, 'cc_char').setDisplaySize(195, 290);

    // Continue button below character
    const continueBtn = this.add.image(width * 0.21, height - 46, 'cc_continue')
      .setDisplaySize(210, 62)
      .setInteractive({ useHandCursor: true });
    continueBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    // Attribute tabs on top right (Shirt, Pants, Head, Skin)
    const tabs: Array<{ id: 'shirt' | 'pants' | 'head' | 'skin'; x: number; normal: string; sel: string }> = [
      { id: 'shirt', x: width * 0.57, normal: 'cc_shirt', sel: 'cc_shirt_sel' },
      { id: 'pants', x: width * 0.64, normal: 'cc_pants', sel: 'cc_pants_sel' },
      { id: 'head', x: width * 0.71, normal: 'cc_head', sel: 'cc_head_sel' },
      { id: 'skin', x: width * 0.78, normal: 'cc_skin', sel: 'cc_skin_sel' },
    ];
    const tabSprites: Array<{ id: string; sprite: Phaser.GameObjects.Image; normal: string; sel: string }> = [];
    const refreshTabs = () => {
      tabSprites.forEach(t => t.sprite.setTexture(this.selectedTab === t.id ? t.sel : t.normal));
    };
    tabs.forEach(t => {
      const s = this.add.image(t.x, height * 0.13, this.selectedTab === t.id ? t.sel : t.normal)
        .setDisplaySize(72, 72)
        .setInteractive({ useHandCursor: true });
      s.on('pointerdown', () => { this.selectedTab = t.id; refreshTabs(); });
      tabSprites.push({ id: t.id, sprite: s, normal: t.normal, sel: t.sel });
    });

    // 4x3 grid of attribute slots on the right
    let selectedSlot = 1;
    const slots: Phaser.GameObjects.Image[] = [];
    const startX = width * 0.46;
    const startY = height * 0.36;
    const gapX = 142;
    const gapY = 142;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const idx = row * 4 + col;
        const slot = this.add.image(startX + col * gapX, startY + row * gapY, idx === selectedSlot ? 'cc_slot_sel' : 'cc_slot')
          .setDisplaySize(120, 120)
          .setInteractive({ useHandCursor: true });
        slot.on('pointerdown', () => {
          selectedSlot = idx;
          slots.forEach((sl, i) => sl.setTexture(i === selectedSlot ? 'cc_slot_sel' : 'cc_slot'));
        });
        slots.push(slot);
      }
    }
  }
}
