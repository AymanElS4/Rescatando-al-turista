import * as Phaser from 'phaser';
import { PlayerService } from '../../services/player.service';
import { GameService } from '../../services/game.service';
import { GameApiService } from '../../services/game-api.service';
import { switchMap, tap } from 'rxjs';
import { PlayerCustomization } from '../../models/player.models';

type AttributeCategory = 'head' | 'shirt' | 'pants' | 'skin';

interface AttributeCatalogItem {
  id: string;
  category: AttributeCategory;
  name: string;
  price: number;
  textureKey?: string;
  tint?: number;
  colorHex?: string;
  hatValue?: PlayerCustomization['hat'];
}

const ATTRIBUTE_CATALOG: Record<AttributeCategory, AttributeCatalogItem[]> = {
  head: [
    { id: 'head_none', category: 'head', name: 'Sin gorro', price: 0, hatValue: 'none' },
    { id: 'head_chullo', category: 'head', name: 'Chullo Andino', price: 0, textureKey: 'attr_head_chullo', hatValue: 'chullo' },
    { id: 'head_montera', category: 'head', name: 'Montera Roja', price: 50, textureKey: 'attr_head_montera', hatValue: 'montera' },
    { id: 'head_chullo_dorado', category: 'head', name: 'Chullo Dorado', price: 100, textureKey: 'attr_head_chullo', tint: 0xfacc15, hatValue: 'chullo_dorado' },
    { id: 'head_montera_azul', category: 'head', name: 'Montera Real', price: 120, textureKey: 'attr_head_montera', tint: 0x60a5fa, hatValue: 'sombrero' },
  ],
  shirt: [
    { id: 'shirt_white', category: 'shirt', name: 'Polo Blanco', price: 0, colorHex: '#f8fafc' },
    { id: 'shirt_red', category: 'shirt', name: 'Polo Guía', price: 30, colorHex: '#dc2626' },
    { id: 'shirt_blue', category: 'shirt', name: 'Polo Cielo', price: 50, colorHex: '#2563eb' },
    { id: 'shirt_green', category: 'shirt', name: 'Polo Selva', price: 60, colorHex: '#16a34a' },
    { id: 'shirt_gold', category: 'shirt', name: 'Polo Inca', price: 100, colorHex: '#f59e0b' },
  ],
  pants: [
    { id: 'pants_blue', category: 'pants', name: 'Short Azul', price: 0, colorHex: '#1e3a5f' },
    { id: 'pants_khaki', category: 'pants', name: 'Short Khaki', price: 30, colorHex: '#b45309' },
    { id: 'pants_slate', category: 'pants', name: 'Short Negro', price: 50, colorHex: '#1e293b' },
    { id: 'pants_green', category: 'pants', name: 'Short Verde', price: 70, colorHex: '#166534' },
  ],
  skin: [
    { id: 'skin_default', category: 'skin', name: 'Natural', price: 0, colorHex: '#f5c29b' },
    { id: 'skin_warm', category: 'skin', name: 'Cálida', price: 0, colorHex: '#e0a97d' },
    { id: 'skin_light', category: 'skin', name: 'Clara', price: 0, colorHex: '#ffe0c8' },
    { id: 'skin_deep', category: 'skin', name: 'Morena', price: 0, colorHex: '#b97a52' },
  ],
};

export class CharacterCustomizationScene extends Phaser.Scene {
  private selectedGender: 'male' | 'female' = 'male';
  private selectedTab: AttributeCategory = 'head';

  private solesText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private headOverlay!: Phaser.GameObjects.Image;
  private shirtGraphic!: Phaser.GameObjects.Graphics;
  private pantsGraphic!: Phaser.GameObjects.Graphics;
  private charSprite!: Phaser.GameObjects.Image;
  private slotContainer!: Phaser.GameObjects.Container;
  private isSubmittingAttribute = false;

  constructor(
    private playerService?: PlayerService,
    private gameService?: GameService,
    private gameApi?: GameApiService,
  ) {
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

    // ATRIBUTOS de cabeza reales
    this.load.image('attr_head_montera', `${base}/ATRIBUTOS/Cabeza/Atrubuto 1 Cabeza.png`);
    this.load.image('attr_head_chullo', `${base}/ATRIBUTOS/Cabeza/Atributo 2 Cabeza.png`);
  }

