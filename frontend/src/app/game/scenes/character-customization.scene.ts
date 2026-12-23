import * as Phaser from 'phaser';
import { PlayerService } from '../../services/player.service';
import { GameService } from '../../services/game.service';
import { GameApiService } from '../../services/game-api.service';
import { Subscription, switchMap, tap } from 'rxjs';
import { PlayerCustomization } from '../../models/player.models';
import {
  buildTopDownPlayerTexture,
  queueFullBodyAvatarLayers,
  queueTopDownAvatarLayers,
  resolveAvatarAppearance,
} from '../../utils/avatar-renderer';

type AttributeCategory = 'head' | 'shirt' | 'pants' | 'skin';

interface AttributeCatalogItem {
  id: string;
  category: AttributeCategory;
  name: string;
  price: number;
  layerKey?: string;
  tint?: number;
  colorHex?: string;
  hatValue?: PlayerCustomization['hat'];
}

const ATTRIBUTE_CATALOG: Record<AttributeCategory, AttributeCatalogItem[]> = {
  head: [
    { id: 'head_chullo', category: 'head', name: 'Chullo Andino', price: 0, layerKey: 'fb_head_chullo', hatValue: 'chullo' },
    { id: 'head_none', category: 'head', name: 'Sin gorro', price: 20, hatValue: 'none' },
    { id: 'head_gorra', category: 'head', name: 'Gorra de Guía', price: 30, layerKey: 'fb_head_gorra', hatValue: 'gorra' },
    { id: 'head_montera', category: 'head', name: 'Montera Roja', price: 50, layerKey: 'fb_head_montera', hatValue: 'montera' },
    { id: 'head_chullo_dorado', category: 'head', name: 'Chullo Dorado', price: 100, layerKey: 'fb_head_chullo_dorado', hatValue: 'chullo_dorado' },
    { id: 'head_montera_azul', category: 'head', name: 'Montera Real', price: 120, layerKey: 'fb_head_montera_azul', hatValue: 'sombrero' },
  ],
  shirt: [
    { id: 'shirt_white', category: 'shirt', name: 'Polo Blanco', price: 0, layerKey: 'fb_shirt_white', colorHex: '#f8fafc' },
    { id: 'shirt_red', category: 'shirt', name: 'Polo Guía', price: 30, layerKey: 'fb_shirt_red', colorHex: '#dc2626' },
    { id: 'shirt_blue', category: 'shirt', name: 'Polo Cielo', price: 50, layerKey: 'fb_shirt_blue', colorHex: '#2563eb' },
    { id: 'shirt_green', category: 'shirt', name: 'Polo Selva', price: 60, layerKey: 'fb_shirt_green', colorHex: '#16a34a' },
    { id: 'shirt_gold', category: 'shirt', name: 'Polo Inca', price: 100, layerKey: 'fb_shirt_gold', colorHex: '#f59e0b' },
  ],
  pants: [
    { id: 'pants_blue', category: 'pants', name: 'Short Azul', price: 0, layerKey: 'fb_pants_blue', colorHex: '#1e3a5f' },
    { id: 'pants_khaki', category: 'pants', name: 'Pantalón Khaki', price: 30, layerKey: 'fb_pants_khaki', colorHex: '#b45309' },
    { id: 'pants_slate', category: 'pants', name: 'Pantalón Negro', price: 50, layerKey: 'fb_pants_slate', colorHex: '#1e293b' },
    { id: 'pants_green', category: 'pants', name: 'Pantalón Verde', price: 70, layerKey: 'fb_pants_green', colorHex: '#166534' },
  ],
  skin: [
    { id: 'skin_default', category: 'skin', name: 'Natural', price: 0, layerKey: 'fb_skin_default', colorHex: '#f5c29b' },
    { id: 'skin_light', category: 'skin', name: 'Clara', price: 30, layerKey: 'fb_skin_light', colorHex: '#ffe0c8' },
    { id: 'skin_warm', category: 'skin', name: 'Cálida', price: 30, layerKey: 'fb_skin_warm', colorHex: '#e0a97d' },
    { id: 'skin_deep', category: 'skin', name: 'Morena', price: 30, layerKey: 'fb_skin_deep', colorHex: '#b97a52' },
  ],
};

