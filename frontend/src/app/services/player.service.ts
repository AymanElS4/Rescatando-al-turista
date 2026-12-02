import { Injectable, computed, effect, signal } from '@angular/core';
import { PlayerState, PlayerCustomization, InventoryItem, Badge, EquippedAttributes } from '../models/player.models';
import { AudioSynthesisService } from './audio.service';

const DEFAULT_UNLOCKED_CUSTOMIZATIONS = [
  'head_none',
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

const DEFAULT_PLAYER: PlayerState = {
  customization: {
    name: 'Guía Inti',
    skinTone: '#ffd7ba',
    hairStyle: 'short',
    hairColor: '#271c19',
    outfitColor: '#b91c1c',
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

    this.player.update(p => {
      const nextUnlocked = unlocked
        ? (p.unlockedCustomizationIds ?? DEFAULT_UNLOCKED_CUSTOMIZATIONS)
        : Array.from(new Set([...(p.unlockedCustomizationIds ?? DEFAULT_UNLOCKED_CUSTOMIZATIONS), item.id]));

      const prevAttr = { ...DEFAULT_EQUIPPED_ATTRIBUTES, ...(p.equippedAttributes ?? {}) };
      const nextAttr: EquippedAttributes = {
        ...prevAttr,
        ...(item.category === 'head' ? { headId: item.id } : {}),
        ...(item.category === 'shirt' ? { shirtId: item.id } : {}),
        ...(item.category === 'pants' ? { pantsId: item.id } : {}),
        ...(item.category === 'skin' ? { skinId: item.id } : {}),
      };

      const nextCustom = { ...p.customization };
      if (item.category === 'head' && item.hatValue) {
        nextCustom.hat = item.hatValue;
      }
      if (item.category === 'shirt' && item.colorHex) {
        nextCustom.outfitColor = item.colorHex;
      }
      if (item.category === 'pants' && item.colorHex) {
        nextCustom.pantsColor = item.colorHex;
      }
      if (item.category === 'skin' && item.colorHex) {
        nextCustom.skinTone = item.colorHex;
      }

      return {
        ...p,
        coins: unlocked ? p.coins : p.coins - item.price,
        unlockedCustomizationIds: nextUnlocked,
        equippedAttributes: nextAttr,
        customization: nextCustom,
      };
    });

    return { ok: true, purchased: !unlocked };
  }
}
