import { Injectable, computed, effect, signal } from '@angular/core';
import { PlayerState, PlayerCustomization, InventoryItem, Badge, EquippedAttributes } from '../models/player.models';
import { AudioSynthesisService } from './audio.service';

const DEFAULT_UNLOCKED_CUSTOMIZATIONS = [
  'head_chullo',
  'shirt_white',
  'pants_blue',
  'skin_default',
];

const DEFAULT_EQUIPPED_ATTRIBUTES: EquippedAttributes = {
  gender: 'male',
  headId: 'head_chullo',
  shirtId: 'shirt_white',
  pantsId: 'pants_blue',
  skinId: 'skin_default',
};

const SERVER_ATTRIBUTE_CATALOG: Record<string, {
  category: 'head' | 'shirt' | 'pants' | 'skin';
  hatValue?: PlayerCustomization['hat'];
  colorHex?: string;
}> = {
  head_none: { category: 'head', hatValue: 'none' },
  head_chullo: { category: 'head', hatValue: 'chullo' },
  head_montera: { category: 'head', hatValue: 'montera' },
  head_chullo_dorado: { category: 'head', hatValue: 'chullo_dorado' },
  head_montera_azul: { category: 'head', hatValue: 'sombrero' },
  head_gorra: { category: 'head', hatValue: 'gorra' },
  shirt_white: { category: 'shirt', colorHex: '#f8fafc' },
  shirt_red: { category: 'shirt', colorHex: '#dc2626' },
  shirt_blue: { category: 'shirt', colorHex: '#2563eb' },
  shirt_green: { category: 'shirt', colorHex: '#16a34a' },
  shirt_gold: { category: 'shirt', colorHex: '#f59e0b' },
  pants_blue: { category: 'pants', colorHex: '#1e3a5f' },
  pants_khaki: { category: 'pants', colorHex: '#b45309' },
  pants_slate: { category: 'pants', colorHex: '#1e293b' },
  pants_green: { category: 'pants', colorHex: '#166534' },
  skin_default: { category: 'skin', colorHex: '#f5c29b' },
  skin_warm: { category: 'skin', colorHex: '#e0a97d' },
  skin_light: { category: 'skin', colorHex: '#ffe0c8' },
  skin_deep: { category: 'skin', colorHex: '#b97a52' },
};

const DEFAULT_PLAYER: PlayerState = {
  customization: {
    name: 'Guía Inti',
    skinTone: '#f5c29b',
    hairStyle: 'short',
    hairColor: '#271c19',
    outfitColor: '#f8fafc',
    pantsColor: '#1e3a5f',
    hat: 'chullo'
  },
  x: 200,
  y: 300,
  direction: 'up',
  isMoving: false,
  level: 1,
  xp: 150,
  coins: 0,
  inventory: [],
  badges: [
    {
      id: 'novice_guide',
      title: 'Guía Principiante',
      description: 'Llegaste con entusiasmo a San Pedro de las Nubes.',
      icon: '🌱'
    }
  ],
  completedActivities: [],
  rewardedLevelIds: [],
  unlockedCustomizationIds: DEFAULT_UNLOCKED_CUSTOMIZATIONS,
  equippedAttributes: DEFAULT_EQUIPPED_ATTRIBUTES,
};

@Injectable({
  providedIn: 'root'
})
export class PlayerService {
  public player = signal<PlayerState>(this.loadPlayer());
  public soles = computed(() => this.player().coins);

  constructor(private audio: AudioSynthesisService) {
    effect(() => {
      try {
        localStorage.setItem('rpg_player', JSON.stringify(this.player()));
      } catch {}
    });
  }