  create(): void {
    const { width, height } = this.cameras.main;

    const equipped = this.playerService?.player().equippedAttributes;
    this.selectedGender = equipped?.gender ?? 'male';

    this.add.image(width / 2, height / 2, 'cc_fondo').setDisplaySize(width, height);

    const backBtn = this.add.image(48, 42, 'cc_back')
      .setDisplaySize(48, 48)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    // Soles balance pill at top-left next to back button
    const solesBox = this.add.graphics();
    solesBox.fillStyle(0x1e293b, 0.9);
    solesBox.fillRoundedRect(88, 22, 165, 38, 18);
    solesBox.lineStyle(2, 0xfbbf24, 1);
    solesBox.strokeRoundedRect(88, 22, 165, 38, 18);
    this.solesText = this.add.text(170, 41, '', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0.5);

    this.add.image(width - 48, 42, 'cc_pause').setDisplaySize(48, 48);

    // Gender buttons above character
    const femaleBtn = this.add.image(width * 0.13, height * 0.19, 'cc_female')
      .setDisplaySize(60, 54)
      .setInteractive({ useHandCursor: true });
    const maleBtn = this.add.image(width * 0.29, height * 0.19, 'cc_male_sel')
      .setDisplaySize(60, 54)
      .setInteractive({ useHandCursor: true });

    const refreshGender = () => {
      maleBtn.setTexture(this.selectedGender === 'male' ? 'cc_male_sel' : 'cc_male');
      femaleBtn.setTexture(this.selectedGender === 'female' ? 'cc_female_sel' : 'cc_female');
    };
    refreshGender();
    maleBtn.on('pointerdown', () => {
      this.selectedGender = 'male';
      this.playerService?.setGender('male');
      refreshGender();
    });
    femaleBtn.on('pointerdown', () => {
      this.selectedGender = 'female';
      this.playerService?.setGender('female');
      refreshGender();
    });

    // Character preview on the left (311x836 exact aspect ratio -> 126x339)
    const charX = width * 0.21;
    const charY = height * 0.54;
    this.charSprite = this.add.image(charX, charY, 'cc_char').setDisplaySize(126, 339).setDepth(5);
    this.shirtGraphic = this.add.graphics().setDepth(6);
    this.pantsGraphic = this.add.graphics().setDepth(6);
    this.headOverlay = this.add.image(charX + 2, charY - 120, 'attr_head_chullo')
      .setDepth(8)
      .setVisible(false);

    // Continue button below character
    const continueBtn = this.add.image(width * 0.21, height - 42, 'cc_continue')
      .setDisplaySize(200, 56)
      .setInteractive({ useHandCursor: true });
    continueBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

    // Attribute tabs on top right (Shirt, Pants, Head, Skin)
    const tabs: Array<{ id: AttributeCategory; x: number; normal: string; sel: string }> = [
      { id: 'shirt', x: width * 0.54, normal: 'cc_shirt', sel: 'cc_shirt_sel' },
      { id: 'pants', x: width * 0.62, normal: 'cc_pants', sel: 'cc_pants_sel' },
      { id: 'head', x: width * 0.70, normal: 'cc_head', sel: 'cc_head_sel' },
      { id: 'skin', x: width * 0.78, normal: 'cc_skin', sel: 'cc_skin_sel' },
    ];
    const tabSprites: Array<{ id: AttributeCategory; sprite: Phaser.GameObjects.Image; normal: string; sel: string }> = [];
    const refreshTabs = () => {
      tabSprites.forEach(t => t.sprite.setTexture(this.selectedTab === t.id ? t.sel : t.normal));
    };
    tabs.forEach(t => {
      const s = this.add.image(t.x, height * 0.13, this.selectedTab === t.id ? t.sel : t.normal)
        .setDisplaySize(68, 68)
        .setInteractive({ useHandCursor: true });
      s.on('pointerdown', () => {
        this.selectedTab = t.id;
        refreshTabs();
        this.renderSlots();
      });
      tabSprites.push({ id: t.id, sprite: s, normal: t.normal, sel: t.sel });
    });

    // Status message below slots
    this.statusText = this.add.text(width * 0.66, height - 24, 'Selecciona o compra atributos con tus Soles', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fef08a',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      padding: { left: 10, right: 10, top: 4, bottom: 4 },
    }).setOrigin(0.5);

    this.slotContainer = this.add.container(0, 0);