const FULL_BODY_PREVIEW_W = 166;
const FULL_BODY_PREVIEW_H = 387;

export class CharacterCustomizationScene extends Phaser.Scene {
  private selectedGender: 'male' | 'female' = 'male';
  private selectedTab: AttributeCategory = 'head';

  private solesText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  private femaleHairGraphic!: Phaser.GameObjects.Graphics;
  private bodySprite!: Phaser.GameObjects.Image;
  private pantsOverlay!: Phaser.GameObjects.Image;
  private shirtOverlay!: Phaser.GameObjects.Image;
  private headOverlay!: Phaser.GameObjects.Image;
  private inGamePreviewSprite!: Phaser.GameObjects.Image;

  private slotContainer!: Phaser.GameObjects.Container;
  private isSubmittingAttribute = false;
  private isLoadingShop = false;
  private shopRefreshSub?: Subscription;
  private activeMutationSub?: Subscription;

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
    this.load.image('hero_guia', '/assets/characters/guia.png');

    queueFullBodyAvatarLayers(this);
    queueTopDownAvatarLayers(this);
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.isSubmittingAttribute = false;
    this.isLoadingShop = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.shopRefreshSub?.unsubscribe();
      this.shopRefreshSub = undefined;
      this.activeMutationSub?.unsubscribe();
      this.activeMutationSub = undefined;
      this.isSubmittingAttribute = false;
      this.isLoadingShop = false;
    });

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

    const pauseBtn = this.add.image(width - 48, 42, 'cc_pause')
      .setDisplaySize(48, 48)
      .setInteractive({ useHandCursor: true });
    pauseBtn.on('pointerdown', () => {
      if (this.gameService) {
        this.gameService.isPauseOpen.set(true);
      } else {
        this.sound.mute = !this.sound.mute;
      }
    });

    // Gender buttons above character
    const femaleBtn = this.add.image(width * 0.13, height * 0.19, 'cc_female')
      .setDisplaySize(56, 50)
      .setInteractive({ useHandCursor: true });
    const maleBtn = this.add.image(width * 0.29, height * 0.19, 'cc_male_sel')
      .setDisplaySize(56, 50)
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
      this.refreshCharacterPreview();
    });
    femaleBtn.on('pointerdown', () => {
      this.selectedGender = 'female';
      this.playerService?.setGender('female');
      refreshGender();
      this.refreshCharacterPreview();
    });

    // Layered full-body character preview on the left (canonical 360x840 layers)
    const charX = width * 0.21;
    const charY = height * 0.54;

    this.femaleHairGraphic = this.add.graphics().setDepth(4);
    this.bodySprite = this.add.image(charX, charY, 'fb_skin_default')
      .setDisplaySize(FULL_BODY_PREVIEW_W, FULL_BODY_PREVIEW_H)
      .setDepth(5);
    this.pantsOverlay = this.add.image(charX, charY, 'fb_pants_blue')
      .setDisplaySize(FULL_BODY_PREVIEW_W, FULL_BODY_PREVIEW_H)
      .setDepth(6);
    this.shirtOverlay = this.add.image(charX, charY, 'fb_shirt_white')
      .setDisplaySize(FULL_BODY_PREVIEW_W, FULL_BODY_PREVIEW_H)
      .setDepth(7);
    this.headOverlay = this.add.image(charX, charY, 'fb_head_chullo')
      .setDisplaySize(FULL_BODY_PREVIEW_W, FULL_BODY_PREVIEW_H)
      .setDepth(8)
      .setVisible(false);

    // Compact live top-down preview badge showing how the moving character looks in-game
    const miniCardX = width * 0.34;
    const miniCardY = height * 0.77;
    const miniCard = this.add.graphics().setDepth(9);
    miniCard.fillStyle(0x0f172a, 0.78);
    miniCard.fillRoundedRect(miniCardX - 44, miniCardY - 46, 88, 92, 14);
    miniCard.lineStyle(2, 0xfbbf24, 0.9);
    miniCard.strokeRoundedRect(miniCardX - 44, miniCardY - 46, 88, 92, 14);
    this.add.text(miniCardX, miniCardY - 34, 'En juego', {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fde047',
    }).setOrigin(0.5).setDepth(10);
    this.inGamePreviewSprite = this.add.image(miniCardX, miniCardY + 6, 'hero_guia')
      .setDisplaySize(96, 71)
      .setDepth(10);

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

    if (this.gameApi) {
      const needsInitialLoad = this.gameApi.shop().length === 0 || !this.gameApi.avatar();
      if (needsInitialLoad) {
        this.isLoadingShop = true;
        this.statusText.setText('Cargando tienda de personalización...');
        this.statusText.setColor('#fef08a');
      }
      this.shopRefreshSub?.unsubscribe();
      this.shopRefreshSub = this.gameApi.loadAvatarAndShop().subscribe({
        next: () => {
          this.isLoadingShop = false;
          if (!this.scene.isActive()) return;
          this.selectedGender = this.playerService?.player().equippedAttributes?.gender ?? this.selectedGender;
          refreshGender();
          this.statusText.setText('Selecciona o compra atributos con tus Soles');
          this.statusText.setColor('#fef08a');
          this.refreshSolesDisplay();
          this.refreshCharacterPreview();
          this.renderSlots();
        },
        error: (error: unknown) => {
          this.isLoadingShop = false;
          if (!this.scene.isActive()) return;
          if (needsInitialLoad) {
            this.statusText.setText(this.gameApi?.getErrorMessage(error) ?? 'No se pudo cargar la tienda.');
            this.statusText.setColor('#fca5a5');
          }
        },
      });
    }
  }

  private refreshSolesDisplay(): void {
    const soles = this.playerService?.soles() ?? 0;
    this.solesText.setText(`🪙 ${soles} Soles`);
  }

  private refreshCharacterPreview(): void {
    const player = this.playerService?.player();
    const resolved = resolveAvatarAppearance(player?.equippedAttributes, player?.customization);

    // 1. Skin base sprite
    const skinItem = ATTRIBUTE_CATALOG.skin.find(i => i.id === resolved.skinId) ?? ATTRIBUTE_CATALOG.skin[1];
    if (skinItem.layerKey && this.textures.exists(skinItem.layerKey)) {
      this.bodySprite.setTexture(skinItem.layerKey);
    }

    // 1b. Subtle female hair locks behind shoulders/cheeks when gender === 'female'
    this.femaleHairGraphic.clear();
    if (resolved.gender === 'female') {
      const cx = this.bodySprite.x;
      const cy = this.bodySprite.y;
      this.femaleHairGraphic.fillStyle(0x39160e, 1);
      this.femaleHairGraphic.fillEllipse(cx - 44, cy - 84, 24, 82);
      this.femaleHairGraphic.fillEllipse(cx + 44, cy - 84, 24, 82);
      this.femaleHairGraphic.fillStyle(0xf43f5e, 1);
      this.femaleHairGraphic.fillCircle(cx - 48, cy - 52, 6);
      this.femaleHairGraphic.fillCircle(cx + 48, cy - 52, 6);
    }

    // 2. Pants layer
    const pantsItem = ATTRIBUTE_CATALOG.pants.find(i => i.id === resolved.pantsId) ?? ATTRIBUTE_CATALOG.pants[0];
    if (pantsItem.layerKey && this.textures.exists(pantsItem.layerKey)) {
      this.pantsOverlay.setTexture(pantsItem.layerKey).setVisible(true);
    } else {
      this.pantsOverlay.setVisible(false);
    }

    // 3. Shirt layer
    const shirtItem = ATTRIBUTE_CATALOG.shirt.find(i => i.id === resolved.shirtId) ?? ATTRIBUTE_CATALOG.shirt[0];
    if (shirtItem.layerKey && this.textures.exists(shirtItem.layerKey)) {
      this.shirtOverlay.setTexture(shirtItem.layerKey).setVisible(true);
    } else {
      this.shirtOverlay.setVisible(false);
    }

    // 4. Head layer
    const headItem = ATTRIBUTE_CATALOG.head.find(i => i.id === resolved.headId);
    if (headItem?.layerKey && this.textures.exists(headItem.layerKey)) {
      this.headOverlay.setTexture(headItem.layerKey).setVisible(true);
    } else {
      this.headOverlay.setVisible(false);
    }

    // 5. Live top-down in-game sprite preview
    const topDownKey = buildTopDownPlayerTexture(this, player, 'hero_guia');
    this.inGamePreviewSprite.setTexture(topDownKey).setDisplaySize(96, 71);
  }

  private renderSlots(): void {
    this.slotContainer.removeAll(true);

    const { width, height } = this.cameras.main;
    this.isSubmittingAttribute = false;
    this.isLoadingShop = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.shopRefreshSub?.unsubscribe();
      this.shopRefreshSub = undefined;
      this.activeMutationSub?.unsubscribe();
      this.activeMutationSub = undefined;
      this.isSubmittingAttribute = false;
      this.isLoadingShop = false;
    });
    const items = ATTRIBUTE_CATALOG[this.selectedTab];
    const player = this.playerService?.player();
    const resolved = resolveAvatarAppearance(player?.equippedAttributes, player?.customization);
    const equippedId =
      this.selectedTab === 'head' ? resolved.headId :
      this.selectedTab === 'shirt' ? resolved.shirtId :
      this.selectedTab === 'pants' ? resolved.pantsId :
      resolved.skinId;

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
        const effectivePrice = shopItem ? shopItem.precio_soles : item.price;
        const owned = shopItem && this.gameApi?.ownedAvatarElement(shopItem.elemento_id);
        const unlocked = this.gameApi && shopItem
          ? effectivePrice === 0 || !!owned
          : this.playerService ? this.playerService.isCustomizationUnlocked(item.id) : effectivePrice === 0;

        this.renderSlotIcon(item, x, y, unlocked);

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
            ? (effectivePrice === 0 ? 'Predeterminado' : '✓ Comprado')
            : `🪙 ${effectivePrice} Soles`;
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

  private renderSlotIcon(item: AttributeCatalogItem, x: number, y: number, unlocked: boolean): void {
    const alpha = unlocked ? 1 : 0.78;

    if (item.category === 'skin' && item.colorHex) {
      const swatch = this.add.graphics();
      const c = Phaser.Display.Color.HexStringToColor(item.colorHex).color;
      swatch.fillStyle(c, alpha);
      swatch.fillCircle(x, y - 12, 22);
      swatch.lineStyle(3, 0x334155, alpha);
      swatch.strokeCircle(x, y - 12, 22);
      this.slotContainer.add(swatch);
      return;
    }

    if (item.layerKey && this.textures.exists(item.layerKey)) {
      const icon = this.add.image(x, y - 14, item.layerKey).setAlpha(alpha);
      // Crop around the item's region and offset Y so the cropped bounds center at (x, y - 14)
      if (item.category === 'head') {
        icon.setCrop(45, 0, 270, 395);
        icon.setDisplaySize(65, 151);
        icon.setPosition(x, y + 27);
      } else if (item.category === 'shirt') {
        icon.setCrop(50, 340, 260, 265);
        icon.setDisplaySize(79, 185);
        icon.setPosition(x, y - 25);
      } else if (item.category === 'pants') {
        icon.setCrop(85, 550, 190, 240);
        icon.setDisplaySize(86, 201);
        icon.setPosition(x, y - 73);
      }
      this.slotContainer.add(icon);
      return;
    }

    const noneTxt = this.add.text(x, y - 12, '🚫', { fontSize: '28px' }).setOrigin(0.5);
    this.slotContainer.add(noneTxt);
  }

  private onSelectItem(item: AttributeCatalogItem): void {
    const playerService = this.playerService;
    if (!playerService || this.isSubmittingAttribute || this.isLoadingShop) return;

    // Prevent an in-flight initial refresh from overwriting this purchase/equip mutation.
    this.shopRefreshSub?.unsubscribe();
    this.shopRefreshSub = undefined;

    const shopItem = this.gameApi?.shopElementByKey(item.id);
    const effectivePrice = shopItem ? shopItem.precio_soles : item.price;

    if (!this.gameApi || (!shopItem && effectivePrice === 0)) {
      const result = playerService.purchaseOrEquipAttribute({ ...item, price: effectivePrice });
      if (!result.ok) {
        this.statusText.setText(
          `🔒 "${item.name}" cuesta ${effectivePrice} Soles (tienes ${playerService.soles()}). ¡Completa niveles!`,
        );
        this.statusText.setColor('#fca5a5');
        return;
      }
      this.statusText.setText(`✨ Equipado: ${item.name}`);
      this.statusText.setColor('#fef08a');
      this.refreshSolesDisplay();
      this.refreshCharacterPreview();
      this.renderSlots();
      return;
    }

    if (!shopItem) {
      this.statusText.setText(`No se encontró "${item.name}" en la tienda del backend.`);
      this.statusText.setColor('#fca5a5');
      return;
    }

    const owned = this.gameApi.ownedAvatarElement(shopItem.elemento_id);
    if (owned?.equipado) {
      this.statusText.setText(`✓ Ya tienes equipado: ${item.name}`);
      this.statusText.setColor('#fef08a');
      return;
    }

    if (!owned && effectivePrice > 0 && playerService.soles() < effectivePrice) {
      this.statusText.setText(
        `🔒 "${item.name}" cuesta ${effectivePrice} Soles (tienes ${playerService.soles()}). ¡Completa niveles!`,
      );
      this.statusText.setColor('#fca5a5');
      return;
    }

    let purchased = false;
    const equipRequest = owned
      ? this.gameApi.equipElement(owned.avatar_elemento_id, true)
      : this.gameApi.purchaseElement(shopItem.elemento_id).pipe(
        tap((result) => purchased = result.comprado),
        switchMap((result) => this.gameApi!.equipElement(result.elemento.avatar_elemento_id, true)),
      );
    this.isSubmittingAttribute = true;
    this.statusText.setText(`Guardando "${item.name}"...`);
    this.statusText.setColor('#fef08a');
    this.activeMutationSub?.unsubscribe();
    this.activeMutationSub = equipRequest.subscribe({
      next: () => {
        this.isSubmittingAttribute = false;
        playerService.applyBackendAttribute({ ...item, price: effectivePrice });
        if (!this.scene.isActive()) return;
        this.statusText.setText(
          purchased ? `🎉 ¡Compraste y equipaste "${item.name}" por ${effectivePrice} Soles!` : `✨ Equipado: ${item.name}`,
        );
        this.statusText.setColor(purchased ? '#86efac' : '#fef08a');
        this.refreshSolesDisplay();
        this.refreshCharacterPreview();
        this.renderSlots();
      },
      error: (error: unknown) => {
        this.isSubmittingAttribute = false;
        if (!this.scene.isActive()) return;
        this.statusText.setText(this.gameApi?.getErrorMessage(error) ?? 'No se pudo guardar el atributo.');
        this.statusText.setColor('#fca5a5');
        this.refreshSolesDisplay();
        this.refreshCharacterPreview();
        this.renderSlots();
      },
    });
  }
}