  private loadPlayer(): PlayerState {
    try {
      const saved = localStorage.getItem('rpg_player');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.customization) {
          return {
            ...DEFAULT_PLAYER,
            ...parsed,
            rewardedLevelIds: Array.isArray(parsed.rewardedLevelIds) ? parsed.rewardedLevelIds : [],
            unlockedCustomizationIds: Array.isArray(parsed.unlockedCustomizationIds)
              ? Array.from(new Set([...DEFAULT_UNLOCKED_CUSTOMIZATIONS, ...parsed.unlockedCustomizationIds]))
              : DEFAULT_UNLOCKED_CUSTOMIZATIONS,
            equippedAttributes: {
              ...DEFAULT_EQUIPPED_ATTRIBUTES,
              ...(parsed.equippedAttributes || {}),
            },
          };
        }
      }
    } catch {}
    return DEFAULT_PLAYER;
  }

  public updateCustomization(custom: Partial<PlayerCustomization>): void {
    this.audio.playClick();
    this.player.update(p => ({
      ...p,
      customization: { ...p.customization, ...custom }
    }));
  }

  public setPosition(x: number, y: number, direction?: PlayerState['direction']): void {
    this.player.update(p => ({
      ...p,
      x: Math.round(x),
      y: Math.round(y),
      direction: direction || p.direction
    }));
  }

  public setMoving(isMoving: boolean, direction?: PlayerState['direction']): void {
    this.player.update(p => ({
      ...p,
      isMoving,
      direction: direction || p.direction
    }));
  }

  public addXp(amount: number): void {
    this.audio.playLevelUp();
    this.player.update(p => {
      const newXp = p.xp + amount;
      const nextLevel = Math.floor(newXp / 300) + 1;
      return {
        ...p,
        xp: newXp,
        level: nextLevel
      };
    });
  }

  public addCoins(amount: number): void {
    this.audio.playCoin();
    this.player.update(p => ({
      ...p,
      coins: p.coins + amount
    }));
  }

  public setServerSoles(amount: number): void {
    this.player.update((player) => ({ ...player, coins: amount }));
  }

  public syncBackendAttributes(
    elements: Array<{ categoria: string; recurso_visual: string; equipado: boolean }>,
  ): void {
    const ownedIds = elements
      .map((element) => element.recurso_visual)
      .filter((key) => SERVER_ATTRIBUTE_CATALOG[key] !== undefined);
    const equipped = elements.filter((element) => element.equipado);

    this.player.update((player) => {
      const equippedAttributes: EquippedAttributes = {
        ...DEFAULT_EQUIPPED_ATTRIBUTES,
        gender: player.equippedAttributes?.gender ?? DEFAULT_EQUIPPED_ATTRIBUTES.gender,
      };
      const customization: PlayerCustomization = {
        ...player.customization,
        skinTone: DEFAULT_PLAYER.customization.skinTone,
        outfitColor: DEFAULT_PLAYER.customization.outfitColor,
        pantsColor: DEFAULT_PLAYER.customization.pantsColor,
        hat: DEFAULT_PLAYER.customization.hat,
      };
      for (const element of equipped) {
        const attribute = SERVER_ATTRIBUTE_CATALOG[element.recurso_visual];
        if (!attribute || attribute.category !== element.categoria) continue;

        if (attribute.category === 'head') {
          equippedAttributes.headId = element.recurso_visual;
          if (attribute.hatValue) customization.hat = attribute.hatValue;
        } else if (attribute.category === 'shirt') {
          equippedAttributes.shirtId = element.recurso_visual;
          if (attribute.colorHex) customization.outfitColor = attribute.colorHex;
        } else if (attribute.category === 'pants') {
          equippedAttributes.pantsId = element.recurso_visual;
          if (attribute.colorHex) customization.pantsColor = attribute.colorHex;
        } else {
          equippedAttributes.skinId = element.recurso_visual;
          if (attribute.colorHex) customization.skinTone = attribute.colorHex;
        }
      }

      return {
        ...player,
        unlockedCustomizationIds: Array.from(new Set([
          ...DEFAULT_UNLOCKED_CUSTOMIZATIONS,
          ...ownedIds,
        ])),
        equippedAttributes,
        customization,
      };
    });
  }

  public addItem(item: InventoryItem): void {
    this.audio.playSuccess();
    this.player.update(p => {
      if (p.inventory.some(i => i.id === item.id)) return p;
      return {
        ...p,
        inventory: [...p.inventory, item]
      };
    });
  }

  public hasItem(itemId: string): boolean {
    return this.player().inventory.some(i => i.id === itemId);
  }

  public unlockBadge(badge: Badge): void {
    this.audio.playSuccess();
    this.player.update(p => {
      if (p.badges.some(b => b.id === badge.id)) return p;
      return {
        ...p,
        badges: [
          ...p.badges,
          { ...badge, unlockedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
        ]
      };
    });
  }

  public equipHat(hat: PlayerCustomization['hat']): void {
    this.audio.playClick();
    this.player.update(p => ({
      ...p,
      customization: { ...p.customization, hat }
    }));
  }

  public hasLevelSolesReward(levelId: number): boolean {
    return (this.player().rewardedLevelIds ?? []).includes(levelId);
  }

  public awardLevelSolesOnce(levelId: number, amount: number = 100): boolean {
    if (this.hasLevelSolesReward(levelId)) {
      return false;
    }
    this.audio.playCoin();
    this.player.update(p => ({
      ...p,
      coins: p.coins + amount,
      rewardedLevelIds: [...(p.rewardedLevelIds ?? []), levelId],
    }));
    return true;
  }

  public isCustomizationUnlocked(itemId: string): boolean {
    return (this.player().unlockedCustomizationIds ?? DEFAULT_UNLOCKED_CUSTOMIZATIONS).includes(itemId);
  }

  public setGender(gender: 'male' | 'female'): void {
    this.audio.playClick();
    this.player.update(p => ({
      ...p,
      equippedAttributes: {
        ...DEFAULT_EQUIPPED_ATTRIBUTES,
        ...(p.equippedAttributes ?? {}),
        gender,
      },
    }));
  }

  public purchaseOrEquipAttribute(item: {
    id: string;
    category: 'head' | 'shirt' | 'pants' | 'skin';
    price: number;
    hatValue?: PlayerCustomization['hat'];
    colorHex?: string;
  }): { ok: boolean; purchased: boolean; reason?: 'insufficient_soles' } {
    const unlocked = this.isCustomizationUnlocked(item.id);
    const currentSoles = this.player().coins;

    if (!unlocked && currentSoles < item.price) {
      this.audio.playError();
      return { ok: false, purchased: false, reason: 'insufficient_soles' };
    }

    if (!unlocked) {
      this.audio.playSuccess();
    } else {
      this.audio.playClick();
    }

    this.applyAttributeState(item, unlocked ? 0 : item.price);

    return { ok: true, purchased: !unlocked };
  }

  public applyBackendAttribute(item: {
    id: string;
    category: 'head' | 'shirt' | 'pants' | 'skin';
    price: number;
    hatValue?: PlayerCustomization['hat'];
    colorHex?: string;
  }): void {
    this.audio.playClick();
    this.applyAttributeState(item, 0);
  }

  private applyAttributeState(
    item: {
      id: string;
      category: 'head' | 'shirt' | 'pants' | 'skin';
      price: number;
      hatValue?: PlayerCustomization['hat'];
      colorHex?: string;
    },
    debit: number,
  ): void {
    this.player.update((player) => {
      const nextUnlocked = Array.from(new Set([
        ...(player.unlockedCustomizationIds ?? DEFAULT_UNLOCKED_CUSTOMIZATIONS),
        item.id,
      ]));
      const previousAttributes = {
        ...DEFAULT_EQUIPPED_ATTRIBUTES,
        ...(player.equippedAttributes ?? {}),
      };
      const equippedAttributes: EquippedAttributes = {
        ...previousAttributes,
        ...(item.category === 'head' ? { headId: item.id } : {}),
        ...(item.category === 'shirt' ? { shirtId: item.id } : {}),
        ...(item.category === 'pants' ? { pantsId: item.id } : {}),
        ...(item.category === 'skin' ? { skinId: item.id } : {}),
      };
      const customization = { ...player.customization };
      if (item.category === 'head' && item.hatValue) {
        customization.hat = item.hatValue;
      }
      if (item.category === 'shirt' && item.colorHex) {
        customization.outfitColor = item.colorHex;
      }
      if (item.category === 'pants' && item.colorHex) {
        customization.pantsColor = item.colorHex;
      }
      if (item.category === 'skin' && item.colorHex) {
        customization.skinTone = item.colorHex;
      }

      return {
        ...player,
        coins: player.coins - debit,
        unlockedCustomizationIds: nextUnlocked,
        equippedAttributes,
        customization,
      };
    });
  }
}