    this.refreshSolesDisplay();
    this.refreshCharacterPreview();
    this.renderSlots();
  }

  private refreshSolesDisplay(): void {
    const soles = this.playerService?.soles() ?? 0;
    this.solesText.setText(`🪙 ${soles} Soles`);
  }

  private refreshCharacterPreview(): void {
    const charX = this.charSprite.x;
    const charY = this.charSprite.y;
    const equipped = this.playerService?.player().equippedAttributes;

    // 1. Skin tint on character base
    const skinItem = ATTRIBUTE_CATALOG.skin.find(i => i.id === (equipped?.skinId ?? 'skin_default'));
    if (skinItem?.colorHex && skinItem.id !== 'skin_default') {
      this.charSprite.setTint(Phaser.Display.Color.HexStringToColor(skinItem.colorHex).color);
    } else {
      this.charSprite.clearTint();
    }

    // 2. Shirt overlay on torso (fitted to 126x339 preview of 311x836 Personaje 1.png)
    this.shirtGraphic.clear();
    const shirtItem = ATTRIBUTE_CATALOG.shirt.find(i => i.id === (equipped?.shirtId ?? 'shirt_white'));
    if (shirtItem?.colorHex) {
      const shirtColor = Phaser.Display.Color.HexStringToColor(shirtItem.colorHex).color;
      this.shirtGraphic.fillStyle(shirtColor, 0.96);
      this.shirtGraphic.fillRoundedRect(charX - 24, charY - 12, 48, 62, 10);
      this.shirtGraphic.fillRoundedRect(charX - 36, charY - 10, 16, 26, 6);
      this.shirtGraphic.fillRoundedRect(charX + 20, charY - 10, 16, 26, 6);
    }

    // 3. Pants overlay over shorts
    this.pantsGraphic.clear();
    const pantsItem = ATTRIBUTE_CATALOG.pants.find(i => i.id === (equipped?.pantsId ?? 'pants_blue'));
    if (pantsItem?.colorHex && pantsItem.id !== 'pants_blue') {
      const pantsColor = Phaser.Display.Color.HexStringToColor(pantsItem.colorHex).color;
      this.pantsGraphic.fillStyle(pantsColor, 0.96);
      this.pantsGraphic.fillRoundedRect(charX - 22, charY + 52, 20, 44, 4);
      this.pantsGraphic.fillRoundedRect(charX + 2, charY + 52, 20, 44, 4);
      this.pantsGraphic.fillRect(charX - 22, charY + 50, 44, 16);
    }

    // 4. Head attribute overlay from ATRIBUTOS/Cabeza
    const headItem = ATTRIBUTE_CATALOG.head.find(i => i.id === (equipped?.headId ?? 'head_chullo'));
    if (headItem?.textureKey) {
      this.headOverlay.setTexture(headItem.textureKey);
      if (headItem.textureKey === 'attr_head_chullo') {
        // 91x148 chullo fits neatly over the top of the head
        this.headOverlay.setPosition(charX + 4, charY - 108);
        this.headOverlay.setDisplaySize(76, 122);
      } else {
        // 203x208 montera rests slightly tilted at the top-left
        this.headOverlay.setPosition(charX - 10, charY - 118);
        this.headOverlay.setDisplaySize(86, 88);
      }
      if (headItem.tint) {
        this.headOverlay.setTint(headItem.tint);
      } else {
        this.headOverlay.clearTint();
      }
      this.headOverlay.setVisible(true);
    } else {
      this.headOverlay.setVisible(false);
    }
  }

  private renderSlots(): void {
    this.slotContainer.removeAll(true);

    const { width, height } = this.cameras.main;
    const items = ATTRIBUTE_CATALOG[this.selectedTab];
    const equipped = this.playerService?.player().equippedAttributes;
    const equippedId =
      this.selectedTab === 'head' ? (equipped?.headId ?? 'head_chullo') :
      this.selectedTab === 'shirt' ? (equipped?.shirtId ?? 'shirt_white') :
      this.selectedTab === 'pants' ? (equipped?.pantsId ?? 'pants_blue') :
      (equipped?.skinId ?? 'skin_default');

    const startX = width * 0.45;
    const startY = height * 0.34;
    const gapX = 136;
    const gapY = 132;

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const idx = row * 4 + col;
        const x = startX + col * gapX;
        const y = startY + row * gapY;
        const item = items[idx];
        const isEquipped = item ? item.id === equippedId : false;

        const slotBg = this.add.image(x, y, isEquipped ? 'cc_slot_sel' : 'cc_slot')
          .setDisplaySize(114, 114);
        this.slotContainer.add(slotBg);

        if (!item) continue;

        const shopItem = this.gameApi?.shopElementByKey(item.id);
        const owned = shopItem && this.gameApi?.ownedAvatarElement(shopItem.elemento_id);
        const unlocked = this.gameApi
          ? item.price === 0 || !!owned
          : this.playerService ? this.playerService.isCustomizationUnlocked(item.id) : item.price === 0;

        // Visual item preview inside slot
        if (item.textureKey) {
          const icon = this.add.image(x, y - 10, item.textureKey);
          if (item.textureKey === 'attr_head_chullo') {
            icon.setDisplaySize(44, 70);
          } else {
            icon.setDisplaySize(64, 66);
          }
          if (item.tint) icon.setTint(item.tint);
          if (!unlocked) icon.setAlpha(0.75);
          this.slotContainer.add(icon);
        } else if (item.colorHex) {
          const swatch = this.add.graphics();
          const c = Phaser.Display.Color.HexStringToColor(item.colorHex).color;
          swatch.fillStyle(c, 1);
          swatch.fillRoundedRect(x - 24, y - 30, 48, 42, 10);
          swatch.lineStyle(2, 0x334155, 1);
          swatch.strokeRoundedRect(x - 24, y - 30, 48, 42, 10);
          this.slotContainer.add(swatch);
        } else {
          const noneTxt = this.add.text(x, y - 10, '🚫', { fontSize: '28px' }).setOrigin(0.5);
          this.slotContainer.add(noneTxt);
        }

        // Item name
        const nameTxt = this.add.text(x, y + 26, item.name, {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#0f172a',
        }).setOrigin(0.5);
        this.slotContainer.add(nameTxt);

        // Status / price pill
        const badgeLabel = isEquipped
          ? '✓ Equipado'
          : unlocked
            ? 'Gratis / Tuyo'
            : `🪙 ${item.price} Soles`;
        const badgeColor = isEquipped ? '#15803d' : unlocked ? '#0369a1' : '#b45309';

        const priceTxt = this.add.text(x, y + 42, badgeLabel, {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: badgeColor,
          padding: { left: 5, right: 5, top: 2, bottom: 2 },
        }).setOrigin(0.5);
        this.slotContainer.add(priceTxt);

        slotBg.setInteractive({ useHandCursor: true });
        slotBg.on('pointerdown', () => this.onSelectItem(item));
      }
    }
  }

  private onSelectItem(item: AttributeCatalogItem): void {
    const playerService = this.playerService;
    if (!playerService || this.isSubmittingAttribute) return;

    if (!this.gameApi) {
      const result = playerService.purchaseOrEquipAttribute(item);
      if (!result.ok) {
        this.statusText.setText(
          `🔒 "${item.name}" cuesta ${item.price} Soles (tienes ${playerService.soles()}). ¡Completa niveles!`,
        );
        this.statusText.setColor('#fca5a5');
        return;
      }
      this.refreshSolesDisplay();
      this.refreshCharacterPreview();
      this.renderSlots();
      return;
    }

    const shopItem = this.gameApi.shopElementByKey(item.id);
    if (!shopItem) {
      this.statusText.setText(`No se encontró "${item.name}" en la tienda del backend.`);
      this.statusText.setColor('#fca5a5');
      return;
    }

    const owned = this.gameApi.ownedAvatarElement(shopItem.elemento_id);
    let purchased = false;
    const equipRequest = owned
      ? this.gameApi.equipElement(owned.avatar_elemento_id, true)
      : this.gameApi.purchaseElement(shopItem.elemento_id).pipe(
        tap((result) => purchased = result.comprado),
        switchMap((result) => this.gameApi!.equipElement(result.elemento.avatar_elemento_id, true)),
      );
    this.isSubmittingAttribute = true;
    this.statusText.setText(`Guardando "${item.name}"...`);
    equipRequest.subscribe({
      next: () => {
        this.isSubmittingAttribute = false;
        playerService.applyBackendAttribute(item);
        this.statusText.setText(
          purchased ? `🎉 ¡Compraste y equipaste "${item.name}" por ${item.price} Soles!` : `✨ Equipado: ${item.name}`,
        );
        this.statusText.setColor(purchased ? '#86efac' : '#fef08a');
        this.refreshSolesDisplay();
        this.refreshCharacterPreview();
        this.renderSlots();
      },
      error: (error: unknown) => {
        this.isSubmittingAttribute = false;
        this.statusText.setText(this.gameApi?.getErrorMessage(error) ?? 'No se pudo guardar el atributo.');
        this.statusText.setColor('#fca5a5');
      },
    });
  }
}
