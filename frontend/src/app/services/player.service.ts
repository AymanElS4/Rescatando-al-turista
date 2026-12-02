import { Injectable, signal, effect } from '@angular/core';
import { PlayerState, PlayerCustomization, InventoryItem, Badge } from '../models/player.models';
import { AudioSynthesisService } from './audio.service';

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
  coins: 50,
  inventory: [],
  badges: [
    {
      id: 'novice_guide',
      title: 'Guía Principiante',
      description: 'Llegaste con entusiasmo a San Pedro de las Nubes.',
      icon: '🌱'
    }
  ],
  completedActivities: []
};

@Injectable({
  providedIn: 'root'
})
export class PlayerService {
  public player = signal<PlayerState>(this.loadPlayer());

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
          return { ...DEFAULT_PLAYER, ...parsed };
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
}
